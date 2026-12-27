// Gestionnaire audio centralisé : musique de fond + effets sonores des actions et sorts
const SOUND_PATHS = {
  main_theme: 'assets/audio/main_theme.mp3',
  marche: 'assets/audio/marche.mp3',
  course: 'assets/audio/course.mp3',
  melee_base: 'assets/audio/melee_base.mp3',
  magie_base: 'assets/audio/magie_base.mp3',
  rayon_noir: 'assets/audio/rayon_noir.mp3',
  cage_obs: 'assets/audio/cage_obs.mp3',
  doubles_d: 'assets/audio/doubles_d.mp3',
  coup_d_t: 'assets/audio/coup_d_t.mp3',
  fureur_ogre: 'assets/audio/fureur_ogre.mp3',
  drain_dv: 'assets/audio/drain_dv.mp3',
  renfo: 'assets/audio/renfo.mp3',
  focus: 'assets/audio/focus.mp3',
  bouton: 'assets/audio/bouton.mp3',
  win: 'assets/audio/win.mp3',
  defeat: 'assets/audio/defeat.mp3',
  elim: 'assets/audio/elim.mp3',
};

const MUTE_KEY = 'ordaly_audio_muted';

class AudioManagerClass {
  constructor() {
    this.sounds = {};
    this.muted = false;
    this.themeStarted = false;
    this.buttonTimestamps = [];
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch (_) {}

    // Préchargement des sons
    Object.entries(SOUND_PATHS).forEach(([key, src]) => {
      const audio = new Audio(src);
      audio.preload = 'auto';
      if (key === 'main_theme') {
        audio.loop = true;
        audio.volume = 0.35;
      } else {
        audio.volume = 0.75;
      }
      this.sounds[key] = audio;
    });

    // Débloque l'audio au premier clic / toucher sur mobile
    const unlock = () => {
      this.startTheme();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('click', unlock);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('click', unlock, { once: true });
  }

  startTheme() {
    if (this.themeStarted || this.muted) return;
    const theme = this.sounds.main_theme;
    if (!theme) return;
    this.themeStarted = true;
    theme.play().catch(() => {
      this.themeStarted = false;
    });
  }

  stopTheme() {
    const theme = this.sounds.main_theme;
    if (!theme) return;
    theme.pause();
    theme.currentTime = 0;
    this.themeStarted = false;
  }

  setMuted(muted) {
    this.muted = !!muted;
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch (_) {}
    const theme = this.sounds.main_theme;
    if (!theme) return;
    if (this.muted) {
      theme.pause();
    } else {
      this.themeStarted = true;
      theme.play().catch(() => {});
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  play(key) {
    if (this.muted) return;
    const base = this.sounds[key];
    if (!base) return;
    if (key === 'main_theme') {
      this.startTheme();
      return;
    }
    try {
      // Clone pour permettre plusieurs sons rapprochés sans coupure
      const clone = base.cloneNode();
      clone.volume = base.volume;
      clone.play().catch(() => {});
    } catch (_) {}
  }

  playSkill(skillId, heroClassId = '') {
    if (!skillId || skillId === 'base') {
      const isRanged = heroClassId === 'magicien' || heroClassId === 'occultiste';
      this.play(isRanged ? 'magie_base' : 'melee_base');
      return;
    }
    const map = {
      rayon_noir: 'rayon_noir',
      cage_obscure: 'cage_obs',
      double_dagues: 'doubles_d',
      coup_de_tete: 'coup_d_t',
      fureur: 'fureur_ogre',
      drain_de_vie: 'drain_dv',
      renforcement: 'renfo',
      concentration: 'focus',
      pas_du_vide: 'course',
      transfert: 'magie_base',
    };
    this.play(map[skillId] || 'melee_base');
  }

  // Son des boutons du menu limité à 3 lectures max toutes les 5 secondes
  playButton() {
    if (this.muted) return;
    const now = Date.now();
    this.buttonTimestamps = this.buttonTimestamps.filter(t => now - t < 5000);
    if (this.buttonTimestamps.length >= 3) return;
    this.buttonTimestamps.push(now);
    this.play('bouton');
  }
}

export const AudioManager = new AudioManagerClass();
