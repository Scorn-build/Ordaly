// Rendu 2D de l'arène : terrain PNG, autel PNG, portraits ronds, prévisualisation de déplacement et sprites FX
import { ARENA } from './constants.js';
import { RulesEngine } from './rulesEngine.js';
import { HERO_DEFS } from '../data/heroes.js';
import { getTerrainById, getSkinById } from '../data/shopItems.js';

export class ArenaRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.terrain = getTerrainById(options.terrainId || 'default');
    this.p1SkinId = options.p1SkinId || 'default';
    this.p2SkinId = options.p2SkinId || 'default';

    // Préchargement des portraits des 4 héros
    this.heroImages = {};
    Object.values(HERO_DEFS).forEach(h => {
      if (h.image) {
        const img = new Image();
        img.src = h.image;
        this.heroImages[h.id] = img;
      }
    });

    // Préchargement des images du terrain et de l'autel
    this.terrainImage = new Image();
    this.terrainImage.src = 'assets/images/terrains/terrain.jpg';
    this.altarImage = new Image();
    this.altarImage.src = 'assets/images/terrains/autel.png';
    // Préchargement des sprites d'effets spéciaux
    this.fxImages = {};
    ['rayon_noir', 'double_dagues', 'coup_de_crane', 'cage_obscure', 'drain_de_vie', 'elim'].forEach(key => {
      const img = new Image();
      img.src = `assets/images/fx/${key}.png`;
      this.fxImages[key] = img;
    });

    this.visual = {
      p1: { x: ARENA.EQUIL_P1_X, y: ARENA.EQUIL_HERO_Y },
      p2: { x: ARENA.EQUIL_P2_X, y: ARENA.EQUIL_HERO_Y },
    };
    this.particles = [];
    this.waves = [];
    this.flyingGems = [];
    this.attacks = [];
    this.shatterShards = [];
    this.elimAnims = [];
    this.hiddenHeroId = null;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.altarGlowTime = 0;
    this.time = 0;
  }

  resize() {
    const wrapper = document.getElementById('arena-wrapper');
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    const aspect = ARENA.W / ARENA.H;
    let cssW = Math.max(180, rect.width - 8);
    let cssH = cssW / aspect;
    if (cssH > rect.height - 8) {
      cssH = Math.max(180, rect.height - 8);
      cssW = cssH * aspect;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = `${Math.floor(cssW)}px`;
    this.canvas.style.height = `${Math.floor(cssH)}px`;
    this.canvas.width = Math.floor(cssW * dpr);
    this.canvas.height = Math.floor(cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.scaleX = cssW / ARENA.W;
    this.scaleY = cssH / ARENA.H;
  }

  syncVisualInstant(state) {
    if (!state?.heroes) return;
    this.visual.p1.x = state.heroes.p1.x;
    this.visual.p1.y = state.heroes.p1.y;
    this.visual.p2.x = state.heroes.p2.x;
    this.visual.p2.y = state.heroes.p2.y;
  }

  clientToArena(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (clientX - rect.left) / (this.scaleX || 1);
    const y = (clientY - rect.top) / (this.scaleY || 1);
    return { x, y };
  }

  spawnBurst(x, y, color = '#facc15', count = 14, speed = 200) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      const maxLife = 0.28 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2 + Math.random() * 4,
        color,
        life: maxLife,
        maxLife,
      });
    }
  }

  // Brise le jeton du héros éliminé en animant assets/images/fx/elim.png
  spawnTokenShatter(x, y, color = '#ef4444', heroId = null) {
    if (heroId) this.hiddenHeroId = heroId;
    this.shakeTime = 0.5;
    this.shakeIntensity = 16;
    this.spawnLifeLossWave(x, y, color);

    const elimImg = this.fxImages.elim;
    if (elimImg && elimImg.complete && elimImg.naturalWidth > 0) {
      this.elimAnims.push({
        x,
        y,
        t: 0,
        dur: 2.0,
        rot: (Math.random() - 0.5) * 0.25,
        isP2: heroId === 'p2',
      });
    } else {
      // Secours si l'image n'est pas encore chargée
      this.spawnBurst(x, y, color, 20, 260);
    }
  }

  spawnLifeLossWave(x, y, color = '#ef4444') {
    this.waves.push({ x, y, r: ARENA.HERO_R * 0.7, maxR: 185, life: 0.42, maxLife: 0.42, color });
  }

  // Halo clignotant sous l'Autel lors d'une victoire par l'Autel
  spawnAltarVictoryGlow(duration = 3.2) {
    this.altarGlowTime = Math.max(this.altarGlowTime || 0, duration);
    this.spawnLifeLossWave(ARENA.ALTAR_X, ARENA.ALTAR_Y, '#facc15');
    this.spawnBurst(ARENA.ALTAR_X, ARENA.ALTAR_Y, '#fef08a', 26, 260);
  }

  spawnFlyingGem(fromX, fromY, toX, toY, color = '#facc15') {
    this.flyingGems.push({ fromX, fromY, toX, toY, t: 0, dur: 0.45, color });
  }

  spawnAttackFX(fromX, fromY, toX, toY, style = 'projectile', color = '#facc15') {
    this.attacks.push({
      fromX,
      fromY,
      toX,
      toY,
      style,
      color,
      t: 0,
      dur:
        style === 'beam'
          ? 0.62
          : style === 'drain_skulls'
            ? 0.95
            : style === 'stun_stars'
              ? 1.15
              : style === 'shatter_gem'
                ? 0.85
                : style === 'double_slash'
                  ? 0.52
                  : style === 'slash'
                    ? 0.30
                    : 0.28,
      hitBurstDone: false,
    });
    this.shakeTime = style === 'beam' || style === 'shatter_gem' ? 0.35 : style === 'double_slash' || style === 'stun_stars' ? 0.24 : 0.14;
    this.shakeIntensity = style === 'beam' ? 12 : style === 'shatter_gem' ? 11 : style === 'slash' || style === 'double_slash' ? 9 : 6;
  }

  drawArenaBackground(ctx, state) {
    ctx.save();
    if (this.terrain && this.terrain.id !== 'default') {
      const grad = ctx.createRadialGradient(ARENA.W * 0.5, ARENA.H * 0.45, 60, ARENA.W * 0.5, ARENA.H * 0.5, ARENA.H * 0.65);
      grad.addColorStop(0, this.terrain.inner);
      grad.addColorStop(0.65, this.terrain.mid);
      grad.addColorStop(1, this.terrain.outer);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, ARENA.W, ARENA.H);

      ctx.strokeStyle = this.terrain.grid;
      ctx.lineWidth = 1.5;
      for (let x = 90; x < ARENA.W; x += 90) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ARENA.H); ctx.stroke();
      }
      for (let y = 90; y < ARENA.H; y += 90) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ARENA.W, y); ctx.stroke();
      }
    } else if (this.terrainImage && this.terrainImage.complete && this.terrainImage.naturalWidth > 0) {
      ctx.drawImage(this.terrainImage, 0, 0, ARENA.W, ARENA.H);
      ctx.fillStyle = 'rgba(6, 8, 13, 0.2)';
      ctx.fillRect(0, 0, ARENA.W, ARENA.H);
    } else {
      const grad = ctx.createRadialGradient(ARENA.W * 0.5, ARENA.H * 0.45, 60, ARENA.W * 0.5, ARENA.H * 0.5, ARENA.H * 0.65);
      grad.addColorStop(0, this.terrain.inner);
      grad.addColorStop(0.65, this.terrain.mid);
      grad.addColorStop(1, this.terrain.outer);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, ARENA.W, ARENA.H);

      ctx.strokeStyle = this.terrain.grid;
      ctx.lineWidth = 1.5;
      for (let x = 90; x < ARENA.W; x += 90) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ARENA.H); ctx.stroke();
      }
      for (let y = 90; y < ARENA.H; y += 90) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ARENA.W, y); ctx.stroke();
      }
    }

    const vigRad = ctx.createRadialGradient(
      ARENA.W * 0.5, ARENA.H * 0.5, ARENA.W * 0.30,
      ARENA.W * 0.5, ARENA.H * 0.5, ARENA.H * 0.60
    );
    vigRad.addColorStop(0, 'rgba(6, 8, 13, 0)');
    vigRad.addColorStop(0.7, 'rgba(6, 8, 13, 0.32)');
    vigRad.addColorStop(1, 'rgba(6, 8, 13, 0.96)');
    ctx.fillStyle = vigRad;
    ctx.fillRect(0, 0, ARENA.W, ARENA.H);

    const topFade = ctx.createLinearGradient(0, 0, 0, 240);
    topFade.addColorStop(0, 'rgba(6, 8, 13, 0.98)');
    topFade.addColorStop(1, 'rgba(6, 8, 13, 0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, ARENA.W, 240);

    const botFade = ctx.createLinearGradient(0, ARENA.H - 240, 0, ARENA.H);
    botFade.addColorStop(0, 'rgba(6, 8, 13, 0)');
    botFade.addColorStop(1, 'rgba(6, 8, 13, 0.98)');
    ctx.fillStyle = botFade;
    ctx.fillRect(0, ARENA.H - 240, ARENA.W, 240);

    ctx.strokeStyle = 'rgba(217, 179, 108, 0.14)';
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ARENA.ALTAR_X, ARENA.ALTAR_Y);
    ctx.lineTo(ARENA.EQUIL_P1_X, ARENA.EQUIL_HERO_Y);
    ctx.lineTo(ARENA.EQUIL_P2_X, ARENA.EQUIL_HERO_Y);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#1e1b14';
    ctx.beginPath();
    ctx.arc(ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R, 0, Math.PI * 2);
    ctx.fill();

    if (this.altarImage && this.altarImage.complete && this.altarImage.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R - 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        this.altarImage,
        ARENA.ALTAR_X - ARENA.ALTAR_R,
        ARENA.ALTAR_Y - ARENA.ALTAR_R,
        ARENA.ALTAR_R * 2,
        ARENA.ALTAR_R * 2
      );
      ctx.restore();
    } else {
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AUTEL', ARENA.ALTAR_X, ARENA.ALTAR_Y);
    }

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R, 0, Math.PI * 2);
    ctx.stroke();

    // Effet de lumière clignotant sous l'Autel en cas de victoire par l'Autel
    if (this.altarGlowTime > 0) {
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 16);
      const glowRadius = ARENA.ALTAR_R + 36 + Math.sin(this.time * 12) * 14;
      const altarGrad = ctx.createRadialGradient(
        ARENA.ALTAR_X,
        ARENA.ALTAR_Y,
        ARENA.ALTAR_R * 0.4,
        ARENA.ALTAR_X,
        ARENA.ALTAR_Y,
        glowRadius
      );
      altarGrad.addColorStop(0, `rgba(254, 240, 138, ${0.55 * pulse})`);
      altarGrad.addColorStop(0.55, `rgba(250, 204, 21, ${0.42 * pulse})`);
      altarGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = altarGrad;
      ctx.beginPath();
      ctx.arc(ARENA.ALTAR_X, ARENA.ALTAR_Y, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(254, 249, 195, ${0.9 * pulse})`;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(ARENA.ALTAR_X, ARENA.ALTAR_Y, ARENA.ALTAR_R + 10 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  drawHeroToken(ctx, hero, visPos, isActive, isP1) {
    const skin = getSkinById(hero.classId, isP1 ? this.p1SkinId : this.p2SkinId);
    ctx.save();
    const { x, y } = visPos;
    const r = hero.r;

    if (isActive) {
      ctx.strokeStyle = skin?.accent || (isP1 ? '#facc15' : '#ef4444');
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, r + 9 + Math.sin(this.time * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const img = this.heroImages[hero.classId];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r - 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 46px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(RulesEngine.getHeroDef(hero).glyph, x, y + 2);
    }

    ctx.strokeStyle = skin?.ring || (isP1 ? '#fef08a' : '#fca5a5');
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    if (hero.shields > 0) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(x, y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (hero.trapped) {
      const cageImg = this.fxImages.cage_obscure;
      if (cageImg && cageImg.complete && cageImg.naturalWidth > 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.time * 0.55);
        ctx.globalCompositeOperation = 'screen';
        const size = r * 2.55;
        ctx.drawImage(cageImg, -size / 2, -size / 2, size, size);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(x, y);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  drawMovePreview(ctx, p1, dest, range, modeColor) {
    ctx.save();
    ctx.strokeStyle = modeColor;
    ctx.globalAlpha = 0.5;
    ctx.setLineDash([12, 8]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, p1.r + range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (!dest) return;
    const dist = Math.round(Math.hypot(dest.x - p1.x, dest.y - p1.y));
    ctx.save();
    ctx.strokeStyle = modeColor;
    ctx.globalAlpha = 0.75;
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(dest.x, dest.y);
    ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.strokeStyle = modeColor;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(dest.x, dest.y, p1.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const img = this.heroImages[p1.classId];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(dest.x, dest.y, p1.r - 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, dest.x - p1.r, dest.y - p1.r, p1.r * 2, p1.r * 2);
      ctx.restore();
    }

    if (dist > 15) {
      const midX = (p1.x + dest.x) / 2;
      const midY = (p1.y + dest.y) / 2;
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = modeColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(midX - 36, midY - 14, 72, 28, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = modeColor;
      ctx.font = '800 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${dist} px`, midX, midY);
    }
    ctx.restore();
  }

  render(state, ui, dt) {
    this.time += dt;
    if (this.altarGlowTime > 0) {
      this.altarGlowTime = Math.max(0, this.altarGlowTime - dt);
    }
    const lerp = 1 - Math.exp(-16 * dt);
    this.visual.p1.x += (state.heroes.p1.x - this.visual.p1.x) * lerp;
    this.visual.p1.y += (state.heroes.p1.y - this.visual.p1.y) * lerp;
    this.visual.p2.x += (state.heroes.p2.x - this.visual.p2.x) * lerp;
    this.visual.p2.y += (state.heroes.p2.y - this.visual.p2.y) * lerp;

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.scaleX || 1, this.scaleY || 1);

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const amt = this.shakeIntensity * Math.min(1, this.shakeTime / 0.2);
      ctx.translate((Math.random() - 0.5) * amt * 2, (Math.random() - 0.5) * amt * 2);
    }

    this.drawArenaBackground(ctx, state);

    const localRole = ui?.myRole || 'p1';
    const isLocalTurn = state.activePlayer === localRole;
    const myHero = state.heroes[localRole];

    if (isLocalTurn && state.phase === 'move') {
      const range = state.moveMode === 'run' ? ARENA.D2 : ARENA.D1;
      const modeColor = state.moveMode === 'run' ? '#38bdf8' : '#facc15';
      this.drawMovePreview(ctx, myHero, ui?.previewMovePos, range, modeColor);
    }

    if (isLocalTurn && state.phase === 'action' && ui?.isSelectingDash) {
      this.drawMovePreview(ctx, myHero, ui.previewDashPos, ARENA.D2, '#34d399');
    }

    if (this.hiddenHeroId !== 'p2') {
      this.drawHeroToken(ctx, state.heroes.p2, this.visual.p2, state.activePlayer === 'p2', false);
    }
    if (this.hiddenHeroId !== 'p1') {
      this.drawHeroToken(ctx, state.heroes.p1, this.visual.p1, state.activePlayer === 'p1', true);
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life -= dt;
      if (w.life <= 0) { this.waves.splice(i, 1); continue; }
      const p = 1 - w.life / w.maxLife;
      ctx.save();
      ctx.strokeStyle = w.color;
      ctx.globalAlpha = (1 - p) * 0.8;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r + (w.maxR - w.r) * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      ctx.save();
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Éclats du jeton brisé à l'élimination
    for (let i = this.shatterShards.length - 1; i >= 0; i--) {
      const s = this.shatterShards[i];
      s.life -= dt;
      if (s.life <= 0) { this.shatterShards.splice(i, 1); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      s.rot += s.vRot * dt;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -s.size);
      ctx.lineTo(s.size * 0.65, 0);
      ctx.lineTo(0, s.size);
      ctx.lineTo(-s.size * 0.65, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Animation de mort avec le PNG elim.png
    for (let i = this.elimAnims.length - 1; i >= 0; i--) {
      const e = this.elimAnims[i];
      e.t += dt;
      const p = Math.min(1, e.t / e.dur);
      const elimImg = this.fxImages.elim;
      if (elimImg && elimImg.complete && elimImg.naturalWidth > 0) {
        // Zoom explosif au début puis ralentissement doux
        const easeOut = 1 - Math.pow(1 - p, 3);
        const size = ARENA.HERO_R * (1.8 + easeOut * 3.4);
        const alpha = p < 0.45 ? 1 : Math.max(0, 1 - (p - 0.45) / 0.55);

        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rot + p * 0.28);
        ctx.globalAlpha = alpha;
        if (e.isP2 && 'filter' in ctx) {
          ctx.filter = 'hue-rotate(-38deg) saturate(1.35)';
        }
        ctx.drawImage(elimImg, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
      if (e.t >= e.dur) {
        this.elimAnims.splice(i, 1);
      }
    }

    // Gemmes volantes (vol / transfert)
    for (let i = this.flyingGems.length - 1; i >= 0; i--) {
      const g = this.flyingGems[i];
      g.t += dt;
      const p = Math.min(1, g.t / g.dur);
      const x = g.fromX + (g.toX - g.fromX) * p;
      const y = g.fromY + (g.toY - g.fromY) * p - Math.sin(p * Math.PI) * 48;
      ctx.save();
      ctx.fillStyle = g.color;
      ctx.shadowColor = g.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(x, y - 12);
      ctx.lineTo(x + 9, y);
      ctx.lineTo(x, y + 12);
      ctx.lineTo(x - 9, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (g.t >= g.dur) this.flyingGems.splice(i, 1);
    }

    for (let i = this.attacks.length - 1; i >= 0; i--) {
      const a = this.attacks[i];
      a.t += dt;
      const p = Math.min(1, a.t / a.dur);

      ctx.save();
      if (a.style === 'beam') {
        // RAYON NOIR : lanceur à GAUCHE (fromX, fromY) -> cible à DROITE (toX, toY)
        const alpha = p < 0.72 ? 1 : (1 - p) / 0.28;
        const img = this.fxImages.rayon_noir;
        const dx = a.toX - a.fromX;
        const dy = a.toY - a.fromY;
        const dist = Math.max(80, Math.hypot(dx, dy));
        const angle = Math.atan2(dy, dx);

        if (img && img.complete && img.naturalWidth > 0) {
          ctx.translate(a.fromX, a.fromY);
          ctx.rotate(angle);
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = alpha;
          const drawLen = dist * (0.35 + Math.min(1, p * 2.4) * 0.65);
          const drawH = 190 * (1 + Math.sin(this.time * 40) * 0.08);
          ctx.drawImage(img, 0, -drawH / 2, drawLen, drawH);
        } else {
          ctx.strokeStyle = '#a855f7';
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 22;
          ctx.beginPath();
          ctx.moveTo(a.fromX, a.fromY);
          ctx.lineTo(a.toX, a.toY);
          ctx.stroke();
        }
      } else if (a.style === 'drain_skulls') {
        // DRAIN DE VIE : le rond du sprite est centré sur la cible (toX, toY), et l'effet va vers le lanceur (fromX, fromY)
        const alpha = p < 0.75 ? 1 : (1 - p) / 0.25;
        const img = this.fxImages.drain_de_vie;
        const dx = a.fromX - a.toX;
        const dy = a.fromY - a.toY;
        const dist = Math.max(80, Math.hypot(dx, dy));
        const angle = Math.atan2(dy, dx);

        if (img && img.complete && img.naturalWidth > 0) {
          ctx.translate(a.toX, a.toY);
          ctx.rotate(angle);
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = alpha;
          const drawH = 185 * (0.9 + Math.sin(p * Math.PI) * 0.25);
          // Décalage vers la gauche (-drawH * 0.42) pour centrer le rond sur la cible (0, 0)
          const targetOffset = drawH * 0.42;
          const drawW = dist + targetOffset + 24;
          ctx.drawImage(img, -targetOffset, -drawH / 2, drawW, drawH);
        } else {
          ctx.strokeStyle = '#34d399';
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(a.toX, a.toY);
          ctx.lineTo(a.fromX, a.fromY);
          ctx.stroke();
        }
      } else if (a.style === 'double_slash') {
        const img = this.fxImages.double_dagues;
        const scale = 0.65 + Math.pow(p, 0.45) * 0.55;
        const alpha = p < 0.55 ? 1 : (1 - p) / 0.45;
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.translate(a.toX, a.toY);
          ctx.scale(scale, scale);
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = alpha;
          const sz = ARENA.HERO_R * 3.1;
          ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
        }
      } else if (a.style === 'stun_stars') {
        const img = this.fxImages.coup_de_crane;
        const scale = 0.55 + Math.min(1, p * 2.2) * 0.65;
        const alpha = p < 0.6 ? 1 : (1 - p) / 0.4;
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.translate(a.toX, a.toY);
          ctx.scale(scale, scale);
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = alpha;
          const sz = ARENA.HERO_R * 3.2;
          ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
        }
      } else if (a.style === 'shatter_gem') {
        const cx = a.toX;
        const cy = a.toY - 12;

        ctx.save();
        ctx.strokeStyle = '#fb923c';
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.lineWidth = 8 * (1 - p);
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + p * 120, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (p < 0.25) {
          const gp = p / 0.25;
          const sc = 0.6 + gp * 0.65;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(sc, sc);
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 3;
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 24;
          ctx.beginPath();
          ctx.moveTo(0, -32);
          ctx.lineTo(22, 0);
          ctx.lineTo(0, 32);
          ctx.lineTo(-22, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-4, -22);
          ctx.lineTo(6, -4);
          ctx.lineTo(-5, 10);
          ctx.lineTo(3, 24);
          ctx.stroke();
          ctx.restore();
        } else {
          const ep = (p - 0.25) / 0.75;
          const shards = [
            { dx: -1.1, dy: -1.2, rot: -1.4, size: 16 },
            { dx: 1.0, dy: -1.1, rot: 1.2, size: 15 },
            { dx: -1.4, dy: -0.1, rot: -1.8, size: 14 },
            { dx: 1.4, dy: 0.1, rot: 1.6, size: 15 },
            { dx: -0.8, dy: 1.2, rot: -0.9, size: 13 },
            { dx: 0.9, dy: 1.1, rot: 1.1, size: 14 },
            { dx: 0.0, dy: -1.5, rot: 0.5, size: 12 },
            { dx: 0.1, dy: 1.4, rot: -0.7, size: 12 },
            { dx: -1.2, dy: 0.7, rot: -1.3, size: 11 },
            { dx: 1.2, dy: -0.7, rot: 1.5, size: 11 },
          ];
          const spread = Math.pow(ep, 0.65) * 98;
          ctx.save();
          ctx.globalAlpha = 1 - ep;
          shards.forEach((s) => {
            ctx.save();
            ctx.translate(cx + s.dx * spread, cy + s.dy * spread);
            ctx.rotate(s.rot * ep * 3.2);
            ctx.fillStyle = '#ef4444';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#f97316';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.moveTo(0, -s.size);
            ctx.lineTo(s.size * 0.65, 0);
            ctx.lineTo(0, s.size);
            ctx.lineTo(-s.size * 0.65, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          });
          ctx.restore();
        }
      } else if (a.style === 'slash') {
        const angle = Math.atan2(a.toY - a.fromY, a.toX - a.fromX);
        const alpha = 1 - p;
        ctx.translate(a.toX, a.toY);
        ctx.rotate(angle);
        ctx.strokeStyle = a.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 10 * (1 - p * 0.6);
        ctx.lineCap = 'round';
        ctx.shadowColor = a.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(-20, 0, ARENA.HERO_R + 18, -1.1 + p * 0.6, 1.1 - p * 0.2);
        ctx.stroke();
      } else {
        const curX = a.fromX + (a.toX - a.fromX) * p;
        const curY = a.fromY + (a.toY - a.fromY) * p;
        const tailP = Math.max(0, p - 0.25);
        const tailX = a.fromX + (a.toX - a.fromX) * tailP;
        const tailY = a.fromY + (a.toY - a.fromY) * tailP;

        const grad = ctx.createLinearGradient(tailX, tailY, curX, curY);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, a.color);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(curX, curY);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = a.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(curX, curY, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (p >= 1 && !a.hitBurstDone) {
        a.hitBurstDone = true;
        this.spawnBurst(a.toX, a.toY, a.color, 12, 180);
      }
      if (a.t >= a.dur) {
        this.attacks.splice(i, 1);
      }
    }

    ctx.restore();
  }
}