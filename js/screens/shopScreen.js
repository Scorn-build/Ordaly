// Écran Boutique : Héros (crédits), Cages (butin rare), Skins (rareté / classé) et Terrains (crédits)
import { HERO_LIST, HERO_DEFS } from '../data/heroes.js';
import { SHOP_PRICES, SHOP_SKINS, SHOP_TERRAINS, SKIN_RARITY } from '../data/shopItems.js';

export function renderShopScreen(container, store, actions) {
  const tab = store.shopTab || 'heroes';
  const coins = store.coins ?? 0;
  const credits = store.credits ?? 0;

  const tabs = [
    { id: 'heroes', label: 'Héros' },
    { id: 'skins', label: 'Skins' },
    { id: 'terrains', label: 'Terrains' },
  ];

  let bodyHTML = '';

  if (tab === 'heroes') {
    bodyHTML = `
      <!-- Cage Mystère -->
      <div class="bg-gradient-to-br from-amber-500/15 via-slate-900 to-purple-500/15 border border-amber-400/40 rounded-2xl p-3.5 flex flex-col gap-2">
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="text-sm font-black text-amber-200">Cage Mystère</div>
            <div class="text-[11px] text-slate-300 leading-snug">Contient des skins, des terrains et rarement un Héros.</div>
          </div>
          <span class="text-2xl">🎁</span>
        </div>
        <button
          id="btn-buy-cage"
          ${coins >= SHOP_PRICES.RANDOM_CAGE ? '' : 'disabled'}
          class="hud-btn w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs uppercase"
        >
          Ouvrir — ${SHOP_PRICES.RANDOM_CAGE} 🪙
        </button>
      </div>

      <!-- Héros directs (Crédits uniquement) -->
      <div class="text-[10px] uppercase tracking-wider text-slate-400 font-bold mt-1">Achat direct (Crédits uniquement)</div>
      <div class="grid grid-cols-2 gap-2.5">
        ${HERO_LIST.map(h => {
          const owned = store.unlockedHeroes.includes(h.id);
          return `
            <div class="bg-slate-900/85 border border-slate-700/80 rounded-2xl p-3 flex flex-col items-center gap-2 text-center">
              <div class="w-14 h-14 rounded-2xl overflow-hidden border border-white/15 bg-slate-950 flex items-center justify-center">
                ${
                  h.image
                    ? `<img src="${h.image}" alt="${h.name}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" class="w-full h-full object-cover" /><span style="display:none" class="text-2xl">${h.glyph}</span>`
                    : `<span class="text-2xl">${h.glyph}</span>`
                }
              </div>
              <div>
                <div class="text-xs font-black text-white">${h.name}</div>
                <div class="text-[10px] text-slate-400">${h.role}</div>
              </div>
              ${
                owned
                  ? `<span class="w-full py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold uppercase">Possédé</span>`
                  : `<button
                      data-buy-hero="${h.id}"
                      data-price="${SHOP_PRICES.HERO_CREDITS}"
                      ${credits >= SHOP_PRICES.HERO_CREDITS ? '' : 'disabled'}
                      class="buy-hero-btn hud-btn w-full py-1.5 rounded-xl bg-cyan-400 text-slate-950 font-black text-[10px] uppercase"
                    >
                      ${SHOP_PRICES.HERO_CREDITS} 💎
                    </button>`
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else if (tab === 'skins') {
    bodyHTML = `
      <div class="grid grid-cols-1 gap-2">
        ${SHOP_SKINS.filter(s => s.id !== 'default').map(sk => {
          const hero = HERO_DEFS[sk.heroId];
          const owned = (store.ownedSkins?.[sk.heroId] || ['default']).includes(sk.id);
          const rarity = SKIN_RARITY[sk.rarity] || SKIN_RARITY.common;
          return `
            <div class="bg-slate-900/85 border border-slate-700/80 rounded-2xl p-3 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-10 h-10 rounded-full border-2 shrink-0" style="background:${sk.accent}22; border-color:${sk.accent};"></div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs font-black text-white truncate">${sk.name}</span>
                    <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full border ${rarity.color}">${rarity.label}</span>
                  </div>
                  <div class="text-[10px] text-slate-400">${hero ? hero.name : sk.heroId}</div>
                </div>
              </div>
              ${
                owned
                  ? `<span class="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-lg px-2.5 py-1 shrink-0">Possédé</span>`
                  : sk.rankedOnly
                    ? `<span class="text-[10px] font-bold text-amber-200 bg-amber-500/15 border border-amber-400/40 rounded-lg px-2.5 py-1 shrink-0">🏆 Classé</span>`
                    : `<button
                        data-buy-skin="${sk.id}"
                        data-hero-id="${sk.heroId}"
                        data-price="${sk.price}"
                        ${coins >= sk.price ? '' : 'disabled'}
                        class="buy-skin-btn hud-btn px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px] shrink-0"
                      >
                        ${sk.price} 🪙
                      </button>`
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    bodyHTML = `
      <div class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Terrains (Crédits uniquement)</div>
      <div class="grid grid-cols-1 gap-2.5">
        ${SHOP_TERRAINS.map(ter => {
          const owned = (store.ownedTerrains || ['default']).includes(ter.id);
          const equipped = (store.equippedTerrain || 'default') === ter.id;
          return `
            <div class="bg-slate-900/85 border border-slate-700/80 rounded-2xl p-3 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-12 h-12 rounded-xl border border-white/15 shrink-0" style="background:radial-gradient(circle, ${ter.inner}, ${ter.outer});"></div>
                <div class="min-w-0">
                  <div class="text-xs font-black text-white truncate">${ter.name}</div>
                  <div class="text-[10px] text-slate-400">${owned ? (equipped ? 'Équipé' : 'Débloqué') : 'Terrain exclusif'}</div>
                </div>
              </div>
              ${
                owned
                  ? `<button
                      data-equip-terrain="${ter.id}"
                      ${equipped ? 'disabled' : ''}
                      class="equip-terrain-btn hud-btn px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 font-bold text-[10px] shrink-0"
                    >
                      ${equipped ? 'Actif' : 'Équiper'}
                    </button>`
                  : `<button
                      data-buy-terrain="${ter.id}"
                      data-price="${ter.creditsPrice}"
                      ${credits >= ter.creditsPrice ? '' : 'disabled'}
                      class="buy-terrain-btn hud-btn px-3 py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-black text-[10px] shrink-0"
                    >
                      ${ter.creditsPrice} 💎
                    </button>`
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  container.innerHTML = `
    <div class="flex flex-col gap-3 p-4 h-full overflow-y-auto">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-base font-black text-white">Boutique</h2>
        <div class="flex items-center gap-1.5">
          <div class="flex items-center gap-1 bg-amber-400/15 border border-amber-400/40 rounded-lg px-2 py-1">
            <span class="text-xs">🪙</span>
            <span class="text-[11px] font-black text-amber-200">${coins}</span>
          </div>
          <div class="flex items-center gap-1 bg-cyan-400/15 border border-cyan-400/40 rounded-lg px-2 py-1">
            <span class="text-xs">💎</span>
            <span class="text-[11px] font-black text-cyan-200">${credits}</span>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-1.5 bg-slate-950/60 p-1 rounded-xl border border-slate-800">
        ${tabs.map(t => `
          <button
            data-shop-tab="${t.id}"
            class="shop-tab-btn hud-btn py-1.5 rounded-lg text-[11px] font-bold ${
              tab === t.id ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-300'
            }"
          >
            ${t.label}
          </button>
        `).join('')}
      </div>

      <div class="flex flex-col gap-2.5">
        ${bodyHTML}
      </div>
    </div>
  `;

  container.querySelectorAll('.shop-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onChangeShopTab(btn.dataset.shopTab));
  });
  container.querySelector('#btn-buy-cage')?.addEventListener('click', () => {
    actions.onBuyRandomCage(SHOP_PRICES.RANDOM_CAGE);
  });
  container.querySelectorAll('.buy-hero-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onBuyHero(btn.dataset.buyHero, Number(btn.dataset.price)));
  });
  container.querySelectorAll('.buy-skin-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onBuySkin(btn.dataset.heroId, btn.dataset.buySkin, Number(btn.dataset.price)));
  });
  container.querySelectorAll('.buy-terrain-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onBuyTerrain(btn.dataset.buyTerrain, Number(btn.dataset.price)));
  });
  container.querySelectorAll('.equip-terrain-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onEquipTerrain(btn.dataset.equipTerrain));
  });
}
