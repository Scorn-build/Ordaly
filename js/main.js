// Point d'entrée principal : gère la navigation entre tous les écrans d'Ordaly
import { PlayerStore } from './state/playerStore.js';
import { HERO_LIST } from './data/heroes.js';
import { renderCageScreen } from './screens/cageScreen.js';
import { renderIntroScreen } from './screens/introScreen.js';
import { renderStarterHeroScreen } from './screens/starterHeroScreen.js';
import { renderHomeScreen } from './screens/homeScreen.js';
import { renderCollectionScreen } from './screens/collectionScreen.js';
import { renderShopScreen } from './screens/shopScreen.js';
import { renderLoadingScreen } from './screens/loadingScreen.js';
import { renderRankedScreen } from './screens/rankedScreen.js';
import { GameController } from './game/gameController.js';
import { OnlineMatch } from './network/onlineMatch.js';
import { AudioManager } from './game/audioManager.js';
import { preloadAllGameImages } from './utils/imagePreloader.js';

const appRoot = document.getElementById('app-shell');
const store = PlayerStore.load();

// Précharge toutes les images dès l'ouverture pour éviter les temps de chargement en jeu
const imagesReadyPromise = preloadAllGameImages();

// Au tout premier lancement (ou sans héros débloqué), on affiche d'abord l'écran d'intro simple
let currentScreen = (store.starterCageOpened && store.unlockedHeroes.length > 0) ? 'home' : 'intro';
let activeGame = null;

function handleAppClick(e) {
  if (currentScreen === 'game' || currentScreen === 'loading') return;

  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) {
    const targetScreen = navBtn.dataset.nav;
    if (targetScreen && targetScreen !== currentScreen) {
      e.preventDefault();
      e.stopPropagation();
      AudioManager.playButton();
      setScreen(targetScreen);
      return;
    }
  }

  const btn = e.target.closest('button');
  if (btn && btn.id !== 'btn-menu-mute') {
    AudioManager.playButton();
  }
}

appRoot.addEventListener('click', handleAppClick, { capture: true });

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
    setScreen('starter');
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
  renderLoadingScreen(content, matchConfig, async () => {
    await imagesReadyPromise;
    currentScreen = 'game';
    AudioManager.stopTheme();
    appRoot.innerHTML = '';
    activeGame = new GameController(appRoot, matchConfig, (p1Won) => {
      // Récompense de fin de partie en entraînement
      PlayerStore.addCoins(p1Won ? 50 : 15);
      OnlineMatch.stopListening();
      activeGame = null;
      setScreen('home');
    });
  });
}

function openOnlineLobby() {
  const heroId = store.selectedHero || store.unlockedHeroes[0];
  if (!heroId) {
    setScreen('starter');
    return;
  }

  const skinId = store.equippedSkins?.[heroId] || 'default';
  const terrainId = store.equippedTerrain || 'default';
  const playerName = store.username || 'Joueur';

  currentScreen = 'online_lobby';
  appRoot.innerHTML = `
    <div class="w-full h-full flex flex-col items-center justify-center p-5 gap-4 bg-[#06080d] text-white">
      <div class="w-full max-w-sm bg-slate-900/90 border border-slate-700 rounded-2xl p-5 flex flex-col gap-4">
        <div class="flex items-center justify-between">
          <div>
            <div class="text-[10px] uppercase tracking-widest text-cyan-300 font-bold">Multijoueur</div>
            <h2 class="text-lg font-black">Duel 1vs1 en ligne</h2>
          </div>
          <button id="btn-online-back" class="text-xs font-bold px-3 py-1 rounded-lg bg-slate-800 text-slate-200">Retour</button>
        </div>

        <button id="btn-create-room" class="hud-btn w-full py-3 rounded-xl bg-amber-400 text-slate-950 font-black text-xs uppercase">
          Créer une salle
        </button>

        <div id="room-wait-box" class="hidden rounded-xl bg-slate-950 border border-amber-400/40 p-3 text-center flex flex-col gap-1">
          <div class="text-[10px] uppercase text-slate-400 font-bold">Code de la salle</div>
          <div id="room-code-display" class="text-2xl font-black tracking-widest text-amber-300">ORD-0000</div>
          <div class="text-[11px] text-slate-300 animate-pulse">En attente de l'adversaire…</div>
        </div>

        <div class="border-t border-slate-800 pt-3 flex flex-col gap-2">
          <label class="text-[10px] uppercase text-slate-400 font-bold">Rejoindre une salle</label>
          <div class="flex gap-2">
            <input
              id="input-room-code"
              type="text"
              placeholder="ORD-4821"
              class="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold uppercase text-white focus:outline-none focus:border-cyan-400"
            />
            <button id="btn-join-room" class="hud-btn px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs uppercase">
              Rejoindre
            </button>
          </div>
          <div id="online-error" class="hidden text-[11px] text-red-400 font-bold"></div>
        </div>
      </div>
    </div>
  `;

  const showError = (msg) => {
    const errEl = document.getElementById('online-error');
    if (errEl) {
      errEl.textContent = msg;
      errEl.classList.remove('hidden');
    }
  };

  document.getElementById('btn-online-back')?.addEventListener('click', () => {
    OnlineMatch.stopListening();
    setScreen('home');
  });

  document.getElementById('btn-create-room')?.addEventListener('click', async () => {
    try {
      const { roomId } = await OnlineMatch.createRoom({
        name: playerName,
        heroId,
        skinId,
        terrainId,
      });
      document.getElementById('room-code-display').textContent = roomId;
      document.getElementById('room-wait-box').classList.remove('hidden');
      document.getElementById('btn-create-room').disabled = true;

      OnlineMatch.listenRoom(roomId, (roomData) => {
        if (roomData.status === 'playing' && roomData.p2) {
          OnlineMatch.stopListening();
          const matchConfig = {
            mode: 'normal_1v1',
            roomId,
            myRole: 'p1',
            p1HeroId: roomData.p1.heroId,
            p2HeroId: roomData.p2.heroId,
            p1SkinId: roomData.p1.skinId || 'default',
            p2SkinId: roomData.p2.skinId || 'default',
            p1Name: roomData.p1.name,
            p2Name: roomData.p2.name,
            terrainId: roomData.p1.terrainId || 'default',
          };
          launchOnlineMatch(matchConfig);
        }
      });
    } catch (err) {
      showError(err.message || 'Impossible de créer la salle.');
    }
  });

  document.getElementById('btn-join-room')?.addEventListener('click', async () => {
    try {
      const code = document.getElementById('input-room-code')?.value || '';
      const { roomId, roomData } = await OnlineMatch.joinRoom(code, {
        name: playerName,
        heroId,
        skinId,
      });
      const matchConfig = {
        mode: 'normal_1v1',
        roomId,
        myRole: 'p2',
        p1HeroId: roomData.p1.heroId,
        p2HeroId: heroId,
        p1SkinId: roomData.p1.skinId || 'default',
        p2SkinId: skinId,
        p1Name: roomData.p1.name,
        p2Name: playerName,
        terrainId: roomData.p1.terrainId || 'default',
      };
      launchOnlineMatch(matchConfig);
    } catch (err) {
      showError(err.message || 'Impossible de rejoindre la salle.');
    }
  });
}

function launchOnlineMatch(matchConfig) {
  currentScreen = 'loading';
  appRoot.innerHTML = `<div id="screen-content" class="w-full h-full flex-1 min-h-0"></div>`;
  const content = document.getElementById('screen-content');
  renderLoadingScreen(content, matchConfig, async () => {
    await imagesReadyPromise;
    currentScreen = 'game';
    AudioManager.stopTheme();
    appRoot.innerHTML = '';
    activeGame = new GameController(appRoot, matchConfig, () => {
      // Pas de gain de pièces en mode Normal 1vs1 pour l'instant
      OnlineMatch.stopListening();
      activeGame = null;
      setScreen('home');
    });
  });
}

function render() {
  const showNav = ['home', 'collection', 'shop', 'ranked'].includes(currentScreen);
  if (showNav) {
    AudioManager.startTheme();
  }
  appRoot.innerHTML = `
    <div id="menu-bg-wrapper" class="relative w-full h-full flex flex-col flex-1 min-h-0 overflow-hidden">
      ${showNav ? `
        <div
          class="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none scale-105"
          style="background-image: url('assets/images/ui/menu_bg.jpeg');"
        ></div>
        <div class="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/60 to-slate-950/90 pointer-events-none"></div>
      ` : ''}
      <div id="screen-content" class="relative z-10 w-full flex-1 min-h-0 overflow-hidden"></div>
      ${showNav ? `
        <button
          id="btn-menu-mute"
          title="Couper / Activer le son"
          class="fixed top-2 right-2 z-40 w-7 h-7 rounded-full bg-slate-950/60 border border-slate-700/60 text-xs flex items-center justify-center backdrop-blur-sm opacity-75 hover:opacity-100"
        >
          ${AudioManager.muted ? '🔇' : '🔊'}
        </button>
      ` : ''}
      <div class="relative z-20">${renderNavBar(showNav)}</div>
    </div>
  `;

  const muteBtn = document.getElementById('btn-menu-mute');
  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      const muted = AudioManager.toggleMute();
      muteBtn.textContent = muted ? '🔇' : '🔊';
    });
  }

  const content = document.getElementById('screen-content');

  if (currentScreen === 'intro') {
    AudioManager.startTheme();
    renderIntroScreen(content, () => {
      AudioManager.playButton();
      setScreen('starter');
    });
  } else if (currentScreen === 'starter') {
    renderStarterHeroScreen(content, (heroId) => {
      PlayerStore.unlockHero(heroId);
      PlayerStore.selectHero(heroId);
      store.starterCageOpened = true;
      PlayerStore.save();
      setScreen('home');
    });
  } else if (currentScreen === 'cage') {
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
      onLaunchMatch: () => {
        if (store.selectedMode === 'normal_1v1') {
          openOnlineLobby();
        } else {
          launchMatch();
        }
      },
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
      onSave: () => PlayerStore.save(),
    });
  } else if (currentScreen === 'ranked') {
    renderRankedScreen(content, {
      onNavigate: setScreen,
    });
  }
}

render();