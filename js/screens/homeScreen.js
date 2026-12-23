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
        <div class="flex items-center gap-1.5">
          <div class="flex items-center gap-1.5 bg-amber-400/15 border border-amber-400/40 rounded-xl px-2.5 py-1.5">
            <span class="text-xs">🪙</span>
            <span class="text-xs font-black text-amber-200">${store.coins ?? 0}</span>
          </div>
          <div class="flex items-center gap-1.5 bg-cyan-400/15 border border-cyan-400/40 rounded-xl px-2.5 py-1.5">
            <span class="text-xs">💎</span>
            <span class="text-xs font-black text-cyan-200">${store.credits ?? 0}</span>
          </div>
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
        <div class="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Modes de jeu</div>
        <div class="flex flex-col gap-2">
          ${GAME_MODES.map(m => {
            const active = selectedMode === m.id;
            return `
              <button
                data-mode-id="${m.id}"
                ${m.enabled ? '' : 'disabled'}
                class="mode-select-btn hud-btn w-full px-3.5 py-3 rounded-2xl border text-left flex items-center justify-between gap-3 ${
                  active
                    ? 'border-amber-400 bg-amber-400/15 text-white'
                    : 'border-slate-800 bg-slate-900/75 text-slate-300'
                } ${m.enabled ? '' : 'opacity-45 cursor-not-allowed'}"
              >
                <div class="flex items-center gap-3 min-w-0">
                  <span class="text-xl shrink-0">${m.icon || '⚔️'}</span>
                  <div class="min-w-0">
                    <div class="text-xs font-black leading-tight truncate">${m.name || m.label || m.title || ''}</div>
                    <div class="text-[10px] text-slate-400 leading-tight truncate mt-0.5">${m.subtitle || m.desc || ''}</div>
                  </div>
                </div>
                ${
                  m.enabled
                    ? active
                      ? '<span class="text-[10px] font-black uppercase text-amber-300 shrink-0">Actif</span>'
                      : ''
                    : '<span class="text-[9px] font-bold uppercase text-slate-400 shrink-0">Bientôt</span>'
                }
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Boutons principaux : Lancer + Guide -->
      <div class="flex flex-col gap-2 mt-auto pt-2">
        <button
          id="btn-launch-match"
          class="hud-btn btn-primary-glow w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-sm uppercase tracking-wider border border-amber-200 shadow-xl"
        >
          JOUER
        </button>
        <button
          id="btn-open-guide"
          class="hud-btn w-full py-2.5 rounded-2xl bg-slate-900/90 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2"
        >
          <span>📖</span>
          <span>Guide & Règles du jeu</span>
        </button>
      </div>
    </div>

    <!-- Modale Guide avec vrais boutons -->
    <div id="guide-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4">
      <div class="w-full max-w-md max-h-[82vh] bg-[#0f141e] border border-slate-700 rounded-2xl p-4 flex flex-col gap-3 overflow-y-auto">
        <div class="flex items-center justify-between sticky top-0 bg-[#0f141e] pb-2 border-b border-slate-800">
          <h3 class="text-base font-black text-white flex items-center gap-2"><span>📖</span><span>Guide officiel — Ordaly</span></h3>
          <button id="btn-close-guide" class="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200">Fermer</button>
        </div>

        <!-- 1. Objectif -->
        <div class="rounded-xl bg-slate-900/80 border border-amber-400/30 p-3 flex flex-col gap-1.5">
          <div class="text-xs font-black text-amber-300 uppercase tracking-wide">🎯 Comment gagner ?</div>
          <p class="text-[11px] text-slate-200 leading-relaxed">
            Il existe <strong>2 façons</strong> de remporter le duel :
          </p>
          <ul class="text-[11px] text-slate-300 space-y-1 list-disc pl-4">
            <li><strong class="text-amber-200">Victoire par l'Autel :</strong> posséder <strong>3 gemmes</strong> et toucher l'Autel en haut de l'arène.</li>
            <li><strong class="text-red-300">Victoire par KO :</strong> attaquer l'ennemi quand il n'a plus aucune gemme ni bouclier.</li>
          </ul>
        </div>

        <!-- 2. Déplacement -->
        <div class="rounded-xl bg-slate-900/80 border border-slate-700/80 p-3 flex flex-col gap-2">
          <div class="text-xs font-black text-sky-300 uppercase tracking-wide">1. Phase de déplacement</div>
          <div class="flex items-center gap-1.5 pointer-events-none">
            <span class="flex-1 text-center py-1.5 rounded-lg border text-[10px] font-bold bg-amber-400/20 border-amber-400 text-amber-200">MARCHE</span>
            <span class="flex-1 text-center py-1.5 rounded-lg border text-[10px] font-bold bg-sky-400/20 border-sky-400 text-sky-200">COURSE</span>
            <span class="flex-1 text-center py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px]">VALIDER</span>
          </div>
          <p class="text-[11px] text-slate-300 leading-relaxed">
            Glissez votre doigt sur l'arène pour placer votre jeton, puis appuyez sur <strong class="text-amber-200">VALIDER</strong>.
            La <strong>Course</strong> vous permet d'aller beaucoup plus loin, mais vous empêche d'utiliser une attaque ou un sort offensif ce tour-ci.
          </p>
        </div>

        <!-- 3. Combat & Actions -->
        <div class="rounded-xl bg-slate-900/80 border border-slate-700/80 p-3 flex flex-col gap-2">
          <div class="text-xs font-black text-cyan-300 uppercase tracking-wide">2. Phase d'action</div>
          <div class="flex items-center gap-1.5 pointer-events-none">
            <span class="px-2.5 py-1.5 rounded-lg border border-amber-500/60 bg-amber-500/15 text-amber-200 text-[10px] font-black">⚔️ Attaque</span>
            <span class="flex-1 text-center py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-black text-[10px]">UTILISER</span>
            <span class="px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-500/60 text-slate-100 font-bold text-[10px]">PASSER</span>
          </div>
          <p class="text-[11px] text-slate-300 leading-relaxed">
            Vous pouvez enchaîner <strong>1 Attaque de base + 1 Compétence</strong> par tour.
            Les petits <strong>ronds</strong> sous votre nom indiquent les compétences prêtes. Passer sur l'<strong>Autel</strong> les recharge !
          </p>
        </div>

        <!-- 4. Outils utiles en jeu -->
        <div class="rounded-xl bg-slate-900/80 border border-slate-700/80 p-3 flex flex-col gap-2">
          <div class="text-xs font-black text-purple-300 uppercase tracking-wide">3. Outils en arène</div>
          <div class="flex items-center gap-2 text-[11px] text-slate-300">
            <span class="text-[10px] font-semibold text-slate-200 bg-slate-950 border border-slate-700 rounded px-2 py-0.5 shrink-0">142 px</span>
            <span>Distance exacte bord-à-bord entre vous et l'ennemi.</span>
          </div>
          <div class="flex items-center gap-2 text-[11px] text-slate-300">
            <span class="w-6 h-6 rounded-full bg-slate-950 border border-white/25 text-white text-[11px] font-black italic flex items-center justify-center shrink-0">i</span>
            <span>Appuyez sur ce bouton après avoir choisi un sort pour lire son effet.</span>
          </div>
          <div class="flex items-center gap-2 text-[11px] text-slate-300">
            <span class="w-6 h-6 rounded-lg bg-slate-950 border border-slate-600 text-xs flex items-center justify-center shrink-0">⚔️</span>
            <span>Ouvre le journal des dernières actions (Mouvement, Attaque, Compétence).</span>
          </div>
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
