// Écran de la première cage : au départ le joueur n'a aucun héros et doit ouvrir une cage
import { HERO_LIST } from '../data/heroes.js';

export function renderCageScreen(container, store, actions) {
  const isStarter = !store.starterCageOpened;

  container.innerHTML = `
    <div class="flex flex-col items-center justify-between h-full p-5 text-center gap-4">
      <div class="w-full flex items-center justify-between">
        <span class="text-[11px] font-bold uppercase tracking-widest text-amber-300">
          ${isStarter ? 'Cage Initiale' : 'Cage Mystère'}
        </span>
        ${
          !isStarter
            ? `<button id="btn-back-home" class="text-xs font-bold px-3 py-1 rounded-lg bg-slate-800 text-slate-200">Retour</button>`
            : ''
        }
      </div>

      <div class="flex flex-col items-center gap-3 my-auto">
        <div id="cage-visual" class="w-36 h-36 rounded-3xl bg-slate-900 border-2 border-amber-400/60 flex items-center justify-center text-6xl shadow-[0_0_40px_rgba(250,204,21,0.2)] transition-transform duration-300">
          ⛓️
        </div>
        <h2 class="text-xl font-black text-white">
          ${isStarter ? 'Votre premier héros vous attend' : 'Ouvrir la cage'}
        </h2>
        <p id="cage-result-text" class="text-xs text-slate-400 max-w-xs">
          ${
            isStarter
              ? 'Vous ne possédez encore aucun héros. Brisez la cage pour obtenir votre première recrue.'
              : 'Un héros aléatoire (ou des pièces si déjà possédé) sera révélé.'
          }
        </p>
      </div>

      <button id="btn-open-cage" class="hud-btn btn-primary-glow w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-sm tracking-wider uppercase border border-amber-200">
        OUVRIR LA CAGE
      </button>
    </div>
  `;

  container.querySelector('#btn-back-home')?.addEventListener('click', () => actions.onNavigate('home'));

  container.querySelector('#btn-open-cage')?.addEventListener('click', () => {
    const btn = container.querySelector('#btn-open-cage');
    const visual = container.querySelector('#cage-visual');
    const resultText = container.querySelector('#cage-result-text');
    btn.disabled = true;
    visual.classList.add('scale-110');

    setTimeout(() => {
      const pool = HERO_LIST;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      const alreadyOwned = store.unlockedHeroes.includes(picked.id);

      visual.innerHTML = `<img src="${picked.image}" alt="${picked.name}" class="w-full h-full object-cover" />`;

      visual.classList.remove('scale-110');

      if (alreadyOwned) {
        resultText.innerHTML = `<span class="text-amber-300 font-bold">${picked.name}</span> déjà possédé ! +120 pièces de compensation.`;
        actions.onCageOpened(picked.id, true, 120);
      } else {
        resultText.innerHTML = `Nouveau héros débloqué : <span class="text-emerald-300 font-bold">${picked.name}</span> !`;
        actions.onCageOpened(picked.id, false, 0);
      }

      btn.textContent = 'CONTINUER';
      btn.disabled = false;
      btn.onclick = () => actions.onNavigate('home');
    }, 450);
  });
}
