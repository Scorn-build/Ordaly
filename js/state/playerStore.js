// Sauvegarde automatique dans localStorage (prête pour un futur backend en ligne)
const STORAGE_KEY = 'ordaly_player_v1';

const DEFAULT_STATE = {
  username: 'Joueur',          // Pseudo affiché sur l'écran VS
  coins: 500,                  // Pièces gagnées en jouant
  credits: 0,                  // Crédits payants (pour terrains & héros directs)
  starterCageOpened: false,    // false au tout départ -> force l'ouverture de la 1re cage
  unlockedHeroes: [],          // [] au tout départ
  selectedHero: null,          // Héros équipé pour jouer
  ownedSkins: {},              // { magicien: ['default'], ... }
  equippedSkins: {},           // { magicien: 'default', ... }
  ownedTerrains: ['default'],  // Terrains possédés
  equippedTerrain: 'default',  // Terrain affiché dans l'arène
  selectedMode: 'training',    // 'training' | 'normal_1v1' | 'normal_2v2' | 'ranked'
};

export const PlayerStore = {
  data: null,

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      this.data = raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : { ...DEFAULT_STATE };
      if (typeof this.data.credits !== 'number') this.data.credits = 0;
      if (!this.data.username) this.data.username = 'Joueur';
    } catch (_) {
      this.data = { ...DEFAULT_STATE };
    }
    return this.data;
  },

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (_) {}
  },

  reset() {
    this.data = { ...DEFAULT_STATE };
    this.save();
  },

  unlockHero(heroId) {
    if (!this.data.unlockedHeroes.includes(heroId)) {
      this.data.unlockedHeroes.push(heroId);
    }
    if (!this.data.ownedSkins[heroId]) {
      this.data.ownedSkins[heroId] = ['default'];
    }
    if (!this.data.equippedSkins[heroId]) {
      this.data.equippedSkins[heroId] = 'default';
    }
    if (!this.data.selectedHero) {
      this.data.selectedHero = heroId;
    }
    this.save();
  },

  selectHero(heroId) {
    if (this.data.unlockedHeroes.includes(heroId)) {
      this.data.selectedHero = heroId;
      this.save();
    }
  },

  addCoins(amount) {
    this.data.coins = Math.max(0, (this.data.coins || 0) + amount);
    this.save();
  },

  spendCoins(amount) {
    if ((this.data.coins || 0) < amount) return false;
    this.data.coins -= amount;
    this.save();
    return true;
  },

  addCredits(amount) {
    this.data.credits = Math.max(0, (this.data.credits || 0) + amount);
    this.save();
  },

  spendCredits(amount) {
    if ((this.data.credits || 0) < amount) return false;
    this.data.credits -= amount;
    this.save();
    return true;
  },

  unlockSkin(heroId, skinId) {
    if (!this.data.ownedSkins[heroId]) this.data.ownedSkins[heroId] = ['default'];
    if (!this.data.ownedSkins[heroId].includes(skinId)) {
      this.data.ownedSkins[heroId].push(skinId);
      this.save();
    }
  },

  equipSkin(heroId, skinId) {
    if (this.data.ownedSkins[heroId]?.includes(skinId)) {
      this.data.equippedSkins[heroId] = skinId;
      this.save();
    }
  },

  unlockTerrain(terrainId) {
    if (!this.data.ownedTerrains.includes(terrainId)) {
      this.data.ownedTerrains.push(terrainId);
      this.save();
    }
  },

  equipTerrain(terrainId) {
    if (this.data.ownedTerrains.includes(terrainId)) {
      this.data.equippedTerrain = terrainId;
      this.save();
    }
  },
};
