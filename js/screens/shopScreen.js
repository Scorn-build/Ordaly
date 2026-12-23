// Boutique Ordaly : Cages (500 pièces), Héros (crédits uniquement), Skins (rareté / Classé), Terrains (crédits uniquement)
import { HERO_LIST, HERO_DEFS } from '../data/heroes.js';
import {
  CAGE_PRICE_COINS,
  DUPLICATE_HERO_REFUND,
  HERO_PRICES_CREDITS,
  RARITY_META,
  SHOP_SKINS,
  SHOP_TERRAINS,
} from '../data/shopItems.js';

function rollCageReward(store) {
  const roll = Math.random();

  // 4% (entre 2 et 5%) : Héros (doublon -> remboursement 250 pièces)
  if (roll < 0.04) {
    const pickedHero = HERO_LIST[Math.floor(Math.random() * HERO_LIST.length)];
    const alreadyOwned = (store.unlockedHeroes || []).includes(pickedHero.id);
    if (alreadyOwned) {
      return { type: 'duplicate_hero', item: pickedHero, refund: DUPLICATE_HERO_REFUND };
    }
    return { type: 'hero', item: pickedHero };
  }

  // 8% (entre 5 et 10%) : Terrain (0.04 -> 0.12)
  if (roll < 0.12) {
    const lockedTerrains = SHOP_TERRAINS.filter(t => t.id !== 'default' && !(store.ownedTerrains || []).includes(t.id));
    if (lockedTerrains.length > 0) {
      const picked = lockedTerrains[Math.floor(Math.random() * lockedTerrains.length)];
      return { type: 'terrain', item: picked };
    }
  }

  // 15% : Skin Rare (0.12 -> 0.27)
  if (roll < 0.27) {
    const rareSkins = SHOP_SKINS.filter(
      s => s.id !== 'default' && !s.rankedOnly && s.rarity === 'rare' && !(store.ownedSkins?.[s.heroId] || []).includes(s.id)
    );
    if (rareSkins.length > 0) {
      const pickedSkin = rareSkins[Math.floor(Math.random() * rareSkins.length)];
      return { type: 'skin', item: pickedSkin };
    }
  }

  // 30% : Skin Basique / Commun (0.27 -> 0.57)
  if (roll < 0.57) {
    const basicSkins = SHOP_SKINS.filter(
      s => s.id !== 'default' && !s.rankedOnly && (s.rarity === 'common' || s.rarity === 'basic') && !(store.ownedSkins?.[s.heroId] || []).includes(s.id)
    );
    // Secours : si aucun skin basique non possédé, on prend un autre skin non légendaire dispo
    const fallbackSkins = basicSkins.length > 0
      ? basicSkins
      : SHOP_SKINS.filter(s => s.id !== 'default' && !s.rankedOnly && s.rarity !== 'rare' && !(store.ownedSkins?.[s.heroId] || []).includes(s.id));
    if (fallbackSkins.length > 0) {
      const pickedSkin = fallbackSkins[Math.floor(Math.random() * fallbackSkins.length)];
      return { type: 'skin', item: pickedSkin };
    }
  }

  // 43% restant : Petites récompenses (pièces & crédits bonus)
  const bonusRoll = Math.random();
  if (bonusRoll < 0.45) return { type: 'coins', refund: 100, label: 'Petite bourse (+100 🪙)' };
  if (bonusRoll < 0.75) return { type: 'coins', refund: 180, label: 'Bourse moyenne (+180 🪙)' };
  if (bonusRoll < 0.90) return { type: 'coins', refund: 250, label: 'Grosse bourse (+250 🪙)' };
  return { type: 'credits', amount: 25, label: 'Éclats de cristal (+25 💎)' };
}
  }

  // 15% de chance : Héros (peut tomber sur un doublon -> remboursement 250 pièces, aucun autre héros débloqué)
  if (roll < 0.20) {
    const pickedHero = HERO_LIST[Math.floor(Math.random() * HERO_LIST.length)];
    const alreadyOwned = (store.unlockedHeroes || []).includes(pickedHero.id);
    if (alreadyOwned) {
      return { type: 'duplicate_hero', item: pickedHero, refund: DUPLICATE_HERO_REFUND };
    }
    return { type: 'hero', item: pickedHero };
  }

  // 80% de chance : Skin non légendaire (les légendaires sont exclusifs au mode Classé)
  const poolSkins = SHOP_SKINS.filter(s => s.id !== 'default' && !s.rankedOnly);
  const unownedSkins = poolSkins.filter(s => !(store.ownedSkins?.[s.heroId] || []).includes(s.id));
  if (unownedSkins.length > 0) {
    const pickedSkin = unownedSkins[Math.floor(Math.random() * unownedSkins.length)];
    return { type: 'skin', item: pickedSkin };
  }

  // Si tous les skins non légendaires sont déjà possédés -> remboursement 250 pièces
  return { type: 'coins', refund: DUPLICATE_HERO_REFUND };
}

export function renderShopScreen(container, store, actions) {
  const activeTab = store.shopTab || 'cages';

  const renderTabs = () => {
    const tabs = [
      { id: 'cages', label: '🎁 Cages' },
      { id: 'heroes', label: '🛡️ Héros' },
      { id: 'skins', label: '✨ Skins' },
      { id: 'terrains', label: '🗺️ Terrains' },
    ];
    return `
      <div class="grid grid-cols-4 gap-1.5">
        ${tabs
          .map(
            t => `
          <button
            data-shop-tab="${t.id}"
            class="shop-tab-btn hud-btn py-2 px-1 rounded-xl border text-[10px] font-black uppercase ${
              activeTab === t.id
                ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                : 'border-slate-800 bg-slate-900/75 text-slate-400'
            }"
      <div class="w-full grid grid-cols-2 gap-1.5 text-[10px] font-bold">
        <div class="rounded-lg bg-slate-950/70 border border-slate-800 py-1.5 text-purple-300">Héros • 4%</div>
        <div class="rounded-lg bg-slate-950/70 border border-slate-800 py-1.5 text-amber-300">Terrain • 8%</div>
        <div class="rounded-lg bg-slate-950/70 border border-slate-800 py-1.5 text-sky-300">Skin Rare • 15%</div>
        <div class="rounded-lg bg-slate-950/70 border border-slate-800 py-1.5 text-slate-300">Skin Basique • 30%</div>
        <div class="col-span-2 rounded-lg bg-slate-950/70 border border-slate-800 py-1.5 text-emerald-300">Bonus Pièces / Crédits • 43%</div>
      </div>
    `;
  };

  const renderCagesTab = () => `
    <div class="bg-slate-900/85 border border-amber-400/40 rounded-2xl p-4 flex flex-col items-center gap-3 text-center">
      <div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500/25 via-slate-950 to-purple-500/20 border border-amber-400/50 flex items-center justify-center text-4xl shadow-lg">
        🎁
      </div>
      <div>
        <div class="text-base font-black text-white">Cage Mystère</div>
        <div class="text-[11px] text-slate-300 mt-0.5">
          Contient des <strong>skins</strong>, une chance rare de <strong>héros</strong> et une très faible chance de <strong>terrain</strong>.
        </div>
        <div class="text-[10px] text-amber-200/80 mt-1">
          Doublon de héros : <strong>+${DUPLICATE_HERO_REFUND} 🪙</strong> remboursés.
        </div>
      </div>

      <div class="w-full grid grid-cols-3 gap-1.5 text-[10px] font-bold">
        <div class="rounded-lg bg-slate-950/70 border border-slate-800 py-1.5 text-sky-300">Skins • 80%</div>
        <div class="rounded-lg bg-slate-950/70 border border-slate-800 py-1.5 text-purple-300">Héros • 15%</div>
        <div class="rounded-lg bg-slate-950/70 border border-slate-800 py-1.5 text-amber-300">Terrain • 5%</div>
      </div>

      <button
        id="btn-buy-cage"
        ${(store.coins || 0) < CAGE_PRICE_COINS ? 'disabled' : ''}
        class="hud-btn w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-xs uppercase tracking-wider border border-amber-200"
      >
        Ouvrir une cage (${CAGE_PRICE_COINS} 🪙)
      </button>
    </div>
  `;

  const renderHeroesTab = () => `
    <div class="grid grid-cols-2 gap-2.5">
      ${HERO_LIST.map(h => {
        const owned = (store.unlockedHeroes || []).includes(h.id);
        const price = HERO_PRICES_CREDITS[h.id] || 800;
    } else if (reward.type === 'credits') {
      store.credits = (store.credits || 0) + reward.amount;
      icon = '💎';
      title = reward.label || `+${reward.amount} Crédits !`;
      desc = `Un petit bonus de crédits pour la boutique.`;
    } else {
      store.coins += reward.refund;
      icon = '🪙';
      title = reward.label || `Bonus de pièces`;
      desc = `Vous remportez +${reward.refund} pièces !`;
    }
              </div>
              <div class="min-w-0">
                <div class="text-xs font-black text-white truncate">${h.name}</div>
                <div class="text-[10px] text-slate-400 truncate">${h.role}</div>
              </div>
            </div>
            ${
              owned
                ? `<div class="w-full py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-center text-[10px] font-black uppercase">Possédé</div>`
                : `<button
                    data-buy-hero="${h.id}"
                    data-price="${price}"
                    ${canAfford ? '' : 'disabled'}
                    class="btn-buy-hero hud-btn w-full py-2 rounded-xl bg-cyan-400 text-slate-950 font-black text-[11px] uppercase"
                  >
                    ${price} 💎
                  </button>`
            }
          </div>
        `;
      }).join('')}
    </div>
    <p class="text-[10px] text-slate-400 text-center px-2">
      Les héros peuvent aussi être débloqués avec de la chance dans les <strong>Cages</strong>.
    </p>
  `;

  const renderSkinsTab = () => {
    const purchasable = SHOP_SKINS.filter(s => s.id !== 'default');
    return `
      <div class="flex flex-col gap-2">
        ${purchasable
          .map(s => {
            const hero = HERO_DEFS[s.heroId];
            const owned = (store.ownedSkins?.[s.heroId] || []).includes(s.id);
            const rMeta = RARITY_META[s.rarity] || RARITY_META.common;
            const canAfford = (store.coins || 0) >= s.priceCoins;
            return `
              <div class="bg-slate-900/85 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-full border-2 shrink-0" style="background:${s.accent}; border-color:${s.ring};"></div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-black text-white truncate">${s.name}</span>
                      <span class="text-[9px] font-bold px-1.5 py-0.5 rounded border ${rMeta.badge}">${rMeta.label}</span>
                    </div>
                    <div class="text-[10px] text-slate-400 truncate">${hero ? hero.name : s.heroId}</div>
                  </div>
                </div>
                ${
                  owned
                    ? `<span class="text-[10px] font-black text-emerald-300 px-2">Possédé</span>`
                    : s.rankedOnly
                      ? `<span class="text-[9px] font-black uppercase text-amber-300 bg-amber-500/15 border border-amber-400/40 rounded-lg px-2 py-1 text-center leading-tight">Mode<br/>Classé</span>`
                      : `<button
                          data-buy-skin-hero="${s.heroId}"
                          data-buy-skin-id="${s.id}"
                          data-price="${s.priceCoins}"
                          ${canAfford ? '' : 'disabled'}
                          class="btn-buy-skin hud-btn px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-[11px]"
                        >
                          ${s.priceCoins} 🪙
                        </button>`
                }
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  };

  const renderTerrainsTab = () => `
    <div class="flex flex-col gap-2">
      ${SHOP_TERRAINS.map(t => {
        const owned = (store.ownedTerrains || []).includes(t.id);
        const equipped = store.equippedTerrain === t.id;
        const canAfford = (store.credits || 0) >= t.priceCredits;
        return `
          <div class="bg-slate-900/85 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-10 h-10 rounded-lg border border-slate-600 shrink-0" style="background: radial-gradient(circle, ${t.inner}, ${t.outer});"></div>
              <div class="min-w-0">
                <div class="text-xs font-black text-white truncate">${t.name}</div>
                <div class="text-[10px] text-slate-400">Terrain d'arène</div>
              </div>
            </div>
            ${
              owned
                ? `<button
                    data-equip-terrain="${t.id}"
                    ${equipped ? 'disabled' : ''}
                    class="btn-equip-terrain hud-btn px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase ${
                      equipped
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-amber-400/50 bg-slate-800 text-amber-200'
                    }"
                  >
                    ${equipped ? 'Équipé' : 'Équiper'}
                  </button>`
                : `<button
                    data-buy-terrain="${t.id}"
                    data-price="${t.priceCredits}"
                    ${canAfford ? '' : 'disabled'}
                    class="btn-buy-terrain hud-btn px-3 py-1.5 rounded-xl bg-cyan-400 text-slate-950 font-black text-[11px]"
                  >
                    ${t.priceCredits} 💎
                  </button>`
            }
          </div>
        `;
      }).join('')}
    </div>
    <p class="text-[10px] text-slate-400 text-center px-2">
      Les terrains s'achètent en <strong>crédits 💎</strong> ou peuvent tomber très rarement dans les <strong>Cages</strong>.
    </p>
  `;

  container.innerHTML = `
    <div class="flex flex-col gap-3 p-4 h-full overflow-y-auto">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-black text-white">Boutique</h2>
        <div class="flex items-center gap-1.5">
          <div class="flex items-center gap-1 bg-amber-400/15 border border-amber-400/40 rounded-lg px-2 py-1">
            <span class="text-[11px]">🪙</span>
            <span class="text-[11px] font-black text-amber-200">${store.coins ?? 0}</span>
          </div>
          <div class="flex items-center gap-1 bg-cyan-400/15 border border-cyan-400/40 rounded-lg px-2 py-1">
            <span class="text-[11px]">💎</span>
            <span class="text-[11px] font-black text-cyan-200">${store.credits ?? 0}</span>
          </div>
        </div>
      </div>

      ${renderTabs()}

      <div class="flex flex-col gap-2">
        ${activeTab === 'cages' ? renderCagesTab() : ''}
        ${activeTab === 'heroes' ? renderHeroesTab() : ''}
        ${activeTab === 'skins' ? renderSkinsTab() : ''}
        ${activeTab === 'terrains' ? renderTerrainsTab() : ''}
      </div>
    </div>

    <!-- Modale résultat de Cage -->
    <div id="cage-result-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4">
      <div class="w-full max-w-xs bg-[#0f141e] border border-amber-400/50 rounded-2xl p-5 text-center flex flex-col gap-3">
        <div id="cage-res-icon" class="text-4xl">🎁</div>
        <div id="cage-res-title" class="text-base font-black text-white"></div>
        <p id="cage-res-desc" class="text-xs text-slate-300"></p>
        <button id="btn-close-cage-res" class="hud-btn w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs uppercase">Fermer</button>
      </div>
    </div>
  `;

  // Onglets
  container.querySelectorAll('.shop-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      store.shopTab = btn.dataset.shopTab;
      renderShopScreen(container, store, actions);
    });
  });

  // Achat d'une cage
  container.querySelector('#btn-buy-cage')?.addEventListener('click', () => {
    if ((store.coins || 0) < CAGE_PRICE_COINS) return;
    store.coins -= CAGE_PRICE_COINS;

    const reward = rollCageReward(store);
    let icon = '🎁';
    let title = '';
    let desc = '';

    if (reward.type === 'terrain') {
      if (!store.ownedTerrains.includes(reward.item.id)) store.ownedTerrains.push(reward.item.id);
      icon = '🗺️';
      title = `Terrain obtenu !`;
      desc = `Vous avez débloqué le terrain "${reward.item.name}" !`;
    } else if (reward.type === 'hero') {
      if (!store.unlockedHeroes.includes(reward.item.id)) store.unlockedHeroes.push(reward.item.id);
      if (!store.ownedSkins[reward.item.id]) store.ownedSkins[reward.item.id] = ['default'];
      if (!store.equippedSkins[reward.item.id]) store.equippedSkins[reward.item.id] = 'default';
      if (!store.selectedHero) store.selectedHero = reward.item.id;
      icon = reward.item.glyph || '🛡️';
      title = `Nouveau héros !`;
      desc = `Vous avez débloqué ${reward.item.name} !`;
    } else if (reward.type === 'duplicate_hero') {
      store.coins += reward.refund;
      icon = '🪙';
      title = `Doublon : ${reward.item.name}`;
      desc = `Vous possédez déjà ce héros. Remboursement de +${reward.refund} pièces.`;
    } else if (reward.type === 'skin') {
      if (!store.ownedSkins[reward.item.heroId]) store.ownedSkins[reward.item.heroId] = ['default'];
      store.ownedSkins[reward.item.heroId].push(reward.item.id);
      const hName = HERO_DEFS[reward.item.heroId]?.name || reward.item.heroId;
      icon = '✨';
      title = `Skin ${reward.item.name} !`;
      desc = `Nouveau skin débloqué pour ${hName}.`;
    } else {
      store.coins += reward.refund;
      icon = '🪙';
      title = `Compensation`;
      desc = `Vous possédez déjà tous les skins de la cage. +${reward.refund} pièces offertes.`;
    }

    if (typeof actions.onSave === 'function') actions.onSave();

    const modal = container.querySelector('#cage-result-modal');
    container.querySelector('#cage-res-icon').textContent = icon;
    container.querySelector('#cage-res-title').textContent = title;
    container.querySelector('#cage-res-desc').textContent = desc;
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    container.querySelector('#btn-close-cage-res')?.addEventListener('click', () => {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      renderShopScreen(container, store, actions);
    });
  });

  // Achat d'un héros en crédits
  container.querySelectorAll('.btn-buy-hero').forEach(btn => {
    btn.addEventListener('click', () => {
      const heroId = btn.dataset.buyHero;
      const price = Number(btn.dataset.price);
      if ((store.credits || 0) < price) return;
      store.credits -= price;
      if (!store.unlockedHeroes.includes(heroId)) store.unlockedHeroes.push(heroId);
      if (!store.ownedSkins[heroId]) store.ownedSkins[heroId] = ['default'];
      if (!store.equippedSkins[heroId]) store.equippedSkins[heroId] = 'default';
      if (typeof actions.onSave === 'function') actions.onSave();
      renderShopScreen(container, store, actions);
    });
  });

  // Achat d'un skin en pièces
  container.querySelectorAll('.btn-buy-skin').forEach(btn => {
    btn.addEventListener('click', () => {
      const heroId = btn.dataset.buySkinHero;
      const skinId = btn.dataset.buySkinId;
      const price = Number(btn.dataset.price);
      if ((store.coins || 0) < price) return;
      store.coins -= price;
      if (!store.ownedSkins[heroId]) store.ownedSkins[heroId] = ['default'];
      if (!store.ownedSkins[heroId].includes(skinId)) store.ownedSkins[heroId].push(skinId);
      if (typeof actions.onSave === 'function') actions.onSave();
      renderShopScreen(container, store, actions);
    });
  });

  // Achat d'un terrain en crédits
  container.querySelectorAll('.btn-buy-terrain').forEach(btn => {
    btn.addEventListener('click', () => {
      const terrainId = btn.dataset.buyTerrain;
      const price = Number(btn.dataset.price);
      if ((store.credits || 0) < price) return;
      store.credits -= price;
      if (!store.ownedTerrains.includes(terrainId)) store.ownedTerrains.push(terrainId);
      if (typeof actions.onSave === 'function') actions.onSave();
      renderShopScreen(container, store, actions);
    });
  });

  // Équiper un terrain
  container.querySelectorAll('.btn-equip-terrain').forEach(btn => {
    btn.addEventListener('click', () => {
      store.equippedTerrain = btn.dataset.equipTerrain;
      if (typeof actions.onSave === 'function') actions.onSave();
      renderShopScreen(container, store, actions);
    });
  });
}
