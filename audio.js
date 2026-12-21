const STORAGE_SFX_KEY = 'stackTower3d_sfx';
const STORAGE_MUSIC_KEY = 'stackTower3d_music';

// Pentatonic scale frequencies for pleasing ascending notes
const SCALE_NOTES = [
  261.63, 293.66, 329.63, 392.00, 440.00,
  523.25, 587.33, 659.25, 783.99, 880.00,
  1046.50, 1174.66, 1318.51
];

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = localStorage.getItem(STORAGE_SFX_KEY) !== 'false';
    this.musicEnabled = localStorage.getItem(STORAGE_MUSIC_KEY) !== 'false';
    this.platformMuted = false;
    this.musicInterval = null;
    this.musicStep = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setPlatformMuted(muted) {
    this.platformMuted = Boolean(muted);
    if (this.platformMuted) {
      this.stopMusic();
    } else if (this.musicEnabled) {
      this.startMusic();
    }
  }

  isSfxActive() {
    return this.sfxEnabled && !this.platformMuted;
  }

  isMusicActive() {
    return this.musicEnabled && !this.platformMuted;
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    localStorage.setItem(STORAGE_SFX_KEY, String(this.sfxEnabled));
    if (this.isSfxActive()) {
      this.playClick();
    }
    return this.sfxEnabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    localStorage.setItem(STORAGE_MUSIC_KEY, String(this.musicEnabled));
    if (this.isMusicActive()) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
    return this.musicEnabled;
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.15, gain = 0.18, delay = 0 }) {
    if (!this.isSfxActive()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone({ freq: 620, endFreq: 420, type: 'triangle', duration: 0.06, gain: 0.08 });
  }

  playPlace(level = 0) {
    const note = SCALE_NOTES[level % SCALE_NOTES.length];
    this.playTone({ freq: note, type: 'triangle', duration: 0.16, gain: 0.16 });
  }

  playPerfect(combo = 1) {
    const idx = Math.min(SCALE_NOTES.length - 3, (combo - 1) % 8);
    const root = SCALE_NOTES[idx];
    this.playTone({ freq: root, type: 'sine', duration: 0.22, gain: 0.18, delay: 0 });
    this.playTone({ freq: root * 1.25, type: 'sine', duration: 0.24, gain: 0.15, delay: 0.045 });
    this.playTone({ freq: root * 1.5, type: 'triangle', duration: 0.28, gain: 0.12, delay: 0.09 });
  }

  playFall() {
    this.playTone({ freq: 240, endFreq: 85, type: 'sawtooth', duration: 0.2, gain: 0.07 });
  }

  playGameOver() {
    this.playTone({ freq: 330, endFreq: 220, type: 'triangle', duration: 0.22, gain: 0.18, delay: 0 });
    this.playTone({ freq: 247, endFreq: 146, type: 'triangle', duration: 0.36, gain: 0.18, delay: 0.18 });
  }

  startMusic() {
    if (!this.isMusicActive() || this.musicInterval) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const pattern = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0];
    this.musicInterval = window.setInterval(() => {
      if (!this.isMusicActive() || !this.ctx || this.ctx.state !== 'running') return;
      const freq = pattern[this.musicStep % pattern.length];
      this.musicStep += 1;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.5, now);

      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(0.032, now + 0.08);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      osc.connect(amp);
      amp.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    }, 520);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}
