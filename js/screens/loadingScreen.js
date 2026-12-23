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
    <div class="relative w-full h-full overflow-hidden flex flex-col items-center justify-between py-8 px-4 text-center bg-[#06080d]">
      <!-- Lueurs d'ambiance derrière chaque héros -->
      <div class="absolute inset-0 pointer-events-none">
        <div class="absolute -left-24 top-1/4 w-72 h-72 rounded-full blur-[90px] opacity-35" style="background:${p1Skin.accent};"></div>
        <div class="absolute -right-24 top-1/4 w-72 h-72 rounded-full blur-[90px] opacity-35" style="background:${p2Skin.accent};"></div>
      </div>

      <!-- Arrière-plan : les 2 héros en TRÈS GRAND format, derrière tous les textes -->
      <div class="absolute inset-0 flex items-center justify-between pointer-events-none select-none overflow-hidden">
        <!-- Joueur 1 : effet miroir horizontal (scaleX(-1)) + zoom massif -->
        <div class="w-1/2 h-full flex items-center justify-center">
          ${
            p1Src
              ? `<img id="vs-img-p1" src="${p1Src}" alt="${p1Def.name}" style="transform: scaleX(-1) scale(1.85) translateX(6%) translateY(6%); transform-origin: center center;" onerror="this.style.display='none';" class="w-full h-full object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,0.95)]" />`
              : ''
          }
        </div>
        <!-- Adversaire / IA : orientation d'origine + zoom massif -->
        <div class="w-1/2 h-full flex items-center justify-center">
          ${
            p2Src
              ? `<img id="vs-img-p2" src="${p2Src}" alt="${p2Def.name}" style="transform: scale(1.85) translateX(6%) translateY(6%); transform-origin: center center;" onerror="this.style.display='none';" class="w-full h-full object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,0.95)]" />`
              : ''
          }
        </div>
      </div>

      <!-- Dégradé doux pour la lisibilité en haut et en bas -->
      <div class="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-transparent to-slate-950/95 pointer-events-none"></div>

      <!-- Haut : badge statut stylé -->
      <div class="relative z-10 flex flex-col items-center mt-2">
        <div id="vs-status-text" class="px-4 py-1 rounded-full bg-slate-950/70 border border-amber-400/40 backdrop-blur-md text-[11px] font-black uppercase tracking-[0.22em] text-amber-200 shadow-lg">
          Préparation de l'arène…
        </div>
      </div>

      <!-- Centre : VS géant stylé en dégradé or/feu -->
      <div class="relative z-10 flex items-center justify-center pointer-events-none">
        <div class="w-36 h-36 rounded-full bg-amber-500/20 blur-2xl absolute"></div>
        <div class="text-8xl font-black italic tracking-tighter bg-gradient-to-b from-yellow-100 via-amber-400 to-orange-600 bg-clip-text text-transparent drop-shadow-[0_8px_22px_rgba(0,0,0,0.95)] select-none">
          VS
        </div>
      </div>

      <!-- Bas : noms des héros + barre de chargement -> bouton Commencer -->
      <div class="relative z-10 w-full max-w-sm flex flex-col items-center gap-4 mb-2">
        <div class="w-full flex items-end justify-between px-1 drop-shadow-[0_3px_10px_rgba(0,0,0,1)]">
          <div class="text-left">
            <div class="text-xl font-black uppercase tracking-wide text-white leading-tight">${p1Def.name}</div>
            <div class="text-xs font-bold" style="color:${p1Skin.accent};">Skin : ${p1Skin.name}</div>
          </div>
          <div class="text-right">
            <div class="text-xl font-black uppercase tracking-wide text-white leading-tight">${p2Def.name}</div>
            <div class="text-xs font-bold" style="color:${p2Skin.accent};">Skin : ${p2Skin.name}</div>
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