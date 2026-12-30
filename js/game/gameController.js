// Contrôleur de partie : relie RulesEngine, ArenaRenderer, AudioManager, TacticalAI et le HUD
import { ARENA } from './constants.js';
import { Geometry } from './geometry.js';
import { RulesEngine } from './rulesEngine.js';
import { TacticalAI } from './ai.js';
import { ArenaRenderer } from './renderer.js';
import { AudioManager } from './audioManager.js';
import { OnlineMatch } from '../network/onlineMatch.js';

export class GameController {
  constructor(root, config, onExit) {
    this.root = root;
    this.config = config;
    this.onExit = onExit;
    this.aiTimer = null;
    this.rafId = null;
    this.turnTimerId = null;
    this.turnTimeLeft = 30;
    this.lastTurnKey = null;
    this.endSequenceStarted = false;
    this.endTimeoutId = null;
    this.maxGemsSeen = { p1: 2, p2: 2 };
    this._onResize = () => this.renderer.resize();
    this._onPointerUp = () => { this.ui.isDragging = false; };
    this.isOnline = Boolean(config.roomId);
    this.myRole = config.myRole || 'p1';

    this.mountHTML();
    this.canvas = root.querySelector('#game-canvas');
    this.renderer = new ArenaRenderer(this.canvas, {
      terrainId: config.terrainId,
      p1SkinId: config.p1SkinId,
      p2SkinId: config.p2SkinId,
    });

    const starter = this.isOnline ? 'p1' : (Math.random() < 0.5 ? 'p1' : 'p2');
    this.state = RulesEngine.createInitialState(config.p1HeroId, starter, config.p2HeroId);
    this.ui = {
      myRole: this.myRole,
      previewMovePos: null,
      previewDashPos: null,
      isSelectingDash: false,
      isDragging: false,
      selectedAction: null,
      showInfo: false,
      showLogModal: false,
    };

    this.bindEvents();
    this.renderer.resize();
    this.renderer.syncVisualInstant(this.state);
    this.updateHUD();
    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame(this.loop.bind(this));

    if (this.isOnline) {
      if (this.myRole === 'p1') {
        OnlineMatch.pushState(this.config.roomId, this.state);
      }
      OnlineMatch.listenRoom(this.config.roomId, (roomData) => {
        if (roomData.state) {
          this.state = roomData.state;
          this.updateHUD();
          if (this.state.phase === 'ended') {
            this.showEndScreen();
          }
        }
      });
    } else if (this.state.activePlayer === 'p2') {
      this.runAITurn();
    }
  }

  destroy() {
    if (this.aiTimer) clearTimeout(this.aiTimer);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.turnTimerId) clearInterval(this.turnTimerId);
    if (this.endTimeoutId) clearTimeout(this.endTimeoutId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    if (this.isOnline) OnlineMatch.stopListening();
  }

  startTurnTimer() {
    if (this.turnTimerId) clearInterval(this.turnTimerId);
    this.turnTimeLeft = 30;
    this.updateTimerDisplay();

    this.turnTimerId = setInterval(() => {
      if (this.state.phase === 'ended') {
        clearInterval(this.turnTimerId);
        return;
      }
      this.turnTimeLeft = Math.max(0, this.turnTimeLeft - 1);
      this.updateTimerDisplay();

      if (this.turnTimeLeft <= 0 && this.isMyTurn()) {
        this.autoPassTurn();
      }
    }, 1000);
  }

  updateTimerDisplay() {
    const el = this.root.querySelector('#turn-timer');
    if (!el) return;
    if (!this.isOnline) {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');
    el.textContent = `${this.turnTimeLeft}s`;
    el.className = this.turnTimeLeft <= 10
      ? 'text-[11px] font-black text-red-400 animate-pulse leading-none mt-0.5'
      : 'text-[11px] font-black text-amber-300 leading-none mt-0.5';
  }

  autoPassTurn() {
    if (!this.isMyTurn() || this.state.phase === 'ended') return;
    this.ui.selectedAction = null;
    this.ui.isSelectingDash = false;
    this.ui.previewDashPos = null;
    this.ui.previewMovePos = null;
    this.ui.showInfo = false;
    RulesEngine.startNextTurn(this.state);
    this.syncOnlineState();
    this.updateHUD();
    if (this.state.phase === 'ended') this.showEndScreen();
  }

  syncOnlineState() {
    if (this.isOnline && this.config.roomId) {
      OnlineMatch.pushState(this.config.roomId, this.state);
    }
  }

  isMyTurn() {
    return this.isOnline ? this.state.activePlayer === this.myRole : this.state.activePlayer === 'p1';
  }

  mountHTML() {
    this.root.innerHTML = `
      <div class="relative w-full h-full overflow-hidden">
        <main id="arena-wrapper" class="absolute inset-0 w-full h-full flex items-center justify-center p-0">
          <canvas id="game-canvas" class="w-full h-full block" style="border-top:none;border-bottom:none;border-left:1px solid rgba(250,204,21,0.35);border-right:1px solid rgba(250,204,21,0.35);box-shadow:none;border-radius:0;"></canvas>
        </main>

        <header class="absolute top-0 left-0 right-0 px-2.5 pt-2 pb-4 z-20 flex flex-col gap-1.5 pointer-events-none bg-gradient-to-b from-slate-950/65 via-slate-950/25 to-transparent">
          <div class="flex items-center justify-between gap-2 pointer-events-auto">
            <div class="flex-1 flex items-center gap-2 bg-slate-950/40 backdrop-blur-sm border border-amber-400/40 rounded-xl px-2.5 py-1.5 min-w-0">
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-1">
                  <div class="text-[11px] font-bold text-amber-100 truncate drop-shadow" id="p1-class-name"></div>
                  <span id="p1-curse-badge" class="hidden shrink-0 px-1.5 py-0.5 rounded bg-purple-950/90 border border-fuchsia-400/70 text-[8px] font-black uppercase text-fuchsia-200 animate-pulse">☠️ Drain</span>
                </div>
                <div class="flex items-center justify-between mt-1">
                  <div class="flex gap-1.5" id="p1-gems"></div>
                  <div class="flex gap-1" id="p1-pips"></div>
                </div>
              </div>
            </div>
            <div class="flex flex-col items-center shrink-0 min-w-[54px] drop-shadow">
              <span class="text-[9px] uppercase text-slate-200/80 font-semibold">Tour</span>
              <span class="text-sm font-black text-white leading-none" id="turn-counter">1</span>
              <span id="turn-timer" class="hidden text-[11px] font-black text-amber-300 leading-none mt-0.5">30s</span>
              <button id="btn-quit-match" class="text-[9px] text-slate-200/80 underline mt-0.5">Quitter</button>
            </div>
            <div class="flex-1 flex items-center gap-2 bg-slate-950/40 backdrop-blur-sm border border-red-500/40 rounded-xl px-2.5 py-1.5 min-w-0 text-right">
              <div class="min-w-0 flex-1">
                <div class="flex flex-row-reverse items-center justify-between gap-1">
                  <div class="text-[11px] font-bold text-red-100 truncate drop-shadow" id="p2-class-name"></div>
                  <span id="p2-curse-badge" class="hidden shrink-0 px-1.5 py-0.5 rounded bg-purple-950/90 border border-fuchsia-400/70 text-[8px] font-black uppercase text-fuchsia-200 animate-pulse">☠️ Drain</span>
                </div>
                <div class="flex flex-row-reverse items-center justify-between mt-1">
                  <div class="flex gap-1.5" id="p2-gems"></div>
                  <div class="flex gap-1" id="p2-pips"></div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <footer class="absolute bottom-0 left-0 right-0 px-2.5 pb-3 pt-10 z-20 flex flex-col justify-end gap-1.5 pointer-events-none bg-gradient-to-t from-[#06080d] via-[#06080d]/80 to-transparent">
          <div class="flex items-center justify-between px-0.5 pointer-events-none">
            <div class="flex items-center gap-1.5 pointer-events-auto">
              <div id="distance-counter" class="text-[10px] font-semibold text-slate-300/85 bg-slate-950/55 border border-slate-700/60 backdrop-blur-sm rounded-lg px-2 py-0.5">
                0 px
              </div>
              <button
                id="btn-skill-info"
                class="hidden w-6 h-6 rounded-full bg-slate-950/60 border border-white/25 text-white/90 text-[11px] font-black italic backdrop-blur-sm items-center justify-center"
                title="Description du sort"
              >
                i
              </button>
            </div>
            <button
              id="btn-open-log"
              class="pointer-events-auto w-7 h-7 rounded-lg bg-slate-950/60 border border-slate-600/60 text-sm backdrop-blur-sm flex items-center justify-center shadow"
              title="Journal des actions"
            >
              ⚔️
            </button>
          </div>

          <div id="skill-info-box" class="hidden pointer-events-auto bg-slate-950/90 border border-cyan-400/40 rounded-xl p-2.5 text-left backdrop-blur-md shadow-xl">
            <div class="flex items-center justify-between gap-2 mb-0.5">
              <span id="skill-info-title" class="text-xs font-black text-cyan-200"></span>
              <span id="skill-info-cat" class="text-[9px] font-bold uppercase text-slate-300 bg-slate-800 px-1.5 py-0.5 rounded"></span>
            </div>
            <p id="skill-info-desc" class="text-[11px] text-slate-200 leading-snug"></p>
          </div>

          <div id="hud-move-controls" class="flex items-center gap-2 pointer-events-auto">
            <button id="btn-mode-walk" class="hud-btn flex-1 py-2.5 rounded-xl border text-xs font-bold bg-amber-400/25 border-amber-400 text-amber-100 backdrop-blur-sm shadow-lg">MARCHE</button>
            <button id="btn-mode-run" class="hud-btn flex-1 py-2.5 rounded-xl border text-xs font-bold bg-slate-950/55 border-slate-500/60 text-slate-100 backdrop-blur-sm shadow-lg">COURSE</button>
            <button id="btn-confirm-move" class="hud-btn flex-1 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs shadow-lg">VALIDER</button>
          </div>
          <div id="hud-action-controls" class="hidden flex-col gap-2 pointer-events-auto">
            <div id="action-skills-grid" class="flex flex-col gap-1.5"></div>
            <div class="flex items-center gap-2">
              <button id="btn-confirm-action" class="hud-btn flex-1 py-2 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs shadow-lg" disabled>UTILISER</button>
              <button id="btn-pass-turn" class="hud-btn py-2 px-4 rounded-xl bg-slate-950/60 border border-slate-500/60 text-slate-100 font-bold text-xs backdrop-blur-sm shadow-lg">PASSER</button>
            </div>
          </div>
          <div id="hud-ai-wait" class="hidden items-center justify-center py-2 text-xs font-bold text-red-200 drop-shadow">L'IA (P2) joue…</div>
        </footer>

        <div id="log-modal" class="absolute inset-0 z-50 hidden items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <div class="w-full max-w-sm max-h-[75vh] bg-[#0f141e] border border-slate-700 rounded-2xl p-4 flex flex-col gap-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-black text-white flex items-center gap-1.5"><span>⚔️</span><span>Journal du duel</span></h3>
              <button id="btn-close-log" class="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200">Fermer</button>
            </div>
            <div id="log-modal-list" class="flex flex-col gap-1.5 overflow-y-auto pr-1"></div>
          </div>
        </div>

        <div id="end-fade" class="absolute inset-0 z-40 pointer-events-none bg-black/80 backdrop-blur-sm opacity-0 transition-opacity duration-1000"></div>

        <div id="end-modal" class="absolute inset-0 z-50 hidden items-center justify-center p-4">
          <div id="end-card" class="relative w-full h-full max-w-md rounded-3xl overflow-hidden border-2 border-amber-400/70 shadow-[0_20px_60px_rgba(0,0,0,0.95)] flex flex-col items-center justify-between p-6 text-center bg-black">
            <img
              id="end-bg-img"
              src=""
              alt=""
              class="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
            <div class="absolute inset-0 bg-gradient-to-b from-black/80 via-black/15 to-black/85 pointer-events-none"></div>

            <div class="relative z-10 mt-14 flex flex-col items-center gap-2.5">
              <h2
                id="end-title"
                class="text-4xl font-black tracking-[0.2em] uppercase drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)]"
                style="font-family: 'Cinzel', Georgia, serif;"
              ></h2>
              <p id="end-coins" class="px-3.5 py-1 rounded-full bg-black/55 border border-amber-300/40 backdrop-blur-sm text-xs font-black tracking-wide text-amber-200 shadow-lg"></p>
              <p id="end-cause" class="px-3 py-0.5 rounded-full bg-black/45 text-[11px] font-semibold text-slate-200/95 drop-shadow"></p>
            </div>

            <button
              id="btn-end-home"
              class="relative z-10 hud-btn w-full max-w-xs mb-3 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-sm uppercase tracking-widest border border-amber-200 shadow-2xl"
            >
              Continuer
            </button>
          </div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    window.addEventListener('resize', this._onResize);
    this.root.querySelector('#btn-quit-match')?.addEventListener('click', () => { this.destroy(); this.onExit(false); });
    this.root.querySelector('#btn-end-home')?.addEventListener('click', () => {
      const won = this.state?.winner === this.myRole;
      this.destroy();
      this.onExit(won);
    });
    this.root.querySelector('#btn-mode-walk')?.addEventListener('click', () => {
      if (!this.isMyTurn() || this.state.phase !== 'move') return;
      this.state.moveMode = 'walk';
      this.ui.previewMovePos = null;
      this.updateHUD();
    });
    this.root.querySelector('#btn-mode-run')?.addEventListener('click', () => {
      if (!this.isMyTurn() || this.state.phase !== 'move') return;
      this.state.moveMode = 'run';
      this.ui.previewMovePos = null;
      this.updateHUD();
    });

    this.root.querySelector('#btn-confirm-move')?.addEventListener('click', () => {
      if (!this.isMyTurn() || this.state.phase !== 'move') return;
      const me = this.state.heroes[this.myRole];
      const dest = this.ui.previewMovePos || { x: me.x, y: me.y };
      const res = RulesEngine.applyMove(this.state, this.myRole, dest.x, dest.y, this.state.moveMode);
      if (Geometry.distCenters(res.from.x, res.from.y, res.to.x, res.to.y) > 4) {
        AudioManager.play(this.state.moveMode === 'run' ? 'course' : 'marche');
      }
      this.ui.previewMovePos = null;
      this.syncOnlineState();
      this.updateHUD();
      if (res.won) this.showEndScreen();
    });

    this.root.querySelector('#btn-confirm-action')?.addEventListener('click', () => this.confirmPlayerAction());
    this.root.querySelector('#btn-pass-turn')?.addEventListener('click', () => {
      if (this.state.phase === 'ended') { this.showEndScreen(); return; }
      if (!this.isMyTurn() || this.state.phase !== 'action') return;
      this.ui.selectedAction = null;
      this.ui.isSelectingDash = false;
      this.ui.previewDashPos = null;
      this.ui.showInfo = false;
      RulesEngine.startNextTurn(this.state);
      this.syncOnlineState();
      this.updateHUD();
      if (this.state.phase === 'ended') { this.showEndScreen(); return; }
      if (!this.isOnline && this.state.activePlayer === 'p2') this.runAITurn();
    });

    this.root.querySelector('#btn-skill-info')?.addEventListener('click', () => {
      this.ui.showInfo = !this.ui.showInfo;
      this.updateHUD();
    });

    const logModal = this.root.querySelector('#log-modal');
    this.root.querySelector('#btn-open-log')?.addEventListener('click', () => {
      this.ui.showLogModal = true;
      this.renderLogModal();
      logModal.classList.remove('hidden');
      logModal.classList.add('flex');
    });
    this.root.querySelector('#btn-close-log')?.addEventListener('click', () => {
      this.ui.showLogModal = false;
      logModal.classList.add('hidden');
      logModal.classList.remove('flex');
    });

    const updatePreview = (e) => {
      if (!this.isMyTurn()) return;
      const pt = this.renderer.clientToArena(e.clientX, e.clientY);
      const me = this.state.heroes[this.myRole];
      const opp = this.state.heroes[this.myRole === 'p1' ? 'p2' : 'p1'];
      if (this.state.phase === 'move') {
        this.ui.previewMovePos = Geometry.clampDestination(
          me.x, me.y, pt.x, pt.y,
          this.state.moveMode === 'run' ? ARENA.D2 : ARENA.D1,
          me.r, opp
        );
      } else if (this.state.phase === 'action' && this.ui.isSelectingDash) {
        this.ui.previewDashPos = Geometry.clampDestination(
          me.x, me.y, pt.x, pt.y,
          ARENA.D2,
          me.r, opp
        );
      }
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.isMyTurn()) return;
      if (this.state.phase !== 'move' && !this.ui.isSelectingDash) return;
      this.ui.isDragging = true;
      this.canvas.setPointerCapture?.(e.pointerId);
      updatePreview(e);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.ui.isDragging) return;
      updatePreview(e);
    });
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  renderLogModal() {
    const list = this.root.querySelector('#log-modal-list');
    if (!list) return;
    const history = this.state.history || [];
    if (!history.length) {
      list.innerHTML = `<div class="text-xs text-slate-400 text-center py-6">Aucune action enregistrée pour l'instant.</div>`;
      return;
    }
    const catStyle = (cat) => {
      if (cat === 'Attaque') return 'bg-amber-500/20 text-amber-200 border-amber-400/40';
      if (cat === 'Compétence') return 'bg-purple-500/20 text-purple-200 border-purple-400/40';
      return 'bg-sky-500/20 text-sky-200 border-sky-400/40';
    };
    const labelWho = (who) => {
      const isMe = who === this.myRole;
      if (this.isOnline) {
        return isMe ? `Vous (${who.toUpperCase()})` : `Adversaire (${who.toUpperCase()})`;
      }
      return who === 'p1' ? 'Vous (P1)' : 'Ennemi (IA)';
    };
    list.innerHTML = history.map(item => `
      <div class="rounded-xl border ${item.who === this.myRole ? 'border-amber-400/30 bg-amber-400/5' : 'border-red-400/30 bg-red-400/5'} px-2.5 py-1.5 flex flex-col gap-0.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] font-black ${item.who === this.myRole ? 'text-amber-300' : 'text-red-300'}">
            T${item.turn} • ${labelWho(item.who)}
          </span>
          <span class="text-[9px] font-bold px-1.5 py-0.5 rounded border ${catStyle(item.category)}">${item.category}</span>
        </div>
        <div class="text-[11px] text-slate-200">${item.text}</div>
      </div>
    `).join('');
  }

  confirmPlayerAction() {
    if (!this.isMyTurn() || this.state.phase !== 'action' || this.ui.selectedAction === null) return;
    const me = this.state.heroes[this.myRole];
    const def = RulesEngine.getHeroDef(me);
    const chosenSkillId = this.ui.selectedAction === 'base'
      ? 'base'
      : (def.skills[this.ui.selectedAction]?.id || null);

    AudioManager.playSkill(chosenSkillId, me.classId);

    const events =
      this.ui.selectedAction === 'base'
        ? RulesEngine.applyBaseAttack(this.state, this.myRole)
        : RulesEngine.applySkill(this.state, this.myRole, this.ui.selectedAction, this.ui.previewDashPos);
    this.triggerFX(events, chosenSkillId, this.myRole);
    this.ui.selectedAction = null;
    this.ui.isSelectingDash = false;
    this.ui.previewDashPos = null;
    this.ui.showInfo = false;
    this.syncOnlineState();
    this.updateHUD();
    if (this.state.phase === 'ended') this.showEndScreen();
  }

  triggerFX(events, forcedSkillId = null, forcedAttackerId = null) {
    let attackFxPlayed = false;
    const attIdFallback = forcedAttackerId || this.state.activePlayer;
    const defIdFallback = attIdFallback === 'p1' ? 'p2' : 'p1';

    for (const ev of events) {
      const def = ev.defenderId ? this.state.heroes[ev.defenderId] : this.state.heroes[defIdFallback];
      const attId = ev.attackerId || attIdFallback;
      const att = this.state.heroes[attId];
      const skillId = ev.skillId || forcedSkillId;

      if (att && def && !attackFxPlayed && (
        skillId === 'rayon_noir' ||
        skillId === 'drain_de_vie' ||
        skillId === 'double_dagues' ||
        skillId === 'fureur' ||
        skillId === 'coup_de_tete' ||
        ev.type === 'gem_stolen' ||
        ev.type === 'gem_destroyed' ||
        ev.type === 'shield_broken' ||
        ev.type === 'elimination'
      )) {
        attackFxPlayed = true;
        const heroColor = skillId === 'rayon_noir' ? '#a855f7' : (RulesEngine.getHeroDef(att).color || '#facc15');
        const isMelee = att.classId === 'assassin' || att.classId === 'ogre';

        let style = isMelee ? 'slash' : 'projectile';
        if (skillId === 'rayon_noir') style = 'beam';
        else if (skillId === 'double_dagues') style = 'double_slash';
        else if (skillId === 'drain_de_vie') style = 'drain_skulls';
        else if (skillId === 'fureur') style = 'shatter_gem';
        else if (skillId === 'coup_de_tete') style = 'stun_stars';

        if (typeof this.renderer.spawnAttackFX === 'function') {
          this.renderer.spawnAttackFX(att.x, att.y, def.x, def.y, style, heroColor);
        }
      }

      if (ev.type === 'gem_stolen' || ev.type === 'gem_destroyed') {
        if (def) {
          this.renderer.spawnLifeLossWave(def.x, def.y, '#ef4444');
          this.renderer.spawnBurst(def.x, def.y, '#ef4444', 18, 220);
        }
      }
    }

    if (!attackFxPlayed && forcedSkillId && ['rayon_noir', 'drain_de_vie', 'double_dagues', 'fureur', 'coup_de_tete'].includes(forcedSkillId)) {
      const att = this.state.heroes[attIdFallback];
      const def = this.state.heroes[defIdFallback];
      if (att && def) {
        const styleMap = {
          rayon_noir: 'beam',
          double_dagues: 'double_slash',
          drain_de_vie: 'drain_skulls',
          fureur: 'shatter_gem',
          coup_de_tete: 'stun_stars',
        };
        const color = forcedSkillId === 'rayon_noir' ? '#a855f7' : (RulesEngine.getHeroDef(att).color || '#facc15');
        if (typeof this.renderer.spawnAttackFX === 'function') {
          this.renderer.spawnAttackFX(att.x, att.y, def.x, def.y, styleMap[forcedSkillId], color);
        }
      }
    }
  }

  runAITurn() {
    if (this.state.phase === 'ended') return;
    this.aiTimer = setTimeout(() => {
      if (this.state.phase === 'move') {
        const mv = TacticalAI.chooseMove(this.state);
        const res = RulesEngine.applyMove(this.state, 'p2', mv.x, mv.y, mv.mode);
        AudioManager.play(mv.mode === 'run' ? 'course' : 'marche');
        this.updateHUD();
        if (res.won) { this.showEndScreen(); return; }
      }
      const doNextAction = () => {
        if (this.state.phase === 'ended') return;
        const act = TacticalAI.chooseAction(this.state);
        if (act.type === 'pass') {
          RulesEngine.startNextTurn(this.state);
          this.updateHUD();
          if (this.state.phase === 'ended') this.showEndScreen();
          return;
        }
        if (act.type === 'base') {
          AudioManager.playSkill('base', this.state.heroes.p2.classId);
          this.triggerFX(RulesEngine.applyBaseAttack(this.state, 'p2'), 'base', 'p2');
        } else if (act.type === 'skill') {
          const def = RulesEngine.getHeroDef(this.state.heroes.p2);
          const skId = def.skills[act.index]?.id || null;
          AudioManager.playSkill(skId, this.state.heroes.p2.classId);
          this.triggerFX(RulesEngine.applySkill(this.state, 'p2', act.index, act.target || null), skId, 'p2');
        }
        this.updateHUD();
        if (this.state.phase === 'ended') { this.showEndScreen(); return; }
        this.aiTimer = setTimeout(doNextAction, 450);
      };
      this.aiTimer = setTimeout(doNextAction, 450);
    }, 450);
  }

  showEndScreen() {
    if (this.endSequenceStarted) return;
    this.endSequenceStarted = true;

    const iWon = this.state.winner === this.myRole;
    const loserId = this.state.winner === 'p1' ? 'p2' : 'p1';
    const loser = this.state.heroes[loserId];
    const causeRaw = String(this.state.winCause || '').toLowerCase();
    const isAltarWin = causeRaw.includes('autel') || causeRaw.includes('altar');

    if (isAltarWin) {
      // Victoire par l'Autel : l'Autel brille et clignote, le jeton ennemi n'est pas détruit
      if (typeof this.renderer.spawnAltarVictoryGlow === 'function') {
        this.renderer.spawnAltarVictoryGlow(3.4);
      } else {
        this.renderer.spawnLifeLossWave(ARENA.ALTAR_X, ARENA.ALTAR_Y, '#facc15');
        this.renderer.spawnBurst(ARENA.ALTAR_X, ARENA.ALTAR_Y, '#fef08a', 24, 240);
      }
    } else if (loser) {
      // Victoire par KO / élimination : brise le jeton du perdant et joue elim.mp3
      const color = loserId === 'p1' ? '#facc15' : '#ef4444';
      if (typeof this.renderer.spawnTokenShatter === 'function') {
        this.renderer.spawnTokenShatter(loser.x, loser.y, color, loserId);
      } else {
        this.renderer.spawnLifeLossWave(loser.x, loser.y, color);
        this.renderer.spawnBurst(loser.x, loser.y, color, 28, 320);
      }
    }
    AudioManager.play('elim');

    // 2. Après 2s : fondu au noir. Après 3s : affichage de l'écran Victoire/Défaite
    const fadeEl = this.root.querySelector('#end-fade');
    setTimeout(() => {
      if (fadeEl) fadeEl.style.opacity = '1';
    }, 2000);

    this.endTimeoutId = setTimeout(() => {
      const modal = this.root.querySelector('#end-modal');
      const card = this.root.querySelector('#end-card');
      const bgImg = this.root.querySelector('#end-bg-img');
      const titleEl = this.root.querySelector('#end-title');
      const coinsEl = this.root.querySelector('#end-coins');
      const causeEl = this.root.querySelector('#end-cause');

      const baseName = iWon ? 'win_bg' : 'defeat_bg';
      if (bgImg) {
        bgImg.onerror = () => {
          if (bgImg.src.endsWith('.jpeg')) {
            bgImg.src = `assets/images/ui/${baseName}.jpg`;
          } else if (bgImg.src.endsWith('.jpg')) {
            bgImg.src = `assets/images/ui/${baseName}.png`;
          } else {
            bgImg.onerror = null;
          }
        };
        bgImg.src = `assets/images/ui/${baseName}.jpeg`;
      }

      if (card) {
        card.className = `relative w-full h-full max-w-md rounded-3xl overflow-hidden border-2 shadow-[0_20px_60px_rgba(0,0,0,0.95)] flex flex-col items-center justify-between p-6 text-center bg-black ${
          iWon ? 'border-amber-400/80 shadow-amber-500/20' : 'border-red-500/80 shadow-red-900/40'
        }`;
      }

      titleEl.textContent = iWon ? 'VICTOIRE' : 'DÉFAITE';
      titleEl.className = `text-4xl font-black tracking-[0.2em] uppercase drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)] ${
        iWon ? 'text-amber-300' : 'text-red-400'
      }`;

      if (this.isOnline) {
        coinsEl.classList.add('hidden');
      } else {
        coinsEl.classList.remove('hidden');
        coinsEl.textContent = iWon ? '+50 🪙 gagnées' : '+15 🪙 gagnées';
      }

      let endMessage = '';
      if (iWon) {
        endMessage = isAltarWin
          ? 'Vous avez réussi à apporter 3 gemmes à l’Autel avant votre adversaire. Félicitations !'
          : 'Vous avez pris toutes les gemmes de votre adversaire, félicitations, vous êtes le vainqueur.';
      } else {
        endMessage = isAltarWin
          ? 'L’adversaire a apporté les 3 gemmes sur l’Autel avant vous.'
          : 'L’adversaire vous a pris toutes vos gemmes.';
      }
      causeEl.textContent = endMessage;

      modal.classList.remove('hidden');
      modal.classList.add('flex');
      AudioManager.play(iWon ? 'win' : 'defeat');
    }, 3000);
  }

  updateHUD() {
    const s = this.state;
    const p1 = s.heroes.p1;
    const p2 = s.heroes.p2;

    // Sécurité : si un héros tombe à 0 gemme (ex: Drain de vie), on termine la partie immédiatement
    if (p1.gems <= 0 || p2.gems <= 0) {
      if (s.phase !== 'ended') {
        s.phase = 'ended';
        s.winner = p1.gems <= 0 ? 'p2' : 'p1';
        s.winCause = 'Élimination';
        this.syncOnlineState();
      }
      this.showEndScreen();
      return;
    }

    this.root.querySelector('#p1-class-name').textContent = RulesEngine.getHeroDef(p1).name;
    this.root.querySelector('#p2-class-name').textContent = RulesEngine.getHeroDef(p2).name;
    this.root.querySelector('#turn-counter').textContent = s.turn;

    if (this.isOnline && s.phase !== 'ended') {
      const turnKey = `${s.turn}-${s.activePlayer}`;
      if (this.lastTurnKey !== turnKey) {
        this.lastTurnKey = turnKey;
        this.startTurnTimer();
      }
    }

    const distPx = Math.max(0, Math.round(RulesEngine.getEdgeDistanceBetweenHeroes(s)));
    const distEl = this.root.querySelector('#distance-counter');
    if (distEl) distEl.textContent = `${distPx} px`;

    const renderPips = (el, h, readyCls) => {
      if (!el) return;
      el.innerHTML = h.skillsReady.map(r => `<div class="skill-pip ${r ? readyCls : 'skill-pip-used'}"></div>`).join('');
    };
    renderPips(this.root.querySelector('#p1-pips'), p1, 'skill-pip-ready-p1');
    renderPips(this.root.querySelector('#p2-pips'), p2, 'skill-pip-ready-p2');

    // Affiche le marqueur de malédiction au-dessus des ronds de compétences si le héros est sous Drain de vie
    const p1Curse = this.root.querySelector('#p1-curse-badge');
    const p2Curse = this.root.querySelector('#p2-curse-badge');
    if (p1Curse) p1Curse.classList.toggle('hidden', !(p1.drained || p1.drainStage > 0));
    if (p2Curse) p2Curse.classList.toggle('hidden', !(p2.drained || p2.drainStage > 0));

    const infoBtn = this.root.querySelector('#btn-skill-info');
    const infoBox = this.root.querySelector('#skill-info-box');
    const hasSelection = s.phase === 'action' && this.isMyTurn() && this.ui.selectedAction !== null;
    if (infoBtn && infoBox) {
      if (hasSelection) {
        infoBtn.classList.remove('hidden');
        infoBtn.classList.add('flex');
        const def = RulesEngine.getHeroDef(s.heroes[this.myRole]);
        const item = this.ui.selectedAction === 'base' ? def.baseAttack : def.skills[this.ui.selectedAction];
        if (this.ui.showInfo && item) {
          infoBox.classList.remove('hidden');
          this.root.querySelector('#skill-info-title').textContent = item.name;
          this.root.querySelector('#skill-info-cat').textContent = item.category || 'Action';
          this.root.querySelector('#skill-info-desc').textContent = item.desc || '';
        } else {
          infoBox.classList.add('hidden');
        }
      } else {
        infoBtn.classList.add('hidden');
        infoBtn.classList.remove('flex');
        infoBox.classList.add('hidden');
      }
    }

    const btnWalk = this.root.querySelector('#btn-mode-walk');
    const btnRun = this.root.querySelector('#btn-mode-run');
    if (btnWalk && btnRun) {
      btnWalk.className = s.moveMode === 'walk'
        ? 'hud-btn flex-1 py-2.5 rounded-xl border text-xs font-bold bg-amber-400/20 border-amber-400 text-amber-200'
        : 'hud-btn flex-1 py-2.5 rounded-xl border text-xs font-bold bg-slate-900 border-slate-700 text-slate-300';
      btnRun.className = s.moveMode === 'run'
        ? 'hud-btn flex-1 py-2.5 rounded-xl border text-xs font-bold bg-sky-400/20 border-sky-400 text-sky-200'
        : 'hud-btn flex-1 py-2.5 rounded-xl border text-xs font-bold bg-slate-900 border-slate-700 text-slate-300';
    }

    const renderGems = (el, h, cls) => {
      if (!el) return;
      const isCursed = Boolean(h.drained || h.drainStage > 0);
      el.innerHTML = Array.from({ length: h.gems }, (_, i) => {
        const isLastGem = i === h.gems - 1;
        // La gemme brisée n'apparaît QUE lorsque le Drain de vie fragilise une gemme (malédiction)
        if (isCursed && isLastGem) {
          return `<div class="gem-sprite gem-broken gem-drained" style="animation-delay:${i * 0.12}s"></div>`;
        }
        const shieldCls = i < h.shields ? 'gem-shielded' : '';
        return `<div class="gem-sprite ${cls} ${shieldCls}" style="animation-delay:${i * 0.18}s"></div>`;
      }).join('');
    };
    renderGems(this.root.querySelector('#p1-gems'), p1, 'gem-p1');
    renderGems(this.root.querySelector('#p2-gems'), p2, 'gem-p2');

    const moveHud = this.root.querySelector('#hud-move-controls');
    const actionHud = this.root.querySelector('#hud-action-controls');
    const aiWait = this.root.querySelector('#hud-ai-wait');

    if (!this.isMyTurn() && s.phase !== 'ended') {
      moveHud.classList.add('hidden');
      actionHud.classList.add('hidden');
      aiWait.classList.remove('hidden');
      aiWait.classList.add('flex');
      aiWait.textContent = this.isOnline ? "Tour de l'adversaire…" : "L'IA (P2) joue…";
      return;
    }
    aiWait.classList.add('hidden'); aiWait.classList.remove('flex');

    if (s.phase === 'move') {
      moveHud.classList.remove('hidden'); actionHud.classList.add('hidden'); actionHud.classList.remove('flex');
    } else if (s.phase === 'action') {
      moveHud.classList.add('hidden'); actionHud.classList.remove('hidden'); actionHud.classList.add('flex');
      const me = s.heroes[this.myRole];
      const def = RulesEngine.getHeroDef(me);
      const grid = this.root.querySelector('#action-skills-grid');
      const baseSelected = this.ui.selectedAction === 'base';

      grid.innerHTML = `
        <div class="grid grid-cols-4 gap-1.5">
          <button
            data-act="base"
            ${RulesEngine.canUseBaseAttack(s, this.myRole) ? '' : 'disabled'}
            class="hud-btn py-2 px-1 rounded-xl border text-[10px] font-black uppercase flex items-center justify-center gap-1 truncate ${
              baseSelected
                ? 'border-amber-300 bg-amber-400/30 text-amber-100 ring-2 ring-amber-400/70'
                : 'border-amber-500/60 bg-amber-500/15 text-amber-200'
            }"
          >
            <span>⚔️</span>
            <span class="truncate">Attaque</span>
          </button>
          ${def.skills.map((sk, idx) => {
            const isSel = this.ui.selectedAction === idx;
            return `
              <button
                data-act="${idx}"
                ${RulesEngine.canUseSkill(s, this.myRole, idx) ? '' : 'disabled'}
                class="hud-btn py-2 px-1 rounded-xl border text-[10px] font-bold truncate ${
                  isSel
                    ? 'border-cyan-300 bg-cyan-400/25 text-cyan-100 ring-2 ring-cyan-400/70'
                    : 'border-slate-700 bg-slate-900 text-slate-200'
                }"
              >
                ${sk.name}
              </button>
            `;
          }).join('')}
        </div>
      `;

      grid.querySelectorAll('button[data-act]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.ui.selectedAction = btn.dataset.act === 'base' ? 'base' : Number(btn.dataset.act);
          this.ui.showInfo = false;
          const skill = this.ui.selectedAction !== 'base' ? def.skills[this.ui.selectedAction] : null;
          this.ui.isSelectingDash = Boolean(skill && skill.id === 'pas_du_vide');
          if (!this.ui.isSelectingDash) this.ui.previewDashPos = null;
          this.updateHUD();
        });
      });

      const confirmBtn = this.root.querySelector('#btn-confirm-action');
      if (confirmBtn) confirmBtn.disabled = this.ui.selectedAction === null;
    }
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (this.state && !this.endSequenceStarted) {
      const p1 = this.state.heroes?.p1;
      const p2 = this.state.heroes?.p2;
      if (this.state.phase === 'ended' || (p1 && p1.gems <= 0) || (p2 && p2.gems <= 0)) {
        if (this.state.phase !== 'ended') {
          this.state.phase = 'ended';
          this.state.winner = p1.gems <= 0 ? 'p2' : 'p1';
          this.state.winCause = 'Élimination';
          this.syncOnlineState();
        }
        this.showEndScreen();
      }
    }
    this.renderer.render(this.state, this.ui, dt);
    this.rafId = requestAnimationFrame(this.loop.bind(this));
  }
}