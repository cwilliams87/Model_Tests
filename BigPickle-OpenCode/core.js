/* Core constants, input, audio, and shared helpers. */

'use strict';

const TILE = 32;
const VIEW_W = 960;
const VIEW_H = 576;
const SAVE_KEY = 'aerin-moon-lantern-save-v1';

const T = {
  GRASS: 0,
  PATH: 1,
  TREE: 2,
  WATER: 3,
  ROCK: 4,
  SAND: 5,
  BUSH: 6,
  WALL: 7,
  FLOOR: 8,
  ENTRANCE: 9,
  BRIDGE: 10,
  FLOWER: 11,
  DUNG_WALL: 12,
  DUNG_FLOOR: 13,
  DOOR: 14,
  LOCKED: 15,
  CRACK: 16,
  STATUE: 17,
  EXIT: 18,
  PEDESTAL: 19
};

const ROOM_NAMES = {
  '1,0': 'Keep Entry',
  '0,0': 'Dusty Vault',
  '2,0': 'Forgotten Armory',
  '0,1': 'Mossy Passage',
  '1,1': 'Bone Hall',
  '2,1': 'Hidden Alcove',
  '0,2': 'Root Chamber',
  '1,2': "Warden's Gate",
  '2,2': 'Moon Shrine'
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;

let world = null;
let dungeon = null;
let game = null;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function randRange(rng, a, b) {
  return a + rng() * (b - a);
}

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x, y) {
  let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1013904223, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rectHit(cx, cy, r, x, y, w, h) {
  const nx = clamp(cx, x, x + w);
  const ny = clamp(cy, y, y + h);
  return (cx - nx) ** 2 + (cy - ny) ** 2 <= r * r;
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/* ------------------------------------------------------------------ */
/* Input                                                              */
/* ------------------------------------------------------------------ */

const keys = new Set();
const pressed = new Set();
const BLOCKED_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'KeyJ', 'KeyZ', 'KeyE', 'KeyF', 'KeyM', 'Digit1', 'Digit2'
]);

window.addEventListener('keydown', (e) => {
  if (BLOCKED_KEYS.has(e.code)) e.preventDefault();
  Sound.unlock();
  if (!e.repeat) pressed.add(e.code);
  keys.add(e.code);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('blur', () => {
  keys.clear();
});

function keyDown(...codes) {
  return codes.some((code) => keys.has(code));
}

function keyPressed(...codes) {
  return codes.some((code) => pressed.has(code));
}

function moveVector() {
  let x = 0;
  let y = 0;
  if (keyDown('ArrowLeft', 'KeyA')) x -= 1;
  if (keyDown('ArrowRight', 'KeyD')) x += 1;
  if (keyDown('ArrowUp', 'KeyW')) y -= 1;
  if (keyDown('ArrowDown', 'KeyS')) y += 1;
  if (x && y) {
    const inv = Math.SQRT1_2;
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

function setupTouchControls() {
  document.querySelectorAll('#touch-controls button[data-key]').forEach((button) => {
    const code = button.dataset.key;
    const down = (e) => {
      e.preventDefault();
      Sound.unlock();
      pressed.add(code);
      keys.add(code);
      button.classList.add('pressed');
      if (button.setPointerCapture && e.pointerId !== undefined) {
        try { button.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      }
    };
    const up = (e) => {
      e.preventDefault();
      keys.delete(code);
      button.classList.remove('pressed');
    };
    button.addEventListener('pointerdown', down);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('lostpointercapture', up);
  });
}

/* ------------------------------------------------------------------ */
/* Tiny synthesized sound engine                                      */
/* ------------------------------------------------------------------ */

const Sound = {
  enabled: true,
  context: null,
  master: null,

  unlock() {
    if (!this.enabled) return;
    if (!this.context) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.context = new AC();
        this.master = this.context.createGain();
        this.master.gain.value = 0.65;
        this.master.connect(this.context.destination);
      } catch (_) {
        this.context = null;
      }
    }
    if (this.context && this.context.state === 'suspended') {
      this.context.resume().catch(() => {});
    }
  },

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.65 : 0;
    if (this.enabled) this.unlock();
    return this.enabled;
  },

  tone(freq, duration, type = 'square', volume = 0.07, slideTo = null, delay = 0) {
    if (!this.enabled || !this.context) return;
    const now = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  },

  noise(duration = 0.12, volume = 0.06, filterFreq = 1200) {
    if (!this.enabled || !this.context) return;
    const len = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, len, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
  },

  play(name) {
    if (!this.enabled || !this.context) return;
    switch (name) {
      case 'sword':
        this.tone(620, 0.11, 'square', 0.05, 220);
        this.noise(0.08, 0.035, 2400);
        break;
      case 'hit':
        this.tone(180, 0.09, 'sawtooth', 0.06, 90);
        this.noise(0.07, 0.05, 900);
        break;
      case 'enemyDie':
        this.tone(240, 0.22, 'square', 0.045, 60);
        this.noise(0.16, 0.035, 700);
        break;
      case 'damage':
        this.tone(210, 0.24, 'sawtooth', 0.075, 70);
        break;
      case 'pickup':
        this.tone(740, 0.07, 'square', 0.045);
        this.tone(980, 0.09, 'square', 0.04, null, 0.06);
        break;
      case 'rupee':
        this.tone(880, 0.06, 'square', 0.035);
        this.tone(1180, 0.08, 'square', 0.03, null, 0.05);
        break;
      case 'heart':
        this.tone(520, 0.09, 'square', 0.04);
        this.tone(780, 0.12, 'square', 0.04, null, 0.08);
        break;
      case 'key':
        this.tone(660, 0.08, 'triangle', 0.05);
        this.tone(990, 0.14, 'triangle', 0.045, null, 0.07);
        break;
      case 'chest':
        [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.043, null, i * 0.075));
        break;
      case 'door':
        this.tone(130, 0.22, 'sawtooth', 0.05, 70);
        this.noise(0.2, 0.04, 500);
        break;
      case 'bomb':
        this.noise(0.36, 0.11, 420);
        this.tone(90, 0.32, 'sawtooth', 0.075, 35);
        break;
      case 'boomerang':
        this.tone(420, 0.16, 'triangle', 0.04, 760);
        break;
      case 'menu':
        this.tone(520, 0.06, 'square', 0.035);
        break;
      case 'blocked':
        this.tone(160, 0.11, 'square', 0.045, 110);
        break;
      case 'boss':
        this.tone(110, 0.45, 'sawtooth', 0.08, 55);
        this.noise(0.3, 0.05, 320);
        break;
      case 'fanfare':
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => {
          this.tone(f, 0.24, 'square', 0.05, null, i * 0.12);
        });
        break;
      default:
        break;
    }
  },

  musicTick(step) {
    if (!this.enabled || !this.context) return;
    const bass = [131, 131, 165, 147, 131, 131, 196, 165];
    const lead = [523, 0, 659, 587, 523, 0, 784, 659];
    const b = bass[step % bass.length];
    const l = lead[step % lead.length];
    this.tone(b, 0.26, 'triangle', 0.018);
    if (l) this.tone(l, 0.13, 'square', 0.012);
  }
};
