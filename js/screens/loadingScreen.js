// Écran de chargement obligatoire avant chaque partie : affiche les 2 héros en entier face à face
import { HERO_DEFS } from '../data/heroes.js';
import { getSkinById } from '../data/shopItems.js';

export function renderLoadingScreen(container, matchConfig, onComplete) {
  const p1Def = HERO_DEFS[matchConfig.p1HeroId] || HERO_DEFS.magicien;
  const p2Def = HERO_DEFS[matchConfig.p2HeroId] || HERO_DEFS.assassin;
  const p1Skin = getSkinById(p1Def.id, matchConfig.p1SkinId || 'default');
  const p2Skin = getSkinById(p2Def.id, matchConfig.p2SkinId || 'default');

  const p1Src = p1Def.vsImage || p1Def.image;
  const p2Src = p2Def.vsImage || p2Def.image;

  container.innerHTML = `
    <div class="flex flex-col items-center justify-center h-full p-6 gap-6 text-center">
      <div class="text-xs font-bold uppercase tracking-widest text-cyan-300">Préparation de l'arène…</div>

      <div class="flex items-center justify-between w-full max-w-sm gap-2">
        <!-- Joueur 1 : effet miroir horizontal (scaleX(-1)) pour faire face à l'adversaire, sans bordure -->
        <div class="flex-1 p-2 flex flex-col items-center gap-2">
          ${
            p1Src
              ? `<img src="${p1Src}" alt="${p1Def.name}" style="transform: scaleX(-1);" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" class="w-36 h-48 object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.75)]" /><div style="display:none" class="text-4xl">${p1Def.glyph}</div>`
              : `<div class="text-4xl">${p1Def.glyph}</div>`
          }
          <div class="text-xs font-black text-white">${p1Def.name}</div>
          <div class="text-[10px] font-semibold" style="color:${p1Skin.accent};">Skin : ${p1Skin.name}</div>
        </div>

        <div class="text-xl font-black text-amber-300 shrink-0 px-1">VS</div>

        <!-- Adversaire / IA : orientation d'origine (regarde vers la gauche), sans bordure -->
        <div class="flex-1 p-2 flex flex-col items-center gap-2">
          ${
            p2Src
              ? `<img src="${p2Src}" alt="${p2Def.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" class="w-36 h-48 object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.75)]" /><div style="display:none" class="text-4xl">${p2Def.glyph}</div>`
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