// Contrôleur de partie : relie RulesEngine, ArenaRenderer, SoundFX, TacticalAI et le HUD
import { ARENA } from './constants.js';
import { Geometry } from './geometry.js';
import { RulesEngine } from './rulesEngine.js';
import { TacticalAI } from './ai.js';
import { ArenaRenderer } from './renderer.js';
import { SoundFX } from './sound.js';

export class GameController {
  constructor(root, config, onExit) {
    this.root = root;
    this.config = config;
    this.onExit = onExit;
    this.sound = new SoundFX();
    this.aiTimer = null;
    this.rafId = null;

    this.mountHTML();
    this.canvas = root.querySelector('#game-canvas');
    this.renderer = new ArenaRenderer(this.canvas, {
      terrainId: config.terrainId,
      p1SkinId: config.p1SkinId,
      p2SkinId: config.p2SkinId,
    });

    const starter = Math.random() < 0.5 ? 'p1' : 'p2';
    this.state = RulesEngine.createInitialState(config.p1HeroId, starter, config.p2HeroId);
    this.ui = { previewMovePos: null, previewDashPos: null, isDragging: false, selectedAction: null };

    this.bindEvents();
    this.renderer.resize();
    this.renderer.syncVisualInstant(this.state);
    this.updateHUD();
    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame(this.loop.bind(this));
    if (this.state.activePlayer === 'p2') this.runAITurn();
  }

  destroy() {
    if (this.aiTimer) clearTimeout(this.aiTimer);
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  mountHTML() {
    this.root.innerHTML = `
      <div class="relative w-full h-full overflow-hidden">
        <!-- Arène plein écran en arrière-plan -->
        <main id="arena-wrapper" class="absolute inset-0 w-full h-full flex items-center justify-center p-0">
          <canvas id="game-canvas" class="w-full h-full block" style="border-top:none;border-bottom:none;border-left:1px solid rgba(250,204,21,0.35);border-right:1px solid rgba(250,204,21,0.35);box-shadow:none;border-radius:0;"></canvas>
        </main>

        <!-- HUD du haut flottant, quasi transparent -->
        <header class="absolute top-0 left-0 right-0 px-2.5 pt-2 pb-4 z-20 flex flex-col gap-1.5 pointer-events-none bg-gradient-to-b from-slate-950/65 via-slate-950/25 to-transparent">
          <div class="flex items-center justify-between gap-2 pointer-events-auto">
            <div class="flex-1 flex items-center gap-2 bg-slate-950/40 backdrop-blur-sm border border-amber-400/40 rounded-xl px-2.5 py-1.5 min-w-0">
              <div class="min-w-0 flex-1">
                <div class="text-[11px] font-bold text-amber-100 truncate drop-shadow" id="p1-class-name"></div>
                <div class="flex items-center justify-between mt-1"><div class="flex gap-1.5" id="p1-gems"></div><div class="flex gap-1" id="p1-pips"></div></div>
              </div>
            </div>
            <div class="flex flex-col items-center shrink-0 min-w-[54px] drop-shadow">
              <span class="text-[9px] uppercase text-slate-200/80 font-semibold">Tour</span>
              <span class="text-sm font-black text-white leading-none" id="turn-counter">1</span>
              <button id="btn-quit-match" class="text-[9px] text-slate-200/80 underline mt-0.5">Quitter</button>
            </div>
            <div class="flex-1 flex items-center gap-2 bg-slate-950/40 backdrop-blur-sm border border-red-500/40 rounded-xl px-2.5 py-1.5 min-w-0 text-right">
              <div class="min-w-0 flex-1">
                <div class="text-[11px] font-bold text-red-100 truncate drop-shadow" id="p2-class-name"></div>
                <div class="flex flex-row-reverse items-center justify-between mt-1"><div class="flex gap-1.5" id="p2-gems"></div><div class="flex gap-1" id="p2-pips"></div></div>
              </div>
            </div>
          </div>
          <div class="flex items-center justify-between gap-2 bg-slate-950/35 backdrop-blur-sm rounded-lg px-2.5 py-1">
            <span class="text-[10px] font-bold uppercase text-cyan-300 shrink-0 drop-shadow" id="phase-label">DÉPLACEMENT</span>
            <span class="text-[11px] text-slate-100 truncate flex-1 text-right drop-shadow" id="action-log"></span>
          </div>
        </header>

        <!-- Boutons du bas flottants avec dégradé noir pour fondre le terrain -->
        <footer class="absolute bottom-0 left-0 right-0 px-2.5 pb-3 pt-10 z-20 flex flex-col justify-end pointer-events-none bg-gradient-to-t from-[#06080d] via-[#06080d]/80 to-transparent">
          <div id="hud-move-controls" class="flex items-center gap-2 pointer-events-auto">
            <button id="btn-mode-walk" class="hud-btn flex-1 py-2.5 rounded-xl border text-xs font-bold bg-amber-400/25 border-amber-400 text-amber-100 backdrop-blur-sm shadow-lg">MARCHE (D1)</button>
            <button id="btn-mode-run" class="hud-btn flex-1 py-2.5 rounded-xl border text-xs font-bold bg-slate-950/55 border-slate-500/60 text-slate-100 backdrop-blur-sm shadow-lg">COURSE (D2)</button>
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

        <div id="end-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/90 p-4">
          <div class="w-full max-w-sm bg-[#0f141e] border border-slate-700 rounded-2xl p-6 text-center flex flex-col gap-4">
            <h2 id="end-title" class="text-2xl font-black text-white"></h2>
            <p id="end-cause" class="text-xs text-amber-300"></p>
            <button id="btn-end-home" class="hud-btn w-full py-3 rounded-xl bg-amber-400 text-slate-950 font-black text-xs uppercase">Retour Accueil</button>
          </div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    window.addEventListener('resize', () => this.renderer.resize());
    this.root.querySelector('#btn-quit-match')?.addEventListener('click', () => { this.destroy(); this.onExit(false); });
    this.root.querySelector('#btn-end-home')?.addEventListener('click', () => { this.destroy(); this.onExit(this.state.winner === 'p1'); });
    this.root.querySelector('#btn-mode-walk')?.addEventListener('click', () => {
      this.state.moveMode = 'walk';
      this.ui.previewMovePos = null;
      this.updateHUD();
    });
    this.root.querySelector('#btn-mode-run')?.addEventListener('click', () => {
      this.state.moveMode = 'run';
      this.ui.previewMovePos = null;
      this.updateHUD();
    });

    this.root.querySelector('#btn-confirm-move')?.addEventListener('click', () => {
      if (this.state.activePlayer !== 'p1' || this.state.phase !== 'move') return;
      const p1 = this.state.heroes.p1;
      const dest = this.ui.previewMovePos || { x: p1.x, y: p1.y };
      const res = RulesEngine.applyMove(this.state, 'p1', dest.x, dest.y, this.state.moveMode);
      if (Geometry.distCenters(res.from.x, res.from.y, res.to.x, res.to.y) > 4) this.sound.playStep();
      this.ui.previewMovePos = null;
      this.updateHUD();
      if (res.won) this.showEndScreen();
    });

    this.root.querySelector('#btn-confirm-action')?.addEventListener('click', () => this.confirmPlayerAction());
    this.root.querySelector('#btn-pass-turn')?.addEventListener('click', () => {
      if (this.state.activePlayer !== 'p1' || this.state.phase !== 'action') return;
      this.ui.selectedAction = null;
      RulesEngine.startNextTurn(this.state);
      this.updateHUD();
      if (this.state.activePlayer === 'p2') this.runAITurn();
    });

    const updatePreview = (e) => {
      if (this.state.activePlayer !== 'p1' || this.state.phase !== 'move') return;
      const pt = this.renderer.clientToArena(e.clientX, e.clientY);
      const p1 = this.state.heroes.p1;
      this.ui.previewMovePos = Geometry.clampDestination(
        p1.x, p1.y, pt.x, pt.y,
        this.state.moveMode === 'run' ? ARENA.D2 : ARENA.D1,
        p1.r, this.state.heroes.p2
      );
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state.activePlayer !== 'p1' || this.state.phase !== 'move') return;
      this.ui.isDragging = true;
      this.canvas.setPointerCapture?.(e.pointerId);
      updatePreview(e);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.ui.isDragging) return;
      updatePreview(e);
    });
    window.addEventListener('pointerup', () => { this.ui.isDragging = false; });
    window.addEventListener('pointercancel', () => { this.ui.isDragging = false; });
  }

  confirmPlayerAction() {
    if (this.state.activePlayer !== 'p1' || this.state.phase !== 'action' || this.ui.selectedAction === null) return;
    const events =
      this.ui.selectedAction === 'base'
        ? RulesEngine.applyBaseAttack(this.state, 'p1')
        : RulesEngine.applySkill(this.state, 'p1', this.ui.selectedAction, this.ui.previewDashPos);
    this.triggerFX(events);
    this.ui.selectedAction = null;
    this.updateHUD();
    if (this.state.phase === 'ended') this.showEndScreen();
  }

  triggerFX(events) {
    for (const ev of events) {
      const def = ev.defenderId ? this.state.heroes[ev.defenderId] : null;
      if (ev.type === 'gem_stolen' || ev.type === 'gem_destroyed') {
        if (def) { this.renderer.spawnLifeLossWave(def.x, def.y, '#ef4444'); this.renderer.spawnBurst(def.x, def.y, '#ef4444', 18, 220); }
        this.sound.playLifeLoss(false);
      } else if (ev.type === 'shield_broken') {
        this.sound.playShieldBreak();
      } else if (ev.type === 'elimination') {
        this.sound.playLifeLoss(true);
      }
    }
  }

  runAITurn() {
    if (this.state.phase === 'ended') return;
    this.aiTimer = setTimeout(() => {
      if (this.state.phase === 'move') {
        const mv = TacticalAI.chooseMove(this.state);
        const res = RulesEngine.applyMove(this.state, 'p2', mv.x, mv.y, mv.mode);
        this.sound.playStep();
        this.updateHUD();
        if (res.won) { this.showEndScreen(); return; }
      }
      const doNextAction = () => {
        if (this.state.phase === 'ended') return;
        const act = TacticalAI.chooseAction(this.state);
        if (act.type === 'pass') {
          RulesEngine.startNextTurn(this.state);
          this.updateHUD();
          return;
        }
        if (act.type === 'base') this.triggerFX(RulesEngine.applyBaseAttack(this.state, 'p2'));
        else if (act.type === 'skill') this.triggerFX(RulesEngine.applySkill(this.state, 'p2', act.index, act.target || null));
        this.updateHUD();
        if (this.state.phase === 'ended') { this.showEndScreen(); return; }
        this.aiTimer = setTimeout(doNextAction, 450);
      };
      this.aiTimer = setTimeout(doNextAction, 450);
    }, 450);
  }

  showEndScreen() {
    const p1Won = this.state.winner === 'p1';
    this.root.querySelector('#end-title').textContent = p1Won ? 'VICTOIRE ! (+50 🪙)' : 'DÉFAITE (+15 🪙)';
    this.root.querySelector('#end-cause').textContent = `Cause : ${this.state.winCause}`;
    const modal = this.root.querySelector('#end-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (p1Won) this.sound.playVictory(); else this.sound.playDefeat();
  }

  updateHUD() {
    const s = this.state;
    const p1 = s.heroes.p1;
    const p2 = s.heroes.p2;
    this.root.querySelector('#p1-class-name').textContent = RulesEngine.getHeroDef(p1).name;
    this.root.querySelector('#p2-class-name').textContent = RulesEngine.getHeroDef(p2).name;
    this.root.querySelector('#turn-counter').textContent = s.turn;
    this.root.querySelector('#phase-label').textContent = s.phase === 'move' ? 'DÉPLACEMENT' : s.phase === 'action' ? 'ACTION' : 'FIN';
    this.root.querySelector('#action-log').textContent = s.lastLog;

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
      el.innerHTML = Array.from({ length: Math.max(h.gems, 0) }, (_, i) => `<div class="gem-diamond ${cls} ${i < h.shields ? 'gem-shielded' : ''}"></div>`).join('') || `<div class="gem-diamond gem-empty"></div>`;
    };
    renderGems(this.root.querySelector('#p1-gems'), p1, 'gem-p1');
    renderGems(this.root.querySelector('#p2-gems'), p2, 'gem-p2');

    const moveHud = this.root.querySelector('#hud-move-controls');
    const actionHud = this.root.querySelector('#hud-action-controls');
    const aiWait = this.root.querySelector('#hud-ai-wait');

    if (s.activePlayer === 'p2' && s.phase !== 'ended') {
      moveHud.classList.add('hidden'); actionHud.classList.add('hidden'); aiWait.classList.remove('hidden'); aiWait.classList.add('flex'); return;
    }
    aiWait.classList.add('hidden'); aiWait.classList.remove('flex');

    if (s.phase === 'move') {
      moveHud.classList.remove('hidden'); actionHud.classList.add('hidden'); actionHud.classList.remove('flex');
    } else if (s.phase === 'action') {
      moveHud.classList.add('hidden'); actionHud.classList.remove('hidden'); actionHud.classList.add('flex');
      const def = RulesEngine.getHeroDef(p1);
      const grid = this.root.querySelector('#action-skills-grid');
      const baseSelected = this.ui.selectedAction === 'base';

      grid.innerHTML = `
        <div class="grid grid-cols-4 gap-1.5">
          <button
            data-act="base"
            ${RulesEngine.canUseBaseAttack(s, 'p1') ? '' : 'disabled'}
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
                ${RulesEngine.canUseSkill(s, 'p1', idx) ? '' : 'disabled'}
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
    this.renderer.render(this.state, this.ui, dt);
    this.rafId = requestAnimationFrame(this.loop.bind(this));
  }
}
