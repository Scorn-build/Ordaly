// Point d'entrée principal : gère la navigation entre tous les écrans d'Ordaly
import { PlayerStore } from './state/playerStore.js';
import { HERO_LIST } from './data/heroes.js';
import { renderCageScreen } from './screens/cageScreen.js';
import { renderHomeScreen } from './screens/homeScreen.js';
import { renderCollectionScreen } from './screens/collectionScreen.js';
import { renderShopScreen } from './screens/shopScreen.js';
import { renderLoadingScreen } from './screens/loadingScreen.js';
import { renderRankedScreen } from './screens/rankedScreen.js';
import { GameController } from './game/gameController.js';

const appRoot = document.getElementById('app-shell');
const store = PlayerStore.load();

let currentScreen = store.starterCageOpened ? 'home' : 'cage';
let activeGame = null;

function setScreen(screenName) {
  if (activeGame) {
    activeGame.destroy();
    activeGame = null;
  }
  currentScreen = screenName;
  render();
}

function renderNavBar(show) {
  if (!show) return '';
  const items = [
    { id: 'home', label: 'Accueil', icon: '🏠' },
    { id: 'collection', label: 'Collection', icon: '🛡️' },
    { id: 'shop', label: 'Boutique', icon: '🛒' },
    { id: 'ranked', label: 'Compétitif', icon: '🏆' },
  ];

  return `
    <nav class="hud-panel border-t border-slate-800/80 px-2 py-2 grid grid-cols-4 gap-1 shrink-0 z-30">
      ${items.map(it => `
        <button data-nav="${it.id}" class="nav-btn hud-btn flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold ${
          currentScreen === it.id
            ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
            : 'text-slate-400 border border-transparent'
        }">
          <span class="text-sm leading-none">${it.icon}</span>
          <span class="mt-1">${it.label}</span>
        </button>
      `).join('')}
    </nav>
  `;
}

function launchMatch() {
  const p1HeroId = store.selectedHero || store.unlockedHeroes[0];
  if (!p1HeroId) {
    setScreen('cage');
    return;
  }
  const aiPool = HERO_LIST.map(h => h.id);
  const p2HeroId = aiPool[Math.floor(Math.random() * aiPool.length)];
  const matchConfig = {
    p1HeroId,
    p2HeroId,
    p1SkinId: store.equippedSkins?.[p1HeroId] || 'default',
    p2SkinId: 'default',
    terrainId: store.equippedTerrain || 'default',
    mode: store.selectedMode || 'training',
  };

  currentScreen = 'loading';
  appRoot.innerHTML = `<div id="screen-content" class="w-full h-full flex-1 min-h-0"></div>`;
  const content = document.getElementById('screen-content');

  renderLoadingScreen(content, matchConfig, () => {
    currentScreen = 'game';
    appRoot.innerHTML = '';
    activeGame = new GameController(appRoot, matchConfig, (p1Won) => {
      // Récompense de fin de partie
      PlayerStore.addCoins(p1Won ? 50 : 15);
      activeGame = null;
      setScreen('home');
    });
  });
}

function render() {
  const showNav = ['home', 'collection', 'shop', 'ranked'].includes(currentScreen);
  appRoot.innerHTML = `
    <div id="screen-content" class="w-full flex-1 min-h-0 overflow-hidden"></div>
    ${renderNavBar(showNav)}
  `;

  const content = document.getElementById('screen-content');

  appRoot.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => setScreen(btn.dataset.nav));
  });

  if (currentScreen === 'cage') {
    renderCageScreen(content, store, {
      onNavigate: setScreen,
      onCageOpened: (heroId, alreadyOwned, bonusCoins) => {
        store.starterCageOpened = true;
        if (alreadyOwned) {
          PlayerStore.addCoins(bonusCoins);
        } else {
          PlayerStore.unlockHero(heroId);
        }
        PlayerStore.save();
      },
    });
  } else if (currentScreen === 'home') {
    renderHomeScreen(content, store, {
      onNavigate: setScreen,
      onSelectMode: (modeId) => {
        store.selectedMode = modeId;
        PlayerStore.save();
        render();
      },
      onLaunchMatch: launchMatch,
    });
  } else if (currentScreen === 'collection') {
    renderCollectionScreen(content, store, {
      onNavigate: setScreen,
      onInspectHero: (heroId) => {
        store.inspectedHero = heroId;
        render();
      },
      onEquipHero: (heroId) => {
        PlayerStore.selectHero(heroId);
        render();
      },
      onEquipSkin: (heroId, skinId) => {
        PlayerStore.equipSkin(heroId, skinId);
        render();
      },
    });
  } else if (currentScreen === 'shop') {
    renderShopScreen(content, store, {
      onNavigate: setScreen,
      onChangeShopTab: (tab) => {
        store.shopTab = tab;
        render();
      },
      onBuyHero: (heroId, price) => {
        if (PlayerStore.spendCredits(price)) {
          PlayerStore.unlockHero(heroId);
          render();
        }
      },
      onBuyRandomCage: (price) => {
        if (PlayerStore.spendCoins(price)) {
          setScreen('cage');
        }
      },
      onBuySkin: (heroId, skinId, price) => {
        if (PlayerStore.spendCoins(price)) {
          PlayerStore.unlockSkin(heroId, skinId);
          PlayerStore.equipSkin(heroId, skinId);
          render();
        }
      },
      onBuyTerrain: (terrainId, price) => {
        if (PlayerStore.spendCredits(price)) {
          PlayerStore.unlockTerrain(terrainId);
          PlayerStore.equipTerrain(terrainId);
          render();
        }
      },
      onEquipTerrain: (terrainId) => {
        PlayerStore.equipTerrain(terrainId);
        render();
      },
    });
  } else if (currentScreen === 'ranked') {
    renderRankedScreen(content, {
      onNavigate: setScreen,
    });
  }
}

render();
