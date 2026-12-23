// Écran de départ : remplace la première cage par le choix libre de 1 des 4 héros
import { HERO_LIST } from '../data/heroes.js';

const HERO_ONE_LINER = {
  magicien: 'Maîtrise le terrain à distance en figeant ses ennemis dans une prison runique.',
  assassin: 'Frappe vite au corps à corps et traverse l’arène en un bond furtif.',
  ogre: 'Encaisse les coups grâce à son bouclier naturel et détruit les gemmes ennemies.',
  occultiste: 'Infecte les gemmes adverses et échange sa place avec celle de l’ennemi.',
};

export function renderStarterHeroScreen(container, onChooseHero) {
  container.innerHTML = `
    <div class="relative w-full h-full flex flex-col justify-between p-4 bg-[#06080d] overflow-y-auto">
      <!-- En-tête -->
      <div class="text-center mt-2 mb-3">
        <div class="text-[10px] uppercase tracking-[0.25em] text-amber-300 font-black">Bienvenue sur Ordaly</div>
        <h1 class="text-2xl font-black text-white mt-1">Choisis ton premier héros</h1>
        <p class="text-xs text-slate-400 mt-1">
          Sélectionne ton champion de départ pour entrer dans l’arène.
        </p>
      </div>

      <!-- Grille des 4 héros -->
      <div class="grid grid-cols-1 gap-2.5 my-auto">
        ${HERO_LIST.map((h) => `
          <button
            data-starter-hero="${h.id}"
            class="starter-hero-btn hud-btn w-full text-left rounded-2xl border border-slate-700/80 bg-slate-900/85 hover:border-amber-400 p-3 flex items-center gap-3 transition-all"
          >
            <div class="w-14 h-14 rounded-xl bg-slate-950 border border-amber-400/40 overflow-hidden flex items-center justify-center text-2xl shrink-0">
              ${
                h.image
                  ? `<img src="${h.image}" alt="${h.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" class="w-full h-full object-cover" /><span style="display:none">${h.glyph}</span>`
                  : h.glyph
              }
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-black text-white">${h.name}</span>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-950/70 border border-white/10" style="color:${h.color};">
                  ${h.role}
                </span>
              </div>
              <p class="text-[11px] text-slate-300 mt-1 leading-snug">
                ${HERO_ONE_LINER[h.id] || h.lore}
              </p>
            </div>
          </button>
        `).join('')}
      </div>

      <div class="text-center text-[10px] text-slate-500 mt-4 mb-1">
        Tu pourras débloquer les 3 autres héros dans les Cages ou la Boutique.
      </div>
    </div>
  `;

  container.querySelectorAll('.starter-hero-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const heroId = btn.dataset.starterHero;
      if (typeof onChooseHero === 'function') onChooseHero(heroId);
    });
  });
}
