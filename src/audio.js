// Procedural Web Audio API sound engine for tactile suitcase, zipper, cram, and burst SFX.
import { hapticImpact, hapticNotify, hapticSelection } from './haptics.js';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  tone(freq, dur, type = 'sine', gain = 0.14, freqEnd = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, gain = 0.1, filterFreq = 1200, filterType = 'bandpass', delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.value = 1.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  playPickup() {
    hapticImpact('Light');
    this.tone(320, 0.07, 'triangle', 0.12, 520);
    this.noise(0.04, 0.04, 1800, 'highpass');
  }

  playRotate() {
    hapticSelection();
    this.tone(540, 0.055, 'triangle', 0.11, 760);
    this.tone(920, 0.03, 'sine', 0.06, 1100, 0.015);
  }

  playPlace(isCram = false, isVip = false) {
    if (isCram) {
      hapticImpact('Heavy');
      // Squishy cram sound + tension undertone
      this.tone(180, 0.16, 'sawtooth', 0.11, 110);
      this.noise(0.12, 0.08, 700, 'bandpass');
      this.tone(440, 0.09, 'triangle', 0.09, 360, 0.04);
    } else {
      hapticImpact('Medium');
      // Crisp snug fit thump
      this.tone(240, 0.09, 'sine', 0.16, 120);
      this.tone(520, 0.08, 'triangle', 0.1, 680, 0.02);
      if (isVip) {
        this.tone(784, 0.11, 'sine', 0.1, 1046, 0.05);
      }
    }
  }

  playRemove() {
    this.tone(420, 0.07, 'triangle', 0.09, 250);
  }

  playInvalid() {
    this.tone(170, 0.09, 'sawtooth', 0.1, 130);
    this.tone(140, 0.1, 'sawtooth', 0.09, 105, 0.08);
  }

  playLidClose() {
    this.tone(130, 0.18, 'sine', 0.22, 55);
    this.noise(0.1, 0.11, 450, 'lowpass');
  }

  playZipTick(progress, strain) {
    hapticSelection();
    // Rising metallic zipper teeth sound
    const base = 700 + progress * 900 + strain * 300;
    this.tone(base, 0.032, 'square', 0.055, base * 1.15);
    this.noise(0.025, 0.06, 2600 + progress * 1200, 'bandpass');
  }

  playSnag() {
    hapticNotify('Warning');
    // Tense metallic strain groan
    this.tone(210, 0.22, 'sawtooth', 0.14, 145);
    this.tone(225, 0.22, 'sawtooth', 0.1, 160);
    this.noise(0.15, 0.09, 900, 'bandpass');
  }

  playSitPress() {
    hapticImpact('Heavy');
    // Heavy cushion thump when sitting on suitcase
    this.tone(160, 0.1, 'sine', 0.22, 72);
    this.noise(0.07, 0.1, 520, 'lowpass');
    this.tone(360, 0.06, 'triangle', 0.08, 490, 0.02);
  }

  playLockClick() {
    hapticNotify('Success');
    // Crisp TSA latch click-clack + celebratory chord
    this.tone(1100, 0.05, 'triangle', 0.15, 1650);
    this.tone(1500, 0.07, 'triangle', 0.16, 2200, 0.06);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.34, 'triangle', 0.11, n * 1.005, 0.12 + i * 0.055);
    });
  }

  playStamp() {
    this.tone(125, 0.14, 'sine', 0.26, 48);
    this.noise(0.08, 0.14, 650, 'lowpass');
    this.tone(660, 0.16, 'triangle', 0.1, 880, 0.09);
  }

  playStar(index) {
    const freqs = [587.33, 739.99, 880.0];
    const f = freqs[Math.min(index, freqs.length - 1)];
    this.tone(f, 0.22, 'triangle', 0.14, f * 1.02);
    this.tone(f * 2, 0.14, 'sine', 0.06, f * 2.02, 0.02);
  }

  playBurst() {
    hapticNotify('Error');
    // Dramatic zipper snap + explosion pop + comic springs!
    this.noise(0.28, 0.26, 1100, 'lowpass');
    this.tone(180, 0.35, 'sawtooth', 0.22, 42);
    this.tone(620, 0.14, 'square', 0.12, 180, 0.03);
    // Comic spring boings
    this.tone(240, 0.26, 'sine', 0.14, 640, 0.1);
    this.tone(310, 0.24, 'triangle', 0.12, 190, 0.2);
  }
}

export const sound = new SoundEngine();
