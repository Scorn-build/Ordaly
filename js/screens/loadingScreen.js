// Écran de chargement obligatoire avant chaque partie : affiche les 2 héros et leurs skins
import { HERO_DEFS } from '../data/heroes.js';
import { getSkinById } from '../data/shopItems.js';

export function renderLoadingScreen(container, matchConfig, onComplete) {
  const p1Def = HERO_DEFS[matchConfig.p1HeroId] || HERO_DEFS.magicien;
  const p2Def = HERO_DEFS[matchConfig.p2HeroId] || HERO_DEFS.assassin;
  const p1Skin = getSkinById(p1Def.id, matchConfig.p1SkinId || 'default');
  const p2Skin = getSkinById(p2Def.id, matchConfig.p2SkinId || 'default');

  container.innerHTML = `
    <div class="flex flex-col items-center justify-center h-full p-6 gap-6 text-center">
      <div class="text-xs font-bold uppercase tracking-widest text-cyan-300">Préparation de l'arène…</div>

      <div class="flex items-center justify-between w-full max-w-sm gap-3">
        <!-- Joueur 1 -->
        <div class="flex-1 bg-slate-900/90 border-2 rounded-2xl p-4 flex flex-col items-center gap-2" style="border-color:${p1Skin.accent};">
          ${
            p1Def.image
              ? `<img src="${p1Def.image}" alt="${p1Def.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" class="w-20 h-20 rounded-2xl object-cover border border-white/20" /><div style="display:none" class="text-4xl">${p1Def.glyph}</div>`
              : `<div class="text-4xl">${p1Def.glyph}</div>`
          }
          <div class="text-xs font-black text-white">${p1Def.name}</div>
          <div class="text-[10px] font-semibold" style="color:${p1Skin.accent};">Skin : ${p1Skin.name}</div>
        </div>

        <div class="text-xl font-black text-amber-300 shrink-0">VS</div>

        <!-- Adversaire -->
        <div class="flex-1 bg-slate-900/90 border-2 rounded-2xl p-4 flex flex-col items-center gap-2" style="border-color:${p2Skin.accent};">
          ${
            p2Def.image
              ? `<img src="${p2Def.image}" alt="${p2Def.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" class="w-20 h-20 rounded-2xl object-cover border border-white/20" /><div style="display:none" class="text-4xl">${p2Def.glyph}</div>`
              : `<div class="text-4xl">${p2Def.glyph}</div>`
          }
          <div class="text-xs font-black text-white">${p2Def.name}</div>
          <div class="text-[10px] font-semibold" style="color:${p2Skin.accent};">Skin : ${p2Skin.name}</div>
        </div>
      </div>

      <div class="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div class="h-full bg-amber-400 animate-pulse w-full"></div>
      </div>
    </div>
  `;

  setTimeout(() => {
    if (typeof onComplete === 'function') onComplete();
  }, 1400);
}
