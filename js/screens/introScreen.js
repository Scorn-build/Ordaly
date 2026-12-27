// Écran d'introduction simple affiché au tout premier lancement, avant le choix du premier héros
export function renderIntroScreen(container, onStart) {
  container.innerHTML = `
    <div class="relative w-full h-full flex flex-col items-center justify-between p-6 text-center overflow-hidden bg-[#06080d]">
      <div
        class="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105 pointer-events-none"
        style="background-image: url('assets/images/ui/menu_bg.jpeg');"
      ></div>
      <div class="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/55 to-slate-950/90 pointer-events-none"></div>

      <div class="relative z-10 mt-10 flex flex-col items-center gap-2">
        <div class="text-[11px] uppercase tracking-[0.35em] text-amber-300/90 font-bold">
          Arène Tactique
        </div>
        <h1
          class="text-5xl font-black tracking-[0.18em] text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-500 drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)]"
          style="font-family: 'Cinzel', Georgia, serif;"
        >
          ORDALY
        </h1>
        <p class="text-xs text-slate-200/90 max-w-xs mt-1 leading-relaxed drop-shadow">
          Affronte ton adversaire tour par tour dans une arène ancienne.
        </p>
      </div>

      <div class="relative z-10 w-full max-w-xs flex flex-col gap-2.5">
        <div class="rounded-2xl bg-slate-950/65 border border-amber-400/35 backdrop-blur-md px-4 py-3 flex items-center gap-3 text-left">
          <span class="text-2xl shrink-0">💎</span>
          <div>
            <div class="text-xs font-black text-amber-200 uppercase tracking-wide">L'Autel</div>
            <div class="text-[11px] text-slate-300 leading-snug">Touche l'Autel en possédant <strong>3 gemmes</strong>.</div>
          </div>
        </div>

        <div class="rounded-2xl bg-slate-950/65 border border-red-400/35 backdrop-blur-md px-4 py-3 flex items-center gap-3 text-left">
          <span class="text-2xl shrink-0">⚔️</span>
          <div>
            <div class="text-xs font-black text-red-200 uppercase tracking-wide">Élimination</div>
            <div class="text-[11px] text-slate-300 leading-snug">Frappe l'ennemi lorsqu'il n'a plus aucune gemme.</div>
          </div>
        </div>
      </div>

      <div class="relative z-10 w-full max-w-xs mb-6">
        <button
          id="btn-intro-start"
          class="hud-btn btn-primary-glow w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-sm uppercase tracking-[0.2em] border border-amber-200 shadow-2xl"
        >
          Commencer
        </button>
      </div>
    </div>
  `;

  container.querySelector('#btn-intro-start')?.addEventListener('click', () => {
    if (typeof onStart === 'function') onStart();
  });
}
