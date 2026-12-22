// Page Collection : héros débloqués/verrouillés, fiche détaillée, sélecteur de skin et conteneur 3D futur
import { HERO_LIST, HERO_DEFS } from '../data/heroes.js';
import { SHOP_SKINS } from '../data/shopItems.js';

export function renderCollectionScreen(container, store, actions) {
  const inspectedId = store.inspectedHero || store.selectedHero || HERO_LIST[0].id;
  const hero = HERO_DEFS[inspectedId] || HERO_LIST[0];
  const isUnlocked = store.unlockedHeroes.includes(hero.id);
  const isEquipped = store.selectedHero === hero.id;
  const heroSkins = SHOP_SKINS.filter(s => s.heroId === hero.id);
  const ownedSkins = store.ownedSkins?.[hero.id] || ['default'];
  const equippedSkin = store.equippedSkins?.[hero.id] || 'default';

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
            <div class="text-base font-black text-white">${hero.name}</div>
            <div class="text-[11px] text-slate-400">${hero.role}</div>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${
            isUnlocked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
          }">
            ${isUnlocked ? 'Débloqué' : 'Verrouillé'}
          </span>
        </div>

        <!-- Conteneur prêt pour Three.js / model-viewer (.glb) -->
        <div id="hero-3d-viewport" class="w-full h-36 rounded-xl border border-slate-800 flex flex-col items-center justify-center relative gap-1" style="background:${hero.bgGrad};">
          ${
            hero.image
              ? `<img src="${hero.image}" alt="${hero.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" class="w-24 h-24 rounded-2xl object-cover border border-amber-400/40 shadow-lg" /><div style="display:none" class="text-5xl">${hero.glyph}</div>`
              : `<div class="text-5xl">${hero.glyph}</div>`
          }
          <div class="text-[10px] text-slate-200/80 mt-0.5">Aperçu 3D (prêt pour .glb)</div>
        </div>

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

        <!-- Compétences -->
        <div class="text-[11px] text-slate-300 space-y-1 border-t border-slate-800 pt-2">
          <div><strong class="text-white">Base :</strong> ${hero.baseAttack.name} (${hero.baseAttack.rangeKey})</div>
          ${hero.skills.map(s => `<div><strong class="text-amber-200">${s.name} :</strong> ${s.desc}</div>`).join('')}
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
