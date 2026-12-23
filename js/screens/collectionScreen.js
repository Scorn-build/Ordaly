// Page Collection : héros débloqués/verrouillés, fiche détaillée, histoire, compétences colorées et sélecteur de skin
import { HERO_LIST, HERO_DEFS } from '../data/heroes.js';
import { SHOP_SKINS } from '../data/shopItems.js';

function getSkillTheme(badgeClass, isBase = false) {
  if (isBase) {
    return {
      icon: '⚔️',
      card: 'border-amber-500/35 bg-amber-500/10',
      title: 'text-amber-200',
      badge: 'bg-amber-500/20 text-amber-200 border border-amber-400/40',
    };
  }
  switch (badgeClass) {
    case 'badge-epee':
      return {
        icon: '⚔️',
        card: 'border-red-500/35 bg-red-500/10',
        title: 'text-red-200',
        badge: 'bg-red-500/20 text-red-200 border border-red-400/40',
      };
    case 'badge-bouclier':
      return {
        icon: '🛡️',
        card: 'border-cyan-500/35 bg-cyan-500/10',
        title: 'text-cyan-200',
        badge: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40',
      };
    case 'badge-controle':
      return {
        icon: '✨',
        card: 'border-purple-500/35 bg-purple-500/10',
        title: 'text-purple-200',
        badge: 'bg-purple-500/20 text-purple-200 border border-purple-400/40',
      };
    case 'badge-mobilite':
      return {
        icon: '💨',
        card: 'border-emerald-500/35 bg-emerald-500/10',
        title: 'text-emerald-200',
        badge: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40',
      };
    default:
      return {
        icon: '◈',
        card: 'border-slate-700 bg-slate-900/70',
        title: 'text-slate-100',
        badge: 'bg-slate-800 text-slate-300 border border-slate-600',
      };
  }
}

export function renderCollectionScreen(container, store, actions) {
  const inspectedId = store.inspectedHero || store.selectedHero || HERO_LIST[0].id;
  const hero = HERO_DEFS[inspectedId] || HERO_LIST[0];
  const isUnlocked = store.unlockedHeroes.includes(hero.id);
  const isEquipped = store.selectedHero === hero.id;
  const heroSkins = SHOP_SKINS.filter(s => s.heroId === hero.id);
  const ownedSkins = store.ownedSkins?.[hero.id] || ['default'];
  const equippedSkin = store.equippedSkins?.[hero.id] || 'default';
  const baseTheme = getSkillTheme('', true);

  container.innerHTML = `
    <div class="flex flex-col gap-3 p-4 h-full overflow-y-auto">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-black text-white">Collection des Héros</h2>
        <button id="btn-col-home" class="text-xs font-bold px-3 py-1 rounded-lg bg-slate-800 text-slate-200">Accueil</button>
      </div>

      <!-- Grille des 4 héros -->
      <div class="grid grid-cols-4 gap-2">
        ${HERO_LIST.map(h => {
          const unlocked = store.unlockedHeroes.includes(h.id);
          const active = h.id === hero.id;
          return `
            <button data-inspect-hero="${h.id}" class="inspect-btn hud-btn p-2 rounded-xl border flex flex-col items-center gap-1 ${
              active ? 'border-amber-400 bg-amber-400/15' : 'border-slate-800 bg-slate-900/75'
            } ${unlocked ? '' : 'opacity-55'}">
              ${
                unlocked
                  ? h.image
                    ? `<img src="${h.image}" alt="${h.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" class="w-10 h-10 rounded-full object-cover border border-amber-400/50" /><span style="display:none" class="w-10 h-10 rounded-full bg-slate-950 border border-amber-400/40 items-center justify-center text-xl">${h.glyph}</span>`
                    : `<span class="w-10 h-10 rounded-full bg-slate-950 border border-amber-400/40 flex items-center justify-center text-xl">${h.glyph}</span>`
                  : `<span class="w-10 h-10 flex items-center justify-center text-xl">🔒</span>`
              }
              <span class="text-[10px] font-bold text-white truncate w-full text-center">${h.name}</span>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Fiche détaillée + zone réservée 3D -->
      <div class="bg-slate-900/85 border border-slate-700/80 rounded-2xl p-3.5 flex flex-col gap-3">
        <div class="flex items-center justify-between gap-3">
          <div>
            <div class="text-lg font-black text-white leading-tight">${hero.name}</div>
            <div class="text-[11px] font-semibold" style="color:${hero.color};">${hero.role}</div>
          </div>
          <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
            isUnlocked ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-slate-800 text-slate-400'
          }">
            ${isUnlocked ? 'Débloqué' : 'Verrouillé'}
          </span>
        </div>

        <!-- Conteneur prêt pour Three.js / model-viewer (.glb) -->
        <div id="hero-3d-viewport" class="w-full h-40 rounded-2xl border border-slate-700/80 flex flex-col items-center justify-center relative overflow-hidden gap-1.5" style="background:${hero.bgGrad};">
          <div class="absolute w-32 h-32 rounded-full blur-2xl opacity-35 pointer-events-none" style="background:${hero.color};"></div>
          ${
            hero.image
              ? `<img src="${hero.image}" alt="${hero.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" class="relative z-10 w-24 h-24 rounded-2xl object-cover border-2 border-white/25 shadow-[0_10px_30px_rgba(0,0,0,0.65)]" /><div style="display:none" class="relative z-10 text-5xl">${hero.glyph}</div>`
              : `<div class="relative z-10 text-5xl">${hero.glyph}</div>`
          }
          <div class="relative z-10 text-[10px] font-semibold text-slate-200/80 bg-slate-950/50 px-2.5 py-0.5 rounded-full border border-white/10">Aperçu 3D (prêt pour .glb)</div>
        </div>

        <!-- Histoire brève -->
        ${
          hero.lore
            ? `<p class="text-[11px] italic text-slate-300/90 leading-relaxed bg-slate-950/50 border border-slate-800/80 rounded-xl px-3 py-2">${hero.lore}</p>`
            : ''
        }

        <!-- Skins du héros -->
        <div class="flex flex-col gap-1.5">
          <div class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Skins</div>
          <div class="flex items-center gap-2 flex-wrap">
            ${heroSkins.map(sk => {
              const owned = ownedSkins.includes(sk.id);
              const selected = equippedSkin === sk.id;
              return `
                <button
                  data-skin-id="${sk.id}"
                  ${owned && isUnlocked ? '' : 'disabled'}
                  class="skin-btn hud-btn px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                    selected ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-700 bg-slate-950 text-slate-300'
                  }"
                >
                  ${sk.name}${owned ? '' : ' 🔒'}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Compétences en cartes colorées -->
        <div class="flex flex-col gap-2 border-t border-slate-800 pt-2.5">
          <div class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Attaques & Compétences</div>

          <!-- Attaque de base -->
          <div class="rounded-xl border p-2.5 ${baseTheme.card}">
            <div class="flex items-center justify-between gap-2 mb-1">
              <div class="flex items-center gap-1.5">
                <span class="text-xs">${baseTheme.icon}</span>
                <span class="text-xs font-black ${baseTheme.title}">${hero.baseAttack.name}</span>
              </div>
              <span class="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${baseTheme.badge}">
                Base • ${hero.baseAttack.rangeKey}
              </span>
            </div>
            <p class="text-[11px] text-slate-200/90 leading-snug">${hero.baseAttack.desc || ''}</p>
          </div>

          <!-- Compétences spéciales -->
          ${hero.skills.map(s => {
            const theme = getSkillTheme(s.badgeClass, false);
            return `
              <div class="rounded-xl border p-2.5 ${theme.card}">
                <div class="flex items-center justify-between gap-2 mb-1">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs">${theme.icon}</span>
                    <span class="text-xs font-black ${theme.title}">${s.name}</span>
                  </div>
                  <span class="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${theme.badge}">
                    ${s.category}${s.oncePerGame ? ' • 1×' : ''}
                  </span>
                </div>
                <p class="text-[11px] text-slate-200/90 leading-snug">${s.desc}</p>
              </div>
            `;
          }).join('')}
        </div>

        ${
          isUnlocked
            ? `<button id="btn-equip-hero" ${isEquipped ? 'disabled' : ''} class="hud-btn w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs uppercase">
                ${isEquipped ? 'Équipé' : 'Équiper ce héros'}
              </button>`
            : `<button id="btn-go-shop-hero" class="hud-btn w-full py-2.5 rounded-xl bg-slate-800 border border-amber-400/50 text-amber-200 font-bold text-xs uppercase">
                Voir en Boutique
              </button>`
        }
      </div>
    </div>
  `;

  container.querySelector('#btn-col-home')?.addEventListener('click', () => actions.onNavigate('home'));
  container.querySelectorAll('.inspect-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onInspectHero(btn.dataset.inspectHero));
  });
  container.querySelectorAll('.skin-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onEquipSkin(hero.id, btn.dataset.skinId));
  });
  container.querySelector('#btn-equip-hero')?.addEventListener('click', () => actions.onEquipHero(hero.id));
  container.querySelector('#btn-go-shop-hero')?.addEventListener('click', () => actions.onNavigate('shop'));
}
