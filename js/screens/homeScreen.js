// Écran d'accueil : sélection du mode (1v1, 2v2, Entraînement, Compétitif) + bouton Guide
import { GAME_MODES } from '../data/modes.js';
import { HERO_DEFS } from '../data/heroes.js';

export function renderHomeScreen(container, store, actions) {
  const hero = store.selectedHero ? HERO_DEFS[store.selectedHero] : null;
  const selectedMode = store.selectedMode || 'training';

  container.innerHTML = `
    <div class="flex flex-col gap-4 p-4 h-full overflow-y-auto">
      <!-- En-tête joueur -->
      <div class="flex items-center justify-between bg-slate-900/80 border border-slate-700/80 rounded-2xl p-3">
        <div>
          <div class="text-[10px] uppercase tracking-widest text-amber-300 font-bold">Ordaly</div>
          <div class="text-lg font-black text-white leading-tight">Quartier Général</div>
        </div>
        <div class="flex items-center gap-2 bg-amber-400/15 border border-amber-400/40 rounded-xl px-3 py-1.5">
          <span class="text-sm">🪙</span>
          <span class="text-xs font-black text-amber-200">${store.coins ?? 0}</span>
        </div>
      </div>

      <!-- Héros équipé -->
      <div class="bg-slate-900/70 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-12 h-12 rounded-xl flex items-center justify-center text-2xl border border-amber-400/40 bg-slate-950 shrink-0 overflow-hidden">
            ${
              hero
                ? hero.image
                  ? `<img src="${hero.image}" alt="${hero.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" class="w-full h-full object-cover" /><span style="display:none">${hero.glyph}</span>`
                  : hero.glyph
                : '🔒'
            }
          </div>
          <div class="min-w-0">
            <div class="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Héros équipé</div>
            <div class="text-sm font-black text-white truncate">${hero ? hero.name : 'Aucun héros'}</div>
            <div class="text-[11px] text-slate-400 truncate">${hero ? hero.role : 'Ouvrez une cage pour commencer'}</div>
          </div>
        </div>
        <button id="btn-go-collection" class="hud-btn px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-amber-200 shrink-0">
          Collection
        </button>
      </div>

      <!-- Modes de jeu -->
      <div class="flex flex-col gap-2">
        <div class="text-[11px] font-bold uppercase tracking-wider text-slate-300">Choisir un mode de jeu</div>
        <div class="grid grid-cols-1 gap-2">
          ${GAME_MODES.map(mode => {
            const isSelected = selectedMode === mode.id;
            return `
              <button
                data-mode-id="${mode.id}"
                ${mode.enabled ? '' : 'disabled'}
                class="mode-select-btn hud-btn w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  isSelected && mode.enabled
                    ? 'border-amber-400 bg-amber-400/15'
                    : 'border-slate-800 bg-slate-900/75'
                }"
              >
                <div class="flex items-center gap-3 min-w-0">
                  <span class="text-xl shrink-0">${mode.icon}</span>
                  <div class="min-w-0">
                    <div class="text-xs font-black text-white truncate">${mode.name}</div>
                    <div class="text-[11px] text-slate-400 truncate">${mode.subtitle}</div>
                  </div>
                </div>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                  mode.enabled
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }">
                  ${mode.badge}
                </span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Bouton Guide simple -->
      <button id="btn-open-guide" class="hud-btn w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-400/40 text-xs font-bold text-cyan-200 flex items-center justify-center gap-2">
        <span>📖</span>
        <span>Guide — Comment jouer simplement</span>
      </button>

      <!-- Bouton Lancer (ouvre d'abord l'écran de chargement VS) -->
      <button
        id="btn-launch-match"
        ${hero ? '' : 'disabled'}
        class="hud-btn btn-primary-glow mt-auto w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-sm tracking-wider uppercase border border-amber-200"
      >
        ${hero ? 'JOUER' : 'DÉBLOQUEZ UN HÉROS'}
      </button>
    </div>

    <!-- Modale Guide -->
    <div id="guide-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
      <div class="w-full max-w-md bg-[#0f141e] border border-slate-700 rounded-2xl p-5 flex flex-col gap-3">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-black text-white">Guide rapide — Ordaly</h3>
          <button id="btn-close-guide" class="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200">Fermer</button>
        </div>
        <div class="text-xs text-slate-300 space-y-2 leading-relaxed">
          <p><strong class="text-amber-300">1. Déplacement :</strong> Glissez depuis votre jeton en <em>Marche (D1)</em> ou <em>Course (D2)</em>. La Course empêche les attaques ce tour-ci.</p>
          <p><strong class="text-cyan-300">2. Combat :</strong> Touchez l'adversaire pour lui voler des gemmes ou briser ses boucliers.</p>
          <p><strong class="text-purple-300">3. Autel :</strong> Recharger vos compétences en passant sur l'Autel. Avec <strong>3 gemmes</strong> sur l'Autel, vous gagnez.</p>
          <p><strong class="text-red-300">4. Élimination :</strong> Si l'adversaire n'a plus de gemme ni de bouclier, vous gagnez aussi.</p>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('.mode-select-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const modeId = btn.dataset.modeId;
      const mode = GAME_MODES.find(m => m.id === modeId);
      if (!mode || !mode.enabled) return;
      actions.onSelectMode(modeId);
    });
  });

  container.querySelector('#btn-go-collection')?.addEventListener('click', () => actions.onNavigate('collection'));
  container.querySelector('#btn-launch-match')?.addEventListener('click', () => actions.onLaunchMatch());

  const guideModal = container.querySelector('#guide-modal');
  container.querySelector('#btn-open-guide')?.addEventListener('click', () => {
    guideModal.classList.remove('hidden');
    guideModal.classList.add('flex');
  });
  container.querySelector('#btn-close-guide')?.addEventListener('click', () => {
    guideModal.classList.add('hidden');
    guideModal.classList.remove('flex');
  });
}
