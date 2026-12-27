// Moteur de règles pur : état initial, vérifications, résolution des actions et victoire
import { ARENA } from './constants.js';
import { HERO_DEFS } from '../data/heroes.js';
import { Geometry } from './geometry.js';

export const RulesEngine = {
  createInitialState(p1ClassId, startingPlayer = 'p1', forcedP2ClassId = null) {
    const pool = ['magicien', 'assassin', 'ogre', 'occultiste'];
    const p2ClassId =
      forcedP2ClassId && pool.includes(forcedP2ClassId)
        ? forcedP2ClassId
        : pool[Math.floor(Math.random() * pool.length)];
    const firstPlayer = startingPlayer === 'p2' ? 'p2' : 'p1';
    const p1Def = HERO_DEFS[p1ClassId] || HERO_DEFS.magicien;
    const p2Def = HERO_DEFS[p2ClassId] || HERO_DEFS.assassin;

    return {
      turn: 1,
      activePlayer: firstPlayer,
      phase: 'move', // 'move' | 'action' | 'ended'
      moveMode: 'walk', // 'walk' | 'run'
      ranThisTurn: false,
      trappedThisTurn: false,
      baseAttackUsedThisTurn: false,
      skillUsedThisTurn: false,
      winner: null,
      winCause: null,
      history: [], // Journal structuré : { turn, who, category, text }
      lastLog:
        firstPlayer === 'p1'
          ? 'Pile ou face gagné ! Glissez depuis votre jeton pour vous déplacer.'
          : 'IA (P2) remporte le pile ou face et commence…',
      heroes: {
        p1: {
          id: 'p1',
          classId: p1Def.id,
          x: ARENA.EQUIL_P1_X,
          y: ARENA.EQUIL_HERO_Y,
          r: ARENA.HERO_R,
          gems: 2,
          shields: Math.min(2, p1Def.initialShields || 0),
          skillsReady: [true, true, true],
          skillsSpentForever: [false, false, false],
          trapped: false,
          onAltar: false,
          drained: false,
          drainStage: 0, // 0 = en attente, 1 = gemme affaiblie (se brise au prochain tour)
        },
        p2: {
          id: 'p2',
          classId: p2Def.id,
          x: ARENA.EQUIL_P2_X,
          y: ARENA.EQUIL_HERO_Y,
          r: ARENA.HERO_R,
          gems: 2,
          shields: Math.min(2, p2Def.initialShields || 0),
          skillsReady: [true, true, true],
          skillsSpentForever: [false, false, false],
          trapped: false,
          onAltar: false,
          drained: false,
          drainStage: 0,
        },
      },
    };
  },

  addLog(state, who, category, text) {
    if (!Array.isArray(state.history)) state.history = [];
    state.history.unshift({
      turn: state.turn,
      who, // 'p1' | 'p2'
      category, // 'Mouvement' | 'Attaque' | 'Compétence'
      text,
    });
    if (state.history.length > 40) state.history.pop();
  },

  getOpponentId(playerId) {
    return playerId === 'p1' ? 'p2' : 'p1';
  },

  getHeroDef(hero) {
    return HERO_DEFS[hero.classId];
  },

  getRemainingSkillsCount(hero) {
    return hero.skillsReady.filter(Boolean).length;
  },

  getEdgeDistanceBetweenHeroes(state) {
    const a = state.heroes.p1;
    const b = state.heroes.p2;
    return Geometry.edgeDist(a.x, a.y, a.r, b.x, b.y, b.r);
  },

  canUseBaseAttack(state, playerId) {
    const hero = state.heroes[playerId];
    const opp = state.heroes[this.getOpponentId(playerId)];
    if (state.baseAttackUsedThisTurn || state.ranThisTurn) return false;
    const def = this.getHeroDef(hero);
    const d = Geometry.edgeDist(hero.x, hero.y, hero.r, opp.x, opp.y, opp.r);
    return d <= def.baseAttack.range + ARENA.RANGE_EPS;
  },

  canUseSkill(state, playerId, skillIndex) {
    const hero = state.heroes[playerId];
    const opp = state.heroes[this.getOpponentId(playerId)];
    const skill = this.getHeroDef(hero).skills[skillIndex];
    if (!skill || state.skillUsedThisTurn || !hero.skillsReady[skillIndex]) return false;
    if (skill.oncePerGame && hero.skillsSpentForever?.[skillIndex]) return false;
    if (state.ranThisTurn && skill.offensive) return false;

    if (skill.id === 'concentration' || skill.id === 'renforcement') {
      return hero.gems > hero.shields;
    }
    if (skill.id === 'pas_du_vide') {
      return !state.trappedThisTurn && !hero.trapped;
    }
    if (skill.needsTarget) {
      const d = Geometry.edgeDist(hero.x, hero.y, hero.r, opp.x, opp.y, opp.r);
      return d <= skill.range + ARENA.RANGE_EPS;
    }
    return true;
  },

  checkWinConditions(state) {
    for (const pid of ['p1', 'p2']) {
      const h = state.heroes[pid];
      if (h.gems >= 3 && Geometry.isTouchingAltar(h)) {
        state.winner = pid;
        state.winCause = 'Autel';
        state.phase = 'ended';
        state.lastLog = `${pid === 'p1' ? 'P1' : 'IA (P2)'} gagne sur l'Autel avec ${h.gems} gemmes !`;
        return true;
      }
    }
    return false;
  },

  applyMove(state, playerId, destX, destY, mode) {
    const hero = state.heroes[playerId];
    const opp = state.heroes[this.getOpponentId(playerId)];
    const maxDist = mode === 'run' ? ARENA.D2 : ARENA.D1;
    const clamped = Geometry.clampDestination(hero.x, hero.y, destX, destY, maxDist, hero.r, opp);
    const prevX = hero.x;
    const prevY = hero.y;
    const wasOnAltar = Boolean(hero.onAltar);
    hero.x = clamped.x;
    hero.y = clamped.y;
    if (mode === 'run') state.ranThisTurn = true;

    const nowOnAltar = Geometry.isTouchingAltar(hero);
    let recharged = false;
    if (nowOnAltar && !wasOnAltar) {
      recharged = hero.skillsReady.some(r => !r);
      hero.skillsReady = hero.skillsReady.map((_, i) => !hero.skillsSpentForever?.[i]);
    }
    hero.onAltar = nowOnAltar;
    state.phase = 'action';
    const who = playerId === 'p1' ? 'P1' : 'IA';
    const text = `${mode === 'run' ? 'Course' : 'Marche'}${recharged ? ' • Compétences rechargées !' : ''}`;
    state.lastLog = `${who} : ${text}`;
    this.addLog(state, playerId, 'Mouvement', text);
    const won = this.checkWinConditions(state);
    return { from: { x: prevX, y: prevY }, to: { x: hero.x, y: hero.y }, recharged, won };
  },

  resolveSingleHit(state, attackerId, defenderId) {
    const atk = state.heroes[attackerId];
    const def = state.heroes[defenderId];
    if (def.shields > 0) {
      def.shields -= 1;
      return { type: 'shield_broken', attackerId, defenderId };
    }
    if (def.gems <= 0) {
      def.drained = false;
      def.drainStage = 0;
      state.winner = attackerId;
      state.winCause = 'Élimination';
      state.phase = 'ended';
      return { type: 'elimination', attackerId, defenderId };
    }
    // Une gemme abîmée/drainée reste une gemme classique : elle peut être volée normalement
    def.gems -= 1;
    atk.gems += 1;
    if (def.shields > def.gems) def.shields = def.gems;
    if (def.gems <= 0) {
      def.drained = false;
      def.drainStage = 0;
    }
    this.checkWinConditions(state);
    return { type: 'gem_stolen', attackerId, defenderId };
  },

  applyBaseAttack(state, playerId) {
    const oppId = this.getOpponentId(playerId);
    const def = this.getHeroDef(state.heroes[playerId]);
    state.baseAttackUsedThisTurn = true;
    const result = this.resolveSingleHit(state, playerId, oppId);
    const who = playerId === 'p1' ? 'P1' : 'IA';
    const detail =
      result.type === 'shield_broken'
        ? `${def.baseAttack.name} : bouclier brisé !`
        : result.type === 'gem_stolen'
          ? `${def.baseAttack.name} : 1 gemme volée !`
          : `${def.baseAttack.name} : élimination !`;
    state.lastLog = `${who} : ${detail}`;
    this.addLog(state, playerId, 'Attaque', detail);
    return [result];
  },

  applySkill(state, playerId, skillIndex, extraTargetPos = null) {
    const hero = state.heroes[playerId];
    const oppId = this.getOpponentId(playerId);
    const opp = state.heroes[oppId];
    const skill = this.getHeroDef(hero).skills[skillIndex];
    const who = playerId === 'p1' ? 'P1' : 'IA';

    state.skillUsedThisTurn = true;
    hero.skillsReady[skillIndex] = false;
    if (skill.oncePerGame) hero.skillsSpentForever[skillIndex] = true;
    const events = [];

    if (skill.id === 'drain_de_vie') {
      if (opp.gems > 0) {
        opp.drained = true;
        opp.drainStage = 1;
      }
      const detail = `Drain de vie ! Gemme infectée (affaiblie au tour 1, brisée au tour 2).`;
      state.lastLog = `${who} : ${detail}`;
      this.addLog(state, playerId, 'Compétence', detail);
    } else if (skill.id === 'rayon_noir') {
      const res = this.resolveSingleHit(state, playerId, oppId);
      events.push(res);
      const detail = `Rayon Noir (${res.type === 'shield_broken' ? 'bouclier brisé' : res.type === 'gem_stolen' ? '1 gemme volée' : 'élimination'}) !`;
      state.lastLog = `${who} : ${detail}`;
      this.addLog(state, playerId, 'Compétence', detail);
    } else if (skill.id === 'double_dagues') {
      events.push(this.resolveSingleHit(state, playerId, oppId));
      if (state.phase !== 'ended') events.push(this.resolveSingleHit(state, playerId, oppId));
      state.lastLog = `${who} : Double Dagues !`;
      this.addLog(state, playerId, 'Compétence', 'Double Dagues (2 coups)');
    } else if (skill.id === 'cage_obscure' || skill.id === 'coup_de_tete') {
      opp.trapped = true;
      events.push({ type: 'cage', defenderId: oppId });
      if (skill.id === 'coup_de_tete') events.push(this.resolveSingleHit(state, playerId, oppId));
      const detail = `${skill.name} bloque le déplacement adverse !`;
      state.lastLog = `${who} : ${detail}`;
      this.addLog(state, playerId, 'Compétence', detail);
    } else if (skill.id === 'concentration' || skill.id === 'renforcement') {
      if (hero.shields < hero.gems) hero.shields += 1;
      // Une gemme abîmée/drainée reste une gemme classique : elle peut être renforcée et soignée
      if (hero.drained && hero.drainStage > 0) {
        hero.drained = false;
        hero.drainStage = 0;
      }
      events.push({ type: 'shield_add', playerId });
      const detail = `${skill.name} (+1 bouclier).`;
      state.lastLog = `${who} : ${detail}`;
      this.addLog(state, playerId, 'Compétence', detail);
    } else if (skill.id === 'fureur') {
      if (opp.shields > 0) {
        opp.shields -= 1;
        events.push({ type: 'shield_broken', attackerId: playerId, defenderId: oppId });
        state.lastLog = `${who} : Fureur brise 1 bouclier ennemi !`;
        this.addLog(state, playerId, 'Compétence', 'Fureur brise 1 bouclier');
      } else if (opp.gems > 0) {
        opp.gems -= 1;
        if (opp.shields > opp.gems) opp.shields = opp.gems;
        if (opp.gems <= 0) {
          opp.drained = false;
          opp.drainStage = 0;
        }
        events.push({ type: 'gem_destroyed', attackerId: playerId, defenderId: oppId });
        state.lastLog = `${who} : Fureur détruit 1 gemme ennemie !`;
        this.addLog(state, playerId, 'Compétence', 'Fureur détruit 1 gemme');
      } else {
        opp.drained = false;
        opp.drainStage = 0;
        state.winner = playerId;
        state.winCause = 'Élimination';
        state.phase = 'ended';
        events.push({ type: 'elimination', attackerId: playerId, defenderId: oppId });
      }
    } else if (skill.id === 'transfert') {
      const wasOnAltar = Boolean(hero.onAltar);
      [hero.x, opp.x] = [opp.x, hero.x];
      [hero.y, opp.y] = [opp.y, hero.y];
      const nowOnAltar = Geometry.isTouchingAltar(hero);
      if (nowOnAltar && !wasOnAltar) {
        hero.skillsReady = hero.skillsReady.map((_, i) => !hero.skillsSpentForever?.[i]);
      }
      hero.onAltar = nowOnAltar;
      opp.onAltar = Geometry.isTouchingAltar(opp);
      events.push({ type: 'swap', playerId, defenderId: oppId });
      state.lastLog = `${who} : Transfert échange les positions !`;
      this.addLog(state, playerId, 'Compétence', 'Transfert (échange de positions)');
      this.checkWinConditions(state);
    } else if (skill.id === 'pas_du_vide') {
      const wasOnAltar = Boolean(hero.onAltar);
      const target = extraTargetPos || { x: ARENA.ALTAR_X, y: ARENA.ALTAR_Y };
      const clamped = Geometry.clampDestination(hero.x, hero.y, target.x, target.y, ARENA.D2, hero.r, opp);
      const from = { x: hero.x, y: hero.y };
      hero.x = clamped.x;
      hero.y = clamped.y;
      const nowOnAltar = Geometry.isTouchingAltar(hero);
      if (nowOnAltar && !wasOnAltar) {
        hero.skillsReady = hero.skillsReady.map((_, i) => !hero.skillsSpentForever?.[i]);
      }
      hero.onAltar = nowOnAltar;
      events.push({ type: 'dash', playerId, from, to: { x: hero.x, y: hero.y } });
      state.lastLog = `${who} : Pas du vide !`;
      this.addLog(state, playerId, 'Compétence', 'Pas du vide (bond)');
      this.checkWinConditions(state);
    }

    return events;
  },

  startNextTurn(state) {
    if (state.phase === 'ended') return [];
    const events = [];
    const opp = state.activePlayer;
    const next = this.getOpponentId(state.activePlayer);
    state.activePlayer = next;
    if (next === 'p1') state.turn += 1;
    state.ranThisTurn = false;
    state.trappedThisTurn = false;
    state.baseAttackUsedThisTurn = false;
    state.skillUsedThisTurn = false;
    state.moveMode = 'walk';

    const activeHero = state.heroes[next];
    // Drain de vie de l'Occultiste : tour 1 affaiblit, tour 2 retire 1 gemme sans tuer directement à 0
    if (activeHero.drained) {
      if (activeHero.gems <= 0) {
        activeHero.drained = false;
        activeHero.drainStage = 0;
      } else if (activeHero.drainStage === 1) {
        activeHero.drainStage = 0;
        if (activeHero.shields > 0) {
          activeHero.shields -= 1;
          events.push({ type: 'shield_broken', attackerId: opp, defenderId: next });
          const msg = 'Drain de vie brise 1 bouclier !';
          state.lastLog = msg;
          this.addLog(state, opp, 'Compétence', msg);
        } else {
          activeHero.gems = Math.max(0, activeHero.gems - 1);
          state.heroes[opp].gems += 1;
          if (activeHero.shields > activeHero.gems) activeHero.shields = activeHero.gems;
          if (activeHero.gems <= 0) activeHero.drained = false;
          this.checkWinConditions(state);
          events.push({ type: 'gem_stolen', attackerId: opp, defenderId: next });
          const msg = 'Drain de vie vole 1 gemme !';
          state.lastLog = msg;
          this.addLog(state, opp, 'Compétence', msg);
          if (state.phase === 'ended') return events;
        }
      } else {
        activeHero.drainStage = 1;
        const msg = `Drain de vie infecte et affaiblit la prochaine gemme de ${next === 'p1' ? 'P1' : 'IA'}.`;
        state.lastLog = msg;
        this.addLog(state, opp, 'Compétence', msg);
      }
    }

    if (activeHero.trapped) {
      activeHero.trapped = false;
      state.trappedThisTurn = true;
      state.phase = 'action';
      state.lastLog = `${next === 'p1' ? 'P1' : 'IA'} est bloqué par la Cage obscure !`;
    } else {
      state.phase = 'move';
      state.lastLog = next === 'p1' ? 'Votre tour — glissez depuis votre jeton.' : 'Tour de l’IA (P2)…';
    }
    return events;
  },
};
