// Utilitaires de distance, collision et contact avec l'Autel
import { ARENA } from './constants.js';

export const Geometry = {
  distCenters(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  },

  edgeDist(x1, y1, r1, x2, y2, r2) {
    return Math.hypot(x2 - x1, y2 - y1) - (r1 + r2);
  },

  isTouchingAltar(hero) {
    return this.edgeDist(hero.x, hero.y, hero.r, ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R) <= 0.5;
  },

  clampDestination(startX, startY, targetX, targetY, maxDist, heroR, otherHero) {
    let dx = targetX - startX;
    let dy = targetY - startY;
    const len = Math.hypot(dx, dy);
    if (len > maxDist && len > 0) {
      dx = (dx / len) * maxDist;
      dy = (dy / len) * maxDist;
    }
    let x = startX + dx;
    let y = startY + dy;

    const minX = ARENA.MARGIN + heroR;
    const maxX = ARENA.W - ARENA.MARGIN - heroR;
    const minY = ARENA.MARGIN + heroR;
    const maxY = ARENA.H - ARENA.MARGIN - heroR;
    x = Math.max(minX, Math.min(maxX, x));
    y = Math.max(minY, Math.min(maxY, y));

    if (otherHero) {
      const minSep = heroR + otherHero.r + 1;
      const ox = x - otherHero.x;
      const oy = y - otherHero.y;
      const od = Math.hypot(ox, oy);
      if (od < minSep) {
        const nx = od > 0.001 ? ox / od : 0;
        const ny = od > 0.001 ? oy / od : -1;
        x = otherHero.x + nx * minSep;
        y = otherHero.y + ny * minSep;
        x = Math.max(minX, Math.min(maxX, x));
        y = Math.max(minY, Math.min(maxY, y));
      }
    }

    return { x, y };
  },
};
