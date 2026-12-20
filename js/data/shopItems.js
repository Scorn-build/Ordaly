// Catalogue centralisé de la Boutique :
// - Héros en achat direct (prix élevé)
// - Cages aléatoires (prix réduit)
// - Skins de héros
// - Terrains (changent le fond de l'arène)

export const SHOP_PRICES = {
  HERO_DIRECT: 400,
  RANDOM_CAGE: 200,
};

export const SHOP_SKINS = [
  // Magicien
  { id: 'default', heroId: 'magicien', name: 'Classique', price: 0, accent: '#facc15', ring: '#fef08a' },
  { id: 'astral', heroId: 'magicien', name: 'Astral', price: 150, accent: '#38bdf8', ring: '#bae6fd' },
  // Assassin
  { id: 'default', heroId: 'assassin', name: 'Classique', price: 0, accent: '#34d399', ring: '#a7f3d0' },
  { id: 'ombre', heroId: 'assassin', name: 'Ombre', price: 150, accent: '#a855f7', ring: '#e9d5ff' },
  // Ogre
  { id: 'default', heroId: 'ogre', name: 'Classique', price: 0, accent: '#fb923c', ring: '#fed7aa' },
  { id: 'magma', heroId: 'ogre', name: 'Magma', price: 150, accent: '#ef4444', ring: '#fecaca' },
  // Occultiste
  { id: 'default', heroId: 'occultiste', name: 'Classique', price: 0, accent: '#e879f9', ring: '#f5d0fe' },
  { id: 'neant', heroId: 'occultiste', name: 'Néant', price: 150, accent: '#22d3ee', ring: '#cffafe' },
];

export const SHOP_TERRAINS = [
  {
    id: 'default',
    name: 'Pierre Ancienne',
    price: 0,
    inner: '#231e19',
    mid: '#15120f',
    outer: '#0c0a08',
    grid: 'rgba(217, 179, 108, 0.06)',
  },
  {
    id: 'foret',
    name: 'Forêt Nocturne',
    price: 250,
    inner: '#182b20',
    mid: '#0e1b14',
    outer: '#070e0a',
    grid: 'rgba(52, 211, 153, 0.08)',
  },
  {
    id: 'glace',
    name: 'Sanctuaire Gelé',
    price: 250,
    inner: '#16293d',
    mid: '#0d1a29',
    outer: '#070d16',
    grid: 'rgba(56, 189, 248, 0.09)',
  },
  {
    id: 'braise',
    name: 'Forge de Braise',
    price: 300,
    inner: '#331712',
    mid: '#1f0e0b',
    outer: '#110705',
    grid: 'rgba(251, 146, 60, 0.09)',
  },
];

export function getTerrainById(terrainId) {
  return SHOP_TERRAINS.find(t => t.id === terrainId) || SHOP_TERRAINS[0];
}

export function getSkinById(heroId, skinId) {
  return (
    SHOP_SKINS.find(s => s.heroId === heroId && s.id === skinId) ||
    SHOP_SKINS.find(s => s.heroId === heroId && s.id === 'default')
  );
}
