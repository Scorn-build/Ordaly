// Gestionnaire centralisé de préchargement et de mise en cache des images d'Ordaly
import { HERO_LIST } from '../data/heroes.js';

const imageCache = new Map();

const STATIC_ASSETS = [
  // Fonds UI
  'assets/images/ui/menu_bg.jpeg',
  'assets/images/ui/win_bg.jpeg',
  'assets/images/ui/defeat_bg.jpeg',
  // Terrain & Autel
  'assets/images/terrains/terrain.jpg',
  'assets/images/terrains/autel.png',
  // Gemmes HUD
  'assets/images/gems/gem.png',
  'assets/images/gems/gem_shield.png',
  'assets/images/gems/gem_broken.png',
  // Effets spéciaux (FX)
  'assets/images/fx/rayon_noir.png',
  'assets/images/fx/double_dagues.png',
  'assets/images/fx/coup_de_crane.png',
  'assets/images/fx/cage_obscure.png',
  'assets/images/fx/drain_de_vie.png',
  'assets/images/fx/elim.png',
];

function getAllAssetPaths() {
  const heroPaths = HERO_LIST.map((h) => h.image).filter(Boolean);
  return Array.from(new Set([...STATIC_ASSETS, ...heroPaths]));
}

/**
 * Précharge une seule image et la garde en cache mémoire.
 * Ne rejette jamais afin qu'une image optionnelle manquante ne bloque pas le jeu.
 */
export function preloadImage(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) return imageCache.get(src);

  const promise = new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve(img)).catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

/**
 * Précharge toutes les images du jeu (héros, UI, terrains, gemmes, FX).
 * Optionnellement appelle onProgress(loaded, total) à chaque image prête.
 */
export function preloadAllGameImages(onProgress) {
  const paths = getAllAssetPaths();
  let loaded = 0;
  const total = paths.length;

  return Promise.all(
    paths.map((src) =>
      preloadImage(src).then((img) => {
        loaded += 1;
        if (typeof onProgress === 'function') {
          onProgress(loaded, total);
        }
        return img;
      })
    )
  );
}