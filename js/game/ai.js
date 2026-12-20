// IA déterministe pour le mode Entraînement (P2)
import { ARENA } from './constants.js';
import { Geometry } from './geometry.js';
import { RulesEngine } from './rulesEngine.js';

export const TacticalAI = {
  getAltarBlockPoint(ai, p1) {
    const vx = p1.x - ARENA.ALTAR_X;
    const vy = p1.y - ARENA.ALTAR_Y;
    const dist = Math.hypot(vx, vy) || 1;
    const offset = ARENA.ALTAR_R + ai.r + 6;
    return { x: ARENA.ALTAR_X + (vx / dist) * offset, y: ARENA.ALTAR_Y + (vy / dist) * offset };
  },

  getMeleeInterceptPoint(ai, p1) {
    const toAltarX = ARENA.ALTAR_X - p1.x;
    const toAltarY = ARENA.ALTAR_Y - p1.y;
    const dAltar = Math.hypot(toAltarX, toAltarY) || 1;
    const contactDist = ai.r + p1.r + 4;
    return { x: p1.x + (toAltarX / dAltar) * contactDist, y: p1.y + (toAltarY / dAltar) * contactDist };
  },

  chooseMove(state) {
    const ai = state.heroes.p2;
    const p1 = state.heroes.p1;
    const moveToward = (tx, ty, mode) => {
      const c = Geometry.clampDestination(ai.x, ai.y, tx, ty, mode === 'run' ? ARENA.D2 : ARENA.D1, ai.r, p1);
      return { x: c.x, y: c.y, mode };
    };

    if (ai.gems >= 3) {
      const dAltar = Geometry.edgeDist(ai.x, ai.y, ai.r, ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R);
      return moveToward(ARENA.ALTAR_X, ARENA.ALTAR_Y, dAltar <= ARENA.D1 + 10 ? 'walk' : 'run');
    }

    if (ai.classId === 'assassin') {
      const dP1 = Geometry.edgeDist(ai.x, ai.y, ai.r, p1.x, p1.y, p1.r);
      const blockPt = this.getAltarBlockPoint(ai, p1);
      if (dP1 > ARENA.D1 + 12) return moveToward(blockPt.x, blockPt.y, 'run');
      return moveToward(blockPt.x, blockPt.y, 'walk');
    }

    const dAltar = Geometry.edgeDist(ai.x, ai.y, ai.r, ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R);
    if (!Geometry.isTouchingAltar(ai) && dAltar > 12) {
      return moveToward(ARENA.ALTAR_X, ARENA.ALTAR_Y, dAltar <= ARENA.D1 ? 'walk' : 'run');
    }
    return { x: ai.x, y: ai.y, mode: 'walk' };
  },

  chooseAction(state) {
    const ai = state.heroes.p2;
    const p1 = state.heroes.p1;
    const def = RulesEngine.getHeroDef(ai);

    for (let i = 0; i < def.skills.length; i++) {
      if (def.skills[i].offensive && RulesEngine.canUseSkill(state, 'p2', i)) {
        return { type: 'skill', index: i };
      }
    }
    if (RulesEngine.canUseBaseAttack(state, 'p2')) return { type: 'base' };

    const ctrlIdx = def.skills.findIndex(s => s.id === 'cage_obscure' || s.id === 'coup_de_tete');
    if (ctrlIdx !== -1 && RulesEngine.canUseSkill(state, 'p2', ctrlIdx)) {
      return { type: 'skill', index: ctrlIdx };
    }

    const concIdx = def.skills.findIndex(s => s.id === 'concentration' || s.id === 'renforcement');
    if (concIdx !== -1 && RulesEngine.canUseSkill(state, 'p2', concIdx)) {
      return { type: 'skill', index: concIdx };
    }

    const dashIdx = def.skills.findIndex(s => s.id === 'pas_du_vide');
    if (dashIdx !== -1 && RulesEngine.canUseSkill(state, 'p2', dashIdx)) {
      return { type: 'skill', index: dashIdx, target: this.getMeleeInterceptPoint(ai, p1) };
    }

    return { type: 'pass' };
  },
};
