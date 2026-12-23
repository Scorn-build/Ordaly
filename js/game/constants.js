// Constantes géométriques et portées strictement indépendantes du rendu
export const ARENA = {
  W: 900,
  H: 1400,
  EQUIL_SIDE: 900 * 0.68,
  EQUIL_P1_X: 900 * 0.5 - (900 * 0.68) / 2,
  EQUIL_P2_X: 900 * 0.5 + (900 * 0.68) / 2,
  EQUIL_HERO_Y: 1400 * 0.22 + (900 * 0.68) * Math.sqrt(3) / 2,
  ALTAR_X: 900 * 0.5,
  ALTAR_Y: 1400 * 0.22,
  ALTAR_R: 84,
  HERO_R: 60, // Jetons plus gros et plus lisibles
  MARGIN: 20,
  RANGE_EPS: 2,
  // Distances proportionnelles à la largeur W (bord-à-bord)
  D1: 900 * 0.16, // 144 — mêlée / marche
  D2: 900 * 0.34, // 306 — distance base / course / Cage obscure
  D3: 900 * 0.56, // 504 — portée longue
};
