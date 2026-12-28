// IA tactique avancée pour le mode Entraînement (P2) : évaluation de positions et simulation via RulesEngine
import { ARENA } from './constants.js';
import { Geometry } from './geometry.js';
import { RulesEngine } from './rulesEngine.js';

function cloneState(state) {
  return {
    ...state,
    history: [],
    heroes: {
      p1: {
        ...state.heroes.p1,
        skillsReady: [...state.heroes.p1.skillsReady],
        skillsSpentForever: [...(state.heroes.p1.skillsSpentForever || [false, false, false])],
      },
      p2: {
        ...state.heroes.p2,
        skillsReady: [...state.heroes.p2.skillsReady],
        skillsSpentForever: [...(state.heroes.p2.skillsSpentForever || [false, false, false])],
      },
    },
  };
}

export const TacticalAI = {
  getAltarBlockPoint(ai, p1) {
    const vx = p1.x - ARENA.ALTAR_X;
    const vy = p1.y - ARENA.ALTAR_Y;
    const dist = Math.hypot(vx, vy) || 1;
    const offset = ARENA.ALTAR_R + ai.r + 6;
    return {
      x: ARENA.ALTAR_X + (vx / dist) * offset,
      y: ARENA.ALTAR_Y + (vy / dist) * offset,
    };
  },

  getMeleeInterceptPoint(ai, p1) {
    const toAltarX = ARENA.ALTAR_X - p1.x;
    const toAltarY = ARENA.ALTAR_Y - p1.y;
    const dAltar = Math.hypot(toAltarX, toAltarY) || 1;
    const contactDist = ai.r + p1.r + 4;
    return {
      x: p1.x + (toAltarX / dAltar) * contactDist,
      y: p1.y + (toAltarY / dAltar) * contactDist,
    };
  },

  getMaxAttackRange(hero) {
    const def = RulesEngine.getHeroDef(hero);
    let maxR = def.baseAttack?.range || 0;
    for (let i = 0; i < def.skills.length; i++) {
      const sk = def.skills[i];
      if (hero.skillsReady[i] && sk.needsTarget && (sk.range || 0) > maxR) {
        maxR = sk.range;
      }
    }
    return maxR;
  },

  evaluateMoveState(simState, mode) {
    const ai = simState.heroes.p2;
    const p1 = simState.heroes.p1;
    const aiDef = RulesEngine.getHeroDef(ai);
    const p1Def = RulesEngine.getHeroDef(p1);

    // 1. Victoire immédiate sur l'Autel
    if (simState.phase === 'ended' && simState.winner === 'p2') {
      return 100000;
    }

    let score = 0;

    const dAiAltar = Geometry.edgeDist(ai.x, ai.y, ai.r, ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R);
    const dP1Altar = Geometry.edgeDist(p1.x, p1.y, p1.r, ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R);
    const dHeroes = Geometry.edgeDist(ai.x, ai.y, ai.r, p1.x, p1.y, p1.r);

    // 2. Bonus si l'IA peut recharger ses compétences sur l'Autel
    if (ai.onAltar) {
      const usedCount = ai.skillsReady.filter((r, i) => !r && !ai.skillsSpentForever?.[i]).length;
      score += usedCount * 85;
    }

    // 3. Pression vers l'Autel selon le nombre de gemmes de l'IA
    if (ai.gems >= 3) {
      score -= dAiAltar * 2.6;
    } else if (ai.gems === 2) {
      score -= dAiAltar * 0.65;
    } else {
      score -= dAiAltar * 0.3;
    }

    // 4. Opportunité d'attaquer ce tour (impossible en Course pour les actions offensives)
    const canBase = RulesEngine.canUseBaseAttack(simState, 'p2');
    const canOffSkill = aiDef.skills.some((sk, i) => sk.offensive && RulesEngine.canUseSkill(simState, 'p2', i));

    if (canBase) {
      score += 180;
      if (p1.gems <= 0 && p1.shields === 0) score += 5000; // Coup fatal à portée
    }
    if (canOffSkill) {
      score += 140;
      if (p1.gems <= 0 && p1.shields === 0) score += 4500;
    }

    // En Course, pénalité si l'IA renonce à un coup décisif
    if (mode === 'run' && p1.gems <= 0 && p1.shields === 0) {
      score -= 1200;
    }

    // 5. Sécurité par rapport à la portée adverse
    const p1MaxRange = this.getMaxAttackRange(p1);
    const isRanged = ai.classId === 'magicien' || ai.classId === 'occultiste';

    if (p1.gems >= 3 && dP1Altar <= ARENA.D1 + 30) {
      // Le joueur menace de gagner sur l'Autel : il faut l'intercepter / le bloquer
      score -= dHeroes * 1.4;
      if (canOffSkill || canBase) score += 260;
    } else if (isRanged) {
      // Kiting : rester à portée de ses sorts tout en évitant le corps à corps ennemi
      const preferred = Math.max(aiDef.baseAttack.range - 20, p1MaxRange + 25);
      score -= Math.abs(dHeroes - preferred) * 0.45;
      if (dHeroes <= p1Def.baseAttack.range + ARENA.RANGE_EPS && ai.shields === 0) {
        score -= 95;
      }
    } else {
      // Mêlée (Assassin / Ogre) : préférer la pression proche
      if (dHeroes > aiDef.baseAttack.range + 10) {
        score -= dHeroes * 0.45;
      }
    }

    return score;
  },

  chooseMove(state) {
    const ai = state.heroes.p2;
    const p1 = state.heroes.p1;
    const candidates = [];

    const addCandidate = (tx, ty, mode) => {
      const c = Geometry.clampDestination(
        ai.x,
        ai.y,
        tx,
        ty,
        mode === 'run' ? ARENA.D2 : ARENA.D1,
        ai.r,
        p1
      );
      candidates.push({ x: c.x, y: c.y, mode });
    };

    // Positions clés
    const blockPt = this.getAltarBlockPoint(ai, p1);
    const interceptPt = this.getMeleeInterceptPoint(ai, p1);

    for (const mode of ['walk', 'run']) {
      addCandidate(ai.x, ai.y, mode); // Rester sur place
      addCandidate(ARENA.ALTAR_X, ARENA.ALTAR_Y, mode);
      addCandidate(blockPt.x, blockPt.y, mode);
      addCandidate(interceptPt.x, interceptPt.y, mode);

      // Échantillonnage radial (16 directions) à distance max
      const dist = mode === 'run' ? ARENA.D2 : ARENA.D1;
      for (let k = 0; k < 16; k++) {
        const ang = (k / 16) * Math.PI * 2;
        addCandidate(ai.x + Math.cos(ang) * dist, ai.y + Math.sin(ang) * dist, mode);
      }
    }

    let best = { x: ai.x, y: ai.y, mode: 'walk' };
    let bestScore = -Infinity;

    for (const cand of candidates) {
      const sim = cloneState(state);
      RulesEngine.applyMove(sim, 'p2', cand.x, cand.y, cand.mode);
      const sc = this.evaluateMoveState(sim, cand.mode);
      if (sc > bestScore) {
        bestScore = sc;
        best = cand;
      }
    }

    return best;
  },

  chooseAction(state) {
    const ai = state.heroes.p2;
    const p1 = state.heroes.p1;
    const def = RulesEngine.getHeroDef(ai);

    // 1. Coup fatal immédiat si P1 n'a plus de gemme ni de bouclier
    if (p1.gems <= 0 && p1.shields === 0) {
      for (let i = 0; i < def.skills.length; i++) {
        if (def.skills[i].offensive && RulesEngine.canUseSkill(state, 'p2', i)) {
          return { type: 'skill', index: i };
        }
      }
      if (RulesEngine.canUseBaseAttack(state, 'p2')) {
        return { type: 'base' };
      }
    }

    // 2. Transfert gagnant (Occultiste) : échange sa place si l'adversaire est sur l'Autel et l'IA a >= 3 gemmes
    const swapIdx = def.skills.findIndex(s => s.id === 'transfert');
    if (swapIdx !== -1 && RulesEngine.canUseSkill(state, 'p2', swapIdx)) {
      const sim = cloneState(state);
      RulesEngine.applySkill(sim, 'p2', swapIdx);
      if (sim.phase === 'ended' && sim.winner === 'p2') {
        return { type: 'skill', index: swapIdx };
      }
      if (p1.gems >= 3 && Geometry.edgeDist(p1.x, p1.y, p1.r, ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R) < 90) {
        return { type: 'skill', index: swapIdx };
      }
    }

    // 3. Attaque de base d'abord si l'adversaire a un bouclier (pour ne pas gaspiller un gros sort comme Fureur ou Double Dagues)
    if (p1.shields > 0 && RulesEngine.canUseBaseAttack(state, 'p2')) {
      return { type: 'base' };
    }

    // 4. Compétences offensives à fort impact
    const priorityOrder = ['drain_de_vie', 'double_dagues', 'rayon_noir', 'fureur'];
    for (const sid of priorityOrder) {
      const idx = def.skills.findIndex(s => s.id === sid);
      if (idx !== -1 && RulesEngine.canUseSkill(state, 'p2', idx)) {
        if (sid === 'drain_de_vie' && p1.drained) continue;
        return { type: 'skill', index: idx };
      }
    }

    // 5. Attaque de base standard
    if (RulesEngine.canUseBaseAttack(state, 'p2')) {
      return { type: 'base' };
    }

    // 6. Contrôle (Cage obscure / Coup de tête)
    const ctrlIdx = def.skills.findIndex(s => s.id === 'cage_obscure' || s.id === 'coup_de_tete');
    if (ctrlIdx !== -1 && RulesEngine.canUseSkill(state, 'p2', ctrlIdx) && !p1.trapped) {
      return { type: 'skill', index: ctrlIdx };
    }

    // 7. Défense / soin de malédiction (Concentration / Renforcement)
    const concIdx = def.skills.findIndex(s => s.id === 'concentration' || s.id === 'renforcement');
    if (concIdx !== -1 && RulesEngine.canUseSkill(state, 'p2', concIdx)) {
      if (ai.drained || ai.shields < ai.gems) {
        return { type: 'skill', index: concIdx };
      }
    }

    // 8. Pas du vide (Assassin) : bond direct vers l'Autel si 3 gemmes, sinon interception
    const dashIdx = def.skills.findIndex(s => s.id === 'pas_du_vide');
    if (dashIdx !== -1 && RulesEngine.canUseSkill(state, 'p2', dashIdx)) {
      const target = ai.gems >= 3
        ? { x: ARENA.ALTAR_X, y: ARENA.ALTAR_Y }
        : this.getMeleeInterceptPoint(ai, p1);
      return { type: 'skill', index: dashIdx, target };
    }

    return { type: 'pass' };
  },
};