// Préparation du mode Compétitif & Classement (sera connecté au serveur en ligne)
export function renderRankedScreen(container, actions) {
  container.innerHTML = `
    <div class="flex flex-col items-center justify-between h-full p-5 text-center gap-4">
      <div class="w-full flex items-center justify-between">
        <h2 class="text-base font-black text-white">Compétitif</h2>
        <button id="btn-ranked-home" class="text-xs font-bold px-3 py-1 rounded-lg bg-slate-800 text-slate-200">Accueil</button>
      </div>

      <div class="my-auto flex flex-col items-center gap-3">
        <div class="text-5xl">🏆</div>
        <div class="text-lg font-black text-amber-300">Classement — Saison 0</div>
        <p class="text-xs text-slate-400 max-w-xs">
          Le matchmaking classé et le ladder mondial seront activés dès le passage en ligne.
        </p>
      </div>

      <button id="btn-ranked-train" class="hud-btn w-full py-3 rounded-xl bg-slate-800 border border-slate-600 text-xs font-bold text-white">
        S'entraîner contre le bot
      </button>
    </div>
  `;

  container.querySelector('#btn-ranked-home')?.addEventListener('click', () => actions.onNavigate('home'));
  container.querySelector('#btn-ranked-train')?.addEventListener('click', () => actions.onNavigate('home'));
}
