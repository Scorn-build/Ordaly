// Rendu 2D de l'arène : terrain PNG, autel PNG, portraits ronds et prévisualisation de déplacement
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

    this.visual = {
      p1: { x: ARENA.EQUIL_P1_X, y: ARENA.EQUIL_HERO_Y },
      p2: { x: ARENA.EQUIL_P2_X, y: ARENA.EQUIL_HERO_Y },
    };
    this.particles = [];
    this.waves = [];
    this.flyingGems = [];
    this.attacks = []; // Projectiles, rayons et slashs d'attaque
    this.shakeTime = 0;
    this.shakeIntensity = 0;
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

  clientToArena(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * ARENA.W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * ARENA.H,
    };
  }

  syncVisualInstant(state) {
    this.visual.p1 = { x: state.heroes.p1.x, y: state.heroes.p1.y };
    this.visual.p2 = { x: state.heroes.p2.x, y: state.heroes.p2.y };
  }

  spawnBurst(x, y, color, count = 18, speed = 220) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const v = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45 + Math.random() * 0.25, maxLife: 0.7, color, r: 3 + Math.random() * 4 });
    }
  }

  spawnLifeLossWave(x, y, color = '#ef4444') {
    this.waves.push({ x, y, r: ARENA.HERO_R * 0.7, maxR: 185, life: 0.42, maxLife: 0.42, color });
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
      style, // 'projectile' | 'beam' | 'slash' | 'double_slash' | 'drain_skulls' | 'shatter_gem' | 'stun_stars'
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
    if (this.terrainImage && this.terrainImage.complete && this.terrainImage.naturalWidth > 0) {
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

    // Dégradé sombre (vignettage) autour du terrain pour le fondre complètement dans le fond
    const vigRad = ctx.createRadialGradient(
      ARENA.W * 0.5, ARENA.H * 0.5, ARENA.W * 0.30,
      ARENA.W * 0.5, ARENA.H * 0.5, ARENA.H * 0.60
    );
    vigRad.addColorStop(0, 'rgba(6, 8, 13, 0)');
    vigRad.addColorStop(0.7, 'rgba(6, 8, 13, 0.32)');
    vigRad.addColorStop(1, 'rgba(6, 8, 13, 0.96)');
    ctx.fillStyle = vigRad;
    ctx.fillRect(0, 0, ARENA.W, ARENA.H);

    // Fondu doux en haut et en bas pour lier avec le HUD flottant et les bords d'écran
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

    // Triangle de placement subtil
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

    // Autel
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

    // Portrait arrondi découpé dans le cercle du jeton (glyphe en secours)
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
      // Chaînes roses et violettes croisées par-dessus le jeton ennemi
      ctx.save();
      ctx.translate(x, y);

      // Lueur runique violette autour du jeton
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.stroke();

      const drawChain = (angle, color1, color2) => {
        ctx.save();
        ctx.rotate(angle);
        const len = r + 14;
        const step = 16;
        let idx = 0;
        for (let cx = -len; cx <= len - step; cx += step) {
          const isEven = idx % 2 === 0;
          ctx.strokeStyle = isEven ? color1 : color2;
          ctx.lineWidth = isEven ? 5.5 : 4.5;
          ctx.shadowColor = isEven ? color1 : color2;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.ellipse(cx + step / 2, 0, 9.5, isEven ? 5.5 : 3.2, 0, 0, Math.PI * 2);
          ctx.stroke();
          idx++;
        }
        ctx.restore();
      };

      // Deux chaînes croisées en X (rose & violet)
      drawChain(Math.PI / 4, '#f472b6', '#a855f7');
      drawChain(-Math.PI / 4, '#c084fc', '#ec4899');

      // Petit cadenas / sceau lumineux au croisement
      ctx.fillStyle = '#3b0764';
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
    // Marqueur visuel Drain de vie bien visible sur l'ennemi
    if (hero.drained || hero.drainStage > 0) {
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 4.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(x, y, r + 14 + Math.sin(this.time * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Petit badge "DRAIN" au-dessus du jeton
      ctx.fillStyle = '#581c87';
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 36, y - r - 28, 72, 20, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5d0fe';
      ctx.font = '900 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DRAIN', x, y - r - 18);
    }
    ctx.restore();
  }

  drawMovePreview(ctx, p1, dest, range, modeColor) {
    // Cercle de portée maximale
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
    const lerp = 1 - Math.exp(-16 * dt);
    this.visual.p1.x += (state.heroes.p1.x - this.visual.p1.x) * lerp;
    this.visual.p1.y += (state.heroes.p1.y - this.visual.p1.y) * lerp;
    this.visual.p2.x += (state.heroes.p2.x - this.visual.p2.x) * lerp;
    this.visual.p2.y += (state.heroes.p2.y - this.visual.p2.y) * lerp;

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.scaleX || 1, this.scaleY || 1);

    // Micro secousse d'écran à l'impact
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const amt = this.shakeIntensity * (this.shakeTime / 0.2);
      ctx.translate((Math.random() - 0.5) * amt * 2, (Math.random() - 0.5) * amt * 2);
    }

    this.drawArenaBackground(ctx, state);

    // Rôle du joueur local (p1 par défaut, ou p2 en ligne)
    const localRole = ui?.myRole || 'p1';
    const isLocalTurn = state.activePlayer === localRole;
    const myHero = state.heroes[localRole];

    // Prévisualisation déplacement normal (fonctionne pour P1 et P2)
    if (isLocalTurn && state.phase === 'move') {
      const range = state.moveMode === 'run' ? ARENA.D2 : ARENA.D1;
      const modeColor = state.moveMode === 'run' ? '#38bdf8' : '#facc15';
      this.drawMovePreview(ctx, myHero, ui?.previewMovePos, range, modeColor);
    }

    // Prévisualisation pour Pas du vide (Assassin)
    if (isLocalTurn && state.phase === 'action' && ui?.isSelectingDash) {
      this.drawMovePreview(ctx, myHero, ui.previewDashPos, ARENA.D2, '#34d399');
    }

    this.drawHeroToken(ctx, state.heroes.p2, this.visual.p2, state.activePlayer === 'p2', false);
    this.drawHeroToken(ctx, state.heroes.p1, this.visual.p1, state.activePlayer === 'p1', true);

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

    // Rendu des attaques visibles entre les jetons
    for (let i = this.attacks.length - 1; i >= 0; i--) {
      const a = this.attacks[i];
      a.t += dt;
      const p = Math.min(1, a.t / a.dur);

      ctx.save();
      if (a.style === 'beam') {
        const alpha = p < 0.7 ? 1 : (1 - p) / 0.3;
        const pulse = 1 + Math.sin(this.time * 45) * 0.18;
        const dx = a.toX - a.fromX;
        const dy = a.toY - a.fromY;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;

        // Vortex d'ombre au départ (Magicien)
        ctx.save();
        ctx.translate(a.fromX, a.fromY);
        ctx.rotate(this.time * 10);
        ctx.strokeStyle = '#c084fc';
        ctx.globalAlpha = alpha * 0.8;
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, ARENA.HERO_R + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Halo externe géant violet électrique
        ctx.strokeStyle = '#7e22ce';
        ctx.globalAlpha = alpha * 0.55;
        ctx.lineWidth = 68 * pulse * (1 - p * 0.2);
        ctx.lineCap = 'round';
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 45;
        ctx.beginPath();
        ctx.moveTo(a.fromX, a.fromY);
        ctx.lineTo(a.toX, a.toY);
        ctx.stroke();

        // Couche intermédiaire améthyste/magenta vibrante
        ctx.strokeStyle = '#d946ef';
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 36 * pulse;
        ctx.beginPath();
        ctx.moveTo(a.fromX, a.fromY);
        ctx.lineTo(a.toX, a.toY);
        ctx.stroke();

        // Cœur noir profond massif du Rayon Noir
        ctx.strokeStyle = '#05010a';
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 22 * (1 - p * 0.25);
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(a.fromX, a.fromY);
        ctx.lineTo(a.toX, a.toY);
        ctx.stroke();

        // Éclairs violets crépitants en zigzag autour du rayon
        ctx.strokeStyle = '#f5d0fe';
        ctx.globalAlpha = alpha * 0.9;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = '#e879f9';
        ctx.shadowBlur = 16;
        const segments = 10;
        ctx.beginPath();
        ctx.moveTo(a.fromX, a.fromY);
        for (let s = 1; s < segments; s++) {
          const tSeg = s / segments;
          const jitter = Math.sin(this.time * 60 + s * 4.7) * 26 * alpha;
          ctx.lineTo(a.fromX + dx * tSeg + nx * jitter, a.fromY + dy * tSeg + ny * jitter);
        }
        ctx.lineTo(a.toX, a.toY);
        ctx.stroke();

        // Onde de choc violette à l'impact
        ctx.strokeStyle = '#e879f9';
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 6 * (1 - p);
        ctx.beginPath();
        ctx.arc(a.toX, a.toY, ARENA.HERO_R * (0.8 + p * 1.4), 0, Math.PI * 2);
        ctx.stroke();
      } else if (a.style === 'double_slash') {
        const baseAngle = Math.atan2(a.toY - a.fromY, a.toX - a.fromX);

        // Silhouette / flash de dash vert entre l'Assassin et la cible
        if (p < 0.45) {
          const dp = p / 0.45;
          const gx = a.fromX + (a.toX - a.fromX) * dp;
          const gy = a.fromY + (a.toY - a.fromY) * dp;
          ctx.save();
          ctx.globalAlpha = 0.45 * (1 - dp);
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 24;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(a.fromX, a.fromY);
          ctx.lineTo(gx, gy);
          ctx.stroke();
          ctx.restore();
        }

        const drawBladeSlash = (angleOffset, progress, col, coreCol) => {
          if (progress <= 0 || progress >= 1) return;
          ctx.save();
          ctx.translate(a.toX, a.toY);
          ctx.rotate(baseAngle + angleOffset);

          // Halo externe du coup de dague
          ctx.strokeStyle = col;
          ctx.globalAlpha = (1 - progress) * 0.9;
          ctx.lineWidth = 22 * (1 - progress * 0.55);
          ctx.lineCap = 'round';
          ctx.shadowColor = col;
          ctx.shadowBlur = 28;
          ctx.beginPath();
          ctx.arc(-18, 0, ARENA.HERO_R + 30, -1.35 + progress * 0.55, 1.35 - progress * 0.2);
          ctx.stroke();

          // Cœur blanc ultra-tranchant de la lame
          ctx.strokeStyle = coreCol;
          ctx.globalAlpha = 1 - progress;
          ctx.lineWidth = 6 * (1 - progress * 0.4);
          ctx.beginPath();
          ctx.arc(-18, 0, ARENA.HERO_R + 30, -1.25 + progress * 0.55, 1.25 - progress * 0.2);
          ctx.stroke();

          // Étincelles de coupe
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          for (let e = 0; e < 3; e++) {
            const ea = -0.7 + e * 0.7;
            const er = ARENA.HERO_R + 32 + progress * 38;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ea) * (er - 10) - 18, Math.sin(ea) * (er - 10));
            ctx.lineTo(Math.cos(ea) * (er + 8) - 18, Math.sin(ea) * (er + 8));
            ctx.stroke();
          }
          ctx.restore();
        };

        drawBladeSlash(-0.62, Math.min(1, p * 1.45), '#10b981', '#ecfdf5');
        drawBladeSlash(0.62, Math.max(0, Math.min(1, (p - 0.22) * 1.45)), '#34d399', '#ffffff');
      } else if (a.style === 'drain_skulls') {
        const perpX = -(a.toY - a.fromY);
        const perpY = a.toX - a.fromX;
        const perpLen = Math.max(1, Math.hypot(perpX, perpY));
        const nx = perpX / perpLen;
        const ny = perpY / perpLen;

        // Lien d'âme violet ondulant qui relie les deux héros pendant l'aspiration
        ctx.save();
        ctx.strokeStyle = '#e879f9';
        ctx.globalAlpha = (p < 0.8 ? 0.65 : (1 - p) * 3) * 0.8;
        ctx.lineWidth = 10 * (1 - p * 0.4);
        ctx.shadowColor = '#d946ef';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.moveTo(a.toX, a.toY);
        for (let s = 1; s <= 12; s++) {
          const ts = s / 12;
          const wave = Math.sin(ts * Math.PI * 3 - this.time * 18) * 18 * Math.sin(ts * Math.PI);
          ctx.lineTo(a.toX + (a.fromX - a.toX) * ts + nx * wave, a.toY + (a.fromY - a.toY) * ts + ny * wave);
        }
        ctx.stroke();
        ctx.restore();

        // 6 crânes entourés d'une aura spectrale aspirés vers l'Occultiste
        const skullCount = 6;
        for (let k = 0; k < skullCount; k++) {
          const delay = k * 0.1;
          const sp = Math.max(0, Math.min(1, (p - delay) / (1 - delay * 0.45)));
          if (sp <= 0 || sp >= 1) continue;
          const ease = sp * sp;
          const wave = Math.sin(sp * Math.PI * 2.5 + k * 1.3) * 34;
          const sx = a.toX + (a.fromX - a.toX) * ease + nx * wave;
          const sy = a.toY + (a.fromY - a.toY) * ease + ny * wave;

          ctx.save();
          ctx.globalAlpha = sp < 0.15 ? sp / 0.15 : 1 - (sp - 0.72) / 0.28;
          // Aura spectrale ronde derrière chaque crâne
          ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
          ctx.beginPath();
          ctx.arc(sx, sy, 20 - sp * 6, 0, Math.PI * 2);
          ctx.fill();

          ctx.shadowColor = '#f0abfc';
          ctx.shadowBlur = 18;
          ctx.font = `${Math.round(30 - sp * 9)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('💀', sx, sy);
          ctx.restore();
        }
      } else if (a.style === 'shatter_gem') {
        const cx = a.toX;
        const cy = a.toY - 12;

        // Onde de choc brûlante rouge/orange
        ctx.save();
        ctx.strokeStyle = '#fb923c';
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.lineWidth = 8 * (1 - p);
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + p * 120, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Phase 1 (0 -> 0.25) : grosse gemme rouge/dorée qui grossit et se fissure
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

          // Fissure lumineuse au centre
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
          // Phase 2 (0.25 -> 1) : explosion en 10 éclats tournoyants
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
      } else if (a.style === 'stun_stars') {
        const cx = a.toX;
        const cy = a.toY - ARENA.HERO_R * 0.45;

        // Flash d'impact radial en début d'animation
        if (p < 0.25) {
          const ip = p / 0.25;
          ctx.save();
          ctx.translate(cx, a.toY);
          ctx.strokeStyle = '#fef08a';
          ctx.globalAlpha = 1 - ip;
          ctx.lineWidth = 5;
          for (let r = 0; r < 8; r++) {
            const ang = (Math.PI * 2 * r) / 8;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * (20 + ip * 20), Math.sin(ang) * (20 + ip * 20));
            ctx.lineTo(Math.cos(ang) * (58 + ip * 38), Math.sin(ang) * (58 + ip * 38));
            ctx.stroke();
          }
          ctx.restore();
        }

        // Anneau d'orbite incliné
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.globalAlpha = p < 0.8 ? 1 : (1 - p) / 0.2;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 56, 18, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 5 étoiles dorées qui tournent avec effet de profondeur (plus grandes devant)
        const starCount = 5;
        const spin = p * Math.PI * 6;
        ctx.save();
        ctx.globalAlpha = p < 0.82 ? 1 : (1 - p) / 0.18;
        for (let k = 0; k < starCount; k++) {
          const ang = spin + (Math.PI * 2 * k) / starCount;
          const sx = cx + Math.cos(ang) * 56;
          const sy = cy + Math.sin(ang) * 18;
          const depth = (Math.sin(ang) + 1) / 2; // 0 derrière -> 1 devant
          const fontSize = Math.round(18 + depth * 12);
          ctx.font = `${fontSize}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 16;
          ctx.fillText('⭐', sx, sy);
        }
        ctx.restore();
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
        const startA = -1.1 + p * 0.6;
        const endA = 1.1 - p * 0.2;
        ctx.beginPath();
        ctx.arc(-20, 0, ARENA.HERO_R + 18, startA, endA);
        ctx.stroke();
      } else {
        // Projectile lumineux avec traînée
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