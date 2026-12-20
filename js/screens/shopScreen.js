// Boutique : achat direct de héros (plus cher), cages aléatoires, skins et terrains d'arène
import { HERO_LIST } from '../data/heroes.js';
import { SHOP_PRICES, SHOP_SKINS, SHOP_TERRAINS } from '../data/shopItems.js';

export function renderShopScreen(container, store, actions) {
  const tab = store.shopTab || 'heroes';

  container.innerHTML = `
    <div class="flex flex-col gap-3 p-4 h-full overflow-y-auto">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-black text-white">Boutique</h2>
        <div class="flex items-center gap-2">
          <span class="text-xs font-black text-amber-200 bg-amber-400/15 border border-amber-400/40 rounded-lg px-2.5 py-1">🪙 ${store.coins ?? 0}</span>
          <button id="btn-shop-home" class="text-xs font-bold px-3 py-1 rounded-lg bg-slate-800 text-slate-200">Accueil</button>
        </div>
      </div>

      <!-- Onglets -->
      <div class="grid grid-cols-4 gap-1.5">
        ${[
          ['heroes', 'Héros'],
          ['cages', 'Cages'],
          ['skins', 'Skins'],
          ['terrains', 'Terrains'],
        ].map(([id, label]) => `
          <button data-shop-tab="${id}" class="shop-tab-btn hud-btn py-2 rounded-xl border text-[11px] font-bold ${
            tab === id ? 'border-amber-400 bg-amber-400/20 text-amber-200' : 'border-slate-800 bg-slate-900 text-slate-400'
          }">${label}</button>
        `).join('')}
      </div>

      <div id="shop-feedback" class="text-xs font-semibold text-cyan-300 min-h-[18px]"></div>

      ${tab === 'heroes' ? `
        <div class="flex flex-col gap-2">
          ${HERO_LIST.map(h => {
            const owned = store.unlockedHeroes.includes(h.id);
            return `
              <div class="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                <div class="flex items-center gap-3">
                  <span class="text-2xl">${h.glyph}</span>
                  <div>
                    <div class="text-xs font-black text-white">${h.name}</div>
                    <div class="text-[10px] text-slate-400">${h.role}</div>
                  </div>
                </div>
                <button data-buy-hero="${h.id}" ${owned || (store.coins ?? 0) < SHOP_PRICES.HERO_DIRECT ? 'disabled' : ''} class="buy-hero-btn hud-btn px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black text-xs">
                  ${owned ? 'Possédé' : `${SHOP_PRICES.HERO_DIRECT} 🪙`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${tab === 'cages' ? `
        <div class="bg-slate-900/85 border border-amber-400/40 rounded-2xl p-4 flex flex-col items-center text-center gap-3">
          <div class="text-5xl">⛓️</div>
          <div class="text-sm font-black text-white">Cage Aléatoire</div>
          <p class="text-xs text-slate-400">Plus économique que l'achat direct. Débloque un héros aléatoire (ou donne 120 🪙 si doublon).</p>
          <button id="btn-buy-cage" ${(store.coins ?? 0) < SHOP_PRICES.RANDOM_CAGE ? 'disabled' : ''} class="hud-btn w-full py-3 rounded-xl bg-amber-400 text-slate-950 font-black text-xs uppercase">
            Acheter une cage (${SHOP_PRICES.RANDOM_CAGE} 🪙)
          </button>
        </div>
      ` : ''}

      ${tab === 'skins' ? `
        <div class="flex flex-col gap-2">
          ${SHOP_SKINS.filter(s => s.price > 0).map(sk => {
            const heroOwned = store.unlockedHeroes.includes(sk.heroId);
            const skinOwned = (store.ownedSkins?.[sk.heroId] || ['default']).includes(sk.id);
            return `
              <div class="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                <div>
                  <div class="text-xs font-black text-white">${sk.name}</div>
                  <div class="text-[10px] text-slate-400 capitalize">Héros : ${sk.heroId}</div>
                </div>
                <button
                  data-buy-skin-hero="${sk.heroId}"
                  data-buy-skin-id="${sk.id}"
                  ${!heroOwned || skinOwned || (store.coins ?? 0) < sk.price ? 'disabled' : ''}
                  class="buy-skin-btn hud-btn px-3 py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-black text-xs"
                >
                  ${skinOwned ? 'Possédé' : !heroOwned ? 'Héros requis' : `${sk.price} 🪙`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${tab === 'terrains' ? `
        <div class="flex flex-col gap-2">
          ${SHOP_TERRAINS.map(t => {
            const owned = (store.ownedTerrains || ['default']).includes(t.id);
            const equipped = store.equippedTerrain === t.id;
            return `
              <div class="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-lg border border-white/20" style="background:${t.inner};"></div>
                  <div>
                    <div class="text-xs font-black text-white">${t.name}</div>
                    <div class="text-[10px] text-slate-400">Fond d'arène</div>
                  </div>
                </div>
                ${
                  equipped
                    ? `<span class="text-[11px] font-bold text-emerald-300 px-2">Équipé</span>`
                    : owned
                      ? `<button data-equip-terrain="${t.id}" class="equip-terrain-btn hud-btn px-3 py-1.5 rounded-lg bg-slate-700 text-white font-bold text-xs">Équiper</button>`
                      : `<button data-buy-terrain="${t.id}" ${(store.coins ?? 0) < t.price ? 'disabled' : ''} class="buy-terrain-btn hud-btn px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black text-xs">${t.price} 🪙</button>`
                }
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
    </div>
  `;

  container.querySelector('#btn-shop-home')?.addEventListener('click', () => actions.onNavigate('home'));
  container.querySelectorAll('.shop-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onChangeShopTab(btn.dataset.shopTab));
  });

  container.querySelectorAll('.buy-hero-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onBuyHero(btn.dataset.buyHero, SHOP_PRICES.HERO_DIRECT));
  });

  container.querySelector('#btn-buy-cage')?.addEventListener('click', () => {
    actions.onBuyRandomCage(SHOP_PRICES.RANDOM_CAGE);
  });

  container.querySelectorAll('.buy-skin-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const sk = SHOP_SKINS.find(s => s.heroId === btn.dataset.buySkinHero && s.id === btn.dataset.buySkinId);
      if (sk) actions.onBuySkin(sk.heroId, sk.id, sk.price);
    });
  });

  container.querySelectorAll('.buy-terrain-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const t = SHOP_TERRAINS.find(item => item.id === btn.dataset.buyTerrain);
      if (t) actions.onBuyTerrain(t.id, t.price);
    });
  });

  container.querySelectorAll('.equip-terrain-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onEquipTerrain(btn.dataset.equipTerrain));
  });
}
