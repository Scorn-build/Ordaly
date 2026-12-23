// Catalogue Boutique : Héros (crédits), Skins (rareté / classé), Terrains (crédits), Cages
export const SHOP_PRICES = {
  HERO_CREDITS: 250,   // Achat direct d'un héros uniquement en crédits payants
  RANDOM_CAGE: 450,    // Cage plus chère : peut donner un skin, un terrain ou un héros (rare)
};

export const SKIN_RARITY = {
  common: { label: 'Commun', color: 'text-slate-300 border-slate-600 bg-slate-800/70' },
  rare: { label: 'Rare', color: 'text-sky-200 border-sky-400/50 bg-sky-500/20' },
  epic: { label: 'Épique', color: 'text-purple-200 border-purple-400/50 bg-purple-500/20' },
  legendary: { label: 'Légendaire', color: 'text-amber-200 border-amber-400/60 bg-amber-500/20' },
};

export const SHOP_SKINS = [
  // Magicien
  { id: 'default', heroId: 'magicien', name: 'Classique', rarity: 'common', price: 0, rankedOnly: false, accent: '#facc15', ring: '#fef08a' },
  { id: 'mag_astral', heroId: 'magicien', name: 'Astral', rarity: 'rare', price: 220, rankedOnly: false, accent: '#38bdf8', ring: '#bae6fd' },
  { id: 'mag_solaire', heroId: 'magicien', name: 'Archimage Solaire', rarity: 'legendary', price: 0, rankedOnly: true, accent: '#fbbf24', ring: '#fef3c7' },

  // Assassin
  { id: 'default', heroId: 'assassin', name: 'Classique', rarity: 'common', price: 0, rankedOnly: false, accent: '#34d399', ring: '#a7f3d0' },
  { id: 'ass_ombre', heroId: 'assassin', name: 'Ombre', rarity: 'epic', price: 420, rankedOnly: false, accent: '#a855f7', ring: '#e9d5ff' },
  { id: 'ass_fantome', heroId: 'assassin', name: 'Lame Spectrale', rarity: 'legendary', price: 0, rankedOnly: true, accent: '#2dd4bf', ring: '#ccfbf1' },

  // Ogre
  { id: 'default', heroId: 'ogre', name: 'Classique', rarity: 'common', price: 0, rankedOnly: false, accent: '#fb923c', ring: '#fed7aa' },
  { id: 'ogr_magma', heroId: 'ogre', name: 'Magma', rarity: 'epic', price: 420, rankedOnly: false, accent: '#ef4444', ring: '#fecaca' },
  { id: 'ogr_titan', heroId: 'ogre', name: 'Titan d’Obsidienne', rarity: 'legendary', price: 0, rankedOnly: true, accent: '#f97316', ring: '#ffedd5' },

  // Occultiste
  { id: 'default', heroId: 'occultiste', name: 'Classique', rarity: 'common', price: 0, rankedOnly: false, accent: '#e879f9', ring: '#f5d0fe' },
  { id: 'occ_neant', heroId: 'occultiste', name: 'Néant', rarity: 'rare', price: 240, rankedOnly: false, accent: '#22d3ee', ring: '#a5f3fc' },
  { id: 'occ_eclat', heroId: 'occultiste', name: 'Souveraine du Voile', rarity: 'legendary', price: 0, rankedOnly: true, accent: '#d946ef', ring: '#fae8ff' },
];

export const SHOP_TERRAINS = [
  {
    id: 'default',
    name: 'Sanctuaire Doré',
    creditsPrice: 0,
    inner: '#231e19',
    mid: '#15120f',
    outer: '#0c0a08',
    grid: 'rgba(217, 179, 108, 0.14)',
  },
  {
    id: 'ter_glace',
    name: 'Citadelle de Givre',
    creditsPrice: 120,
    inner: '#142636',
    mid: '#0b1824',
    outer: '#060c12',
    grid: 'rgba(125, 211, 252, 0.16)',
  },
  {
    id: 'ter_braise',
    name: 'Arène des Braises',
    creditsPrice: 150,
    inner: '#331712',
    mid: '#1f0d0a',
    outer: '#0f0604',
    grid: 'rgba(251, 146, 60, 0.16)',
  },
  {
    id: 'ter_neant',
    name: 'Abysse Astral',
    creditsPrice: 180,
    inner: '#1e1238',
    mid: '#100921',
    outer: '#07040f',
    grid: 'rgba(192, 132, 252, 0.16)',
  },
];

export function getSkinById(heroId, skinId) {
  return (
    SHOP_SKINS.find(s => s.heroId === heroId && s.id === skinId) ||
    SHOP_SKINS.find(s => s.heroId === heroId && s.id === 'default') ||
    { id: 'default', name: 'Classique', rarity: 'common', price: 0, rankedOnly: false, accent: '#facc15', ring: '#fef08a' }
  );
}

export function getTerrainById(terrainId) {
  return SHOP_TERRAINS.find(t => t.id === terrainId) || SHOP_TERRAINS[0];
}
