// Catalogue Boutique : Cages, Héros (crédits), Skins (rareté / Classé), Terrains (crédits)

export const CAGE_PRICE_COINS = 500;
export const DUPLICATE_HERO_REFUND = 250;

export const HERO_PRICES_CREDITS = {
  magicien: 800,
  assassin: 800,
  ogre: 800,
  occultiste: 800,
};

export const RARITY_META = {
  common: { label: 'Commun', color: 'text-slate-300', badge: 'bg-slate-800 text-slate-300 border-slate-600' },
  rare: { label: 'Rare', color: 'text-sky-300', badge: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  epic: { label: 'Épique', color: 'text-purple-300', badge: 'bg-purple-500/20 text-purple-200 border-purple-400/40' },
  legendary: { label: 'Légendaire', color: 'text-amber-300', badge: 'bg-amber-500/20 text-amber-200 border-amber-400/50' },
};

export const SHOP_SKINS = [
  // Magicien
  { id: 'default', heroId: 'magicien', name: 'Classique', rarity: 'common', priceCoins: 0, rankedOnly: false, accent: '#facc15', ring: '#fef08a' },
  { id: 'azur', heroId: 'magicien', name: 'Azur', rarity: 'rare', priceCoins: 350, rankedOnly: false, accent: '#38bdf8', ring: '#bae6fd' },
  { id: 'astral', heroId: 'magicien', name: 'Astral', rarity: 'epic', priceCoins: 750, rankedOnly: false, accent: '#a855f7', ring: '#e9d5ff' },
  { id: 'solaire', heroId: 'magicien', name: 'Solaire', rarity: 'legendary', priceCoins: 0, rankedOnly: true, accent: '#f59e0b', ring: '#fde68a' },

  // Assassin
  { id: 'default', heroId: 'assassin', name: 'Classique', rarity: 'common', priceCoins: 0, rankedOnly: false, accent: '#34d399', ring: '#a7f3d0' },
  { id: 'emeraude', heroId: 'assassin', name: 'Émeraude', rarity: 'rare', priceCoins: 350, rankedOnly: false, accent: '#10b981', ring: '#6ee7b7' },
  { id: 'cramoisi', heroId: 'assassin', name: 'Cramoisi', rarity: 'epic', priceCoins: 750, rankedOnly: false, accent: '#f43f5e', ring: '#fda4af' },
  { id: 'fantome', heroId: 'assassin', name: 'Fantôme', rarity: 'legendary', priceCoins: 0, rankedOnly: true, accent: '#e2e8f0', ring: '#f8fafc' },

  // Ogre
  { id: 'default', heroId: 'ogre', name: 'Classique', rarity: 'common', priceCoins: 0, rankedOnly: false, accent: '#fb923c', ring: '#fed7aa' },
  { id: 'basalte', heroId: 'ogre', name: 'Basalte', rarity: 'rare', priceCoins: 350, rankedOnly: false, accent: '#94a3b8', ring: '#cbd5e1' },
  { id: 'magma', heroId: 'ogre', name: 'Magma', rarity: 'epic', priceCoins: 750, rankedOnly: false, accent: '#ef4444', ring: '#fca5a5' },
  { id: 'titan', heroId: 'ogre', name: 'Titan d’Or', rarity: 'legendary', priceCoins: 0, rankedOnly: true, accent: '#facc15', ring: '#fef08a' },

  // Occultiste
  { id: 'default', heroId: 'occultiste', name: 'Classique', rarity: 'common', priceCoins: 0, rankedOnly: false, accent: '#e879f9', ring: '#f5d0fe' },
  { id: 'neant', heroId: 'occultiste', name: 'Néant', rarity: 'rare', priceCoins: 350, rankedOnly: false, accent: '#22d3ee', ring: '#a5f3fc' },
  { id: 'abyssal', heroId: 'occultiste', name: 'Abyssal', rarity: 'epic', priceCoins: 750, rankedOnly: false, accent: '#818cf8', ring: '#c7d2fe' },
  { id: 'eclipse', heroId: 'occultiste', name: 'Éclipse', rarity: 'legendary', priceCoins: 0, rankedOnly: true, accent: '#fb7185', ring: '#fecdd3' },
];

export const SHOP_TERRAINS = [
  {
    id: 'default',
    name: 'Arène Antique',
    priceCredits: 0,
    inner: '#231e19',
    mid: '#15120f',
    outer: '#0c0a08',
    grid: 'rgba(217, 179, 108, 0.08)',
  },
  {
    id: 'glacier',
    name: 'Citadelle de Glace',
    priceCredits: 450,
    inner: '#1e3a5f',
    mid: '#0f233d',
    outer: '#071222',
    grid: 'rgba(125, 211, 252, 0.12)',
  },
  {
    id: 'volcan',
    name: 'Fosse de Lave',
    priceCredits: 550,
    inner: '#4a1d14',
    mid: '#260e0a',
    outer: '#110604',
    grid: 'rgba(251, 146, 60, 0.12)',
  },
  {
    id: 'foret',
    name: 'Sanctuaire Sylvestre',
    priceCredits: 500,
    inner: '#163526',
    mid: '#0c2017',
    outer: '#06110c',
    grid: 'rgba(52, 211, 153, 0.12)',
  },
];

export function getSkinById(heroId, skinId) {
  return (
    SHOP_SKINS.find(s => s.heroId === heroId && s.id === skinId) ||
    SHOP_SKINS.find(s => s.heroId === heroId && s.id === 'default') ||
    { id: 'default', name: 'Classique', accent: '#facc15', ring: '#fef08a' }
  );
}

export function getTerrainById(terrainId) {
  return SHOP_TERRAINS.find(t => t.id === terrainId) || SHOP_TERRAINS[0];
}
