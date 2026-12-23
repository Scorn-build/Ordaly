// Écran de chargement obligatoire avant chaque partie : affiche les 2 héros en très grand derrière les textes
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
    <div class="relative w-full h-full overflow-hidden flex flex-col items-center justify-between py-10 px-4 text-center">
      <!-- Arrière-plan : les 2 héros en très grand, derrière tous les textes -->
      <div class="absolute inset-0 flex items-end justify-between pointer-events-none select-none overflow-hidden">
        <!-- Joueur 1 : effet miroir horizontal (scaleX(-1)) -->
        <div class="w-[58%] h-[88%] -ml-[6%] flex items-end justify-start">
          ${
            p1Src
              ? `<img id="vs-img-p1" src="${p1Src}" alt="${p1Def.name}" style="transform: scaleX(-1);" onerror="this.style.display='none';" class="w-full h-full object-contain object-bottom drop-shadow-[0_12px_30px_rgba(0,0,0,0.85)]" />`
              : ''
          }
        </div>
        <!-- Adversaire / IA : orientation d'origine -->
        <div class="w-[58%] h-[88%] -mr-[6%] flex items-end justify-end">
          ${
            p2Src
              ? `<img id="vs-img-p2" src="${p2Src}" alt="${p2Def.name}" onerror="this.style.display='none';" class="w-full h-full object-contain object-bottom drop-shadow-[0_12px_30px_rgba(0,0,0,0.85)]" />`
              : ''
          }
        </div>
      </div>

      <!-- Dégradé léger pour garder tous les textes parfaitement lisibles -->
      <div class="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/20 to-slate-950/90 pointer-events-none"></div>

      <!-- Haut : titre -->
      <div class="relative z-10 flex flex-col items-center gap-1 mt-2">
        <div id="vs-status-text" class="text-xs font-bold uppercase tracking-widest text-cyan-300 drop-shadow">
          Préparation de l'arène…
        </div>
        <div class="text-5xl font-black text-amber-300 drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)] tracking-wider">
          VS
        </div>
      </div>

      <!-- Bas : noms des héros + barre de chargement -> bouton Commencer -->
      <div class="relative z-10 w-full max-w-sm flex flex-col items-center gap-4 mb-2">
        <div class="w-full flex items-center justify-between px-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          <div class="text-left">
            <div class="text-base font-black text-white leading-tight">${p1Def.name}</div>
            <div class="text-[11px] font-bold" style="color:${p1Skin.accent};">Skin : ${p1Skin.name}</div>
          </div>
          <div class="text-right">
            <div class="text-base font-black text-white leading-tight">${p2Def.name}</div>
            <div class="text-[11px] font-bold" style="color:${p2Skin.accent};">Skin : ${p2Skin.name}</div>
          </div>
        </div>

        <div id="vs-loader" class="w-56 h-2 bg-slate-900/90 border border-slate-700/80 rounded-full overflow-hidden">
          <div class="h-full bg-amber-400 animate-pulse w-full"></div>
        </div>

        <button
          id="btn-vs-start"
          class="hidden hud-btn btn-primary-glow w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-sm tracking-wider uppercase border border-amber-200 shadow-2xl"
        >
          COMMENCER
        </button>
      </div>
    </div>
  `;

  // Attend que les 2 images soient chargées avant d'afficher le bouton "Commencer"
  const img1 = container.querySelector('#vs-img-p1');
  const img2 = container.querySelector('#vs-img-p2');
  const loader = container.querySelector('#vs-loader');
  const startBtn = container.querySelector('#btn-vs-start');
  const statusText = container.querySelector('#vs-status-text');

  let readyShown = false;
  const showStartButton = () => {
    if (readyShown) return;
    readyShown = true;
    if (statusText) statusText.textContent = 'Duel prêt !';
    if (loader) loader.classList.add('hidden');
    if (startBtn) startBtn.classList.remove('hidden');
  };

  const waitForImage = (img) =>
    new Promise((resolve) => {
      if (!img || img.complete) return resolve();
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });

  // Affiche le bouton dès que tout est chargé (ou au bout de 4s max par sécurité)
  Promise.all([waitForImage(img1), waitForImage(img2)]).then(() => {
    setTimeout(showStartButton, 250);
  });
  setTimeout(showStartButton, 4000);

  startBtn?.addEventListener('click', () => {
    if (typeof onComplete === 'function') onComplete();
  });
}