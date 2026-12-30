/** Synthesizes every sound effect and music loop from scratch, so there are no licences to track. */
import { mkdirSync, writeFileSync } from 'node:fs';
import type { Music, Sfx } from '../src/shared/protocol.ts';
import { mp3, wav } from './audio-files.ts';

const RATE = 32000;
type Wave = 'sine' | 'square' | 'saw' | 'tri' | 'noise';

const shape = (wave: Wave, phase: number) => {
  const p = phase % 1;
  if (wave === 'sine') return Math.sin(p * 2 * Math.PI);
  if (wave === 'square') return p < 0.5 ? 0.6 : -0.6;
  if (wave === 'saw') return (2 * p - 1) * 0.7;
  if (wave === 'tri') return 1 - 4 * Math.abs(p - 0.5);
  return Math.random() * 2 - 1;
};

interface Note {
  at?: number;
  len: number;
  from?: number;
  to?: number;
  wave?: Wave;
  vol?: number;
  attack?: number;
  /** Higher values die away faster. */
  decay?: number;
  /** Low-pass amount from 0 (off) to almost 1 (very dull). */
  dull?: number;
  vibrato?: number;
}

class Track {
  readonly data: Float32Array;
  constructor(seconds: number, private loop = false) {
    this.data = new Float32Array(Math.round(seconds * RATE));
  }

  add({ at = 0, len, from = 440, to = from, wave = 'sine', vol = 0.5, attack = 0.004, decay = 4, dull = 0, vibrato = 0 }: Note) {
    const start = Math.round(at * RATE);
    const count = Math.round(len * RATE);
    let phase = 0;
    let low = 0;
    for (let i = 0; i < count; i++) {
      const x = i / count;
      const t = i / RATE;
      phase += (from * (to / from) ** x * (1 + vibrato * Math.sin(t * 38))) / RATE;
      low += (shape(wave, phase) - low) * (1 - dull);
      const envelope = Math.min(1, t / attack) * Math.exp(-decay * x) * Math.min(1, (count - i) / (0.005 * RATE));
      let index = start + i;
      if (this.loop) index %= this.data.length;
      if (index < this.data.length) this.data[index] += low * envelope * vol;
    }
    return this;
  }

  levelled() {
    const peak = this.data.reduce((m, v) => Math.max(m, Math.abs(v)), 0.001);
    const gain = Math.min(0.9 / peak, 1.4);
    return this.data.map((v) => v * gain);
  }
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function melody(track: Track, notes: number[], gap: number, note: Omit<Note, 'at' | 'from'>) {
  notes.forEach((n, i) => track.add({ ...note, at: i * gap, from: hz(n) }));
  return track;
}

const effects: Record<Sfx, () => Track> = {
  join: () => new Track(0.5).add({ len: 0.18, from: 260, to: 720, wave: 'tri' }).add({ at: 0.14, len: 0.3, from: 880, wave: 'sine', decay: 6 }),
  leave: () => new Track(0.5).add({ len: 0.45, from: 600, to: 130, wave: 'tri' }),
  tick: () => new Track(0.09).add({ len: 0.08, from: 1900, to: 1500, wave: 'square', decay: 10, dull: 0.3 }),
  tock: () => new Track(0.09).add({ len: 0.08, from: 1250, to: 950, wave: 'square', decay: 10, dull: 0.3 }),
  timeup: () => new Track(0.9).add({ len: 0.8, from: 150, to: 130, wave: 'saw', decay: 1 }).add({ len: 0.8, from: 157, to: 134, wave: 'square', decay: 1 }),
  submit: () => new Track(0.3).add({ len: 0.09, from: 660, wave: 'tri' }).add({ at: 0.08, len: 0.2, from: 990, wave: 'tri' }),
  whoosh: () => new Track(0.5).add({ len: 0.48, wave: 'noise', attack: 0.2, decay: 3, dull: 0.82, vol: 1 }),
  pop: () => new Track(0.16).add({ len: 0.14, from: 300, to: 950, wave: 'sine', decay: 5, vol: 0.8 }),
  drumroll: () => {
    const t = new Track(2.4);
    for (let at = 0; at < 2; at += 0.052) t.add({ at, len: 0.1, wave: 'noise', dull: 0.55, decay: 7, vol: 0.2 + at * 0.28 });
    return t.add({ at: 2.05, len: 0.35, wave: 'noise', decay: 5, vol: 0.9 }).add({ at: 2.05, len: 0.3, from: 110, to: 50, vol: 0.9 });
  },
  stamp: () => new Track(0.55).add({ len: 0.3, from: 170, to: 42, vol: 1, decay: 5 }).add({ len: 0.1, wave: 'noise', dull: 0.5, decay: 8, vol: 0.8 })
    .add({ at: 0.14, len: 0.4, from: 190, to: 140, wave: 'saw', decay: 2, dull: 0.5, vol: 0.4 }),
  truth: () => melody(new Track(1.4), [72, 76, 79, 84], 0.09, { len: 0.8, wave: 'tri', decay: 5, vol: 0.4 }),
  fanfare: () => {
    const t = new Track(2.6);
    const beats: [number, number, number][] = [[0, 67, 0.16], [0.17, 67, 0.16], [0.34, 67, 0.16], [0.51, 72, 0.5], [1.02, 69, 0.3], [1.34, 72, 1.2]];
    for (const [at, n, len] of beats) for (const add of [0, 4, 7]) t.add({ at, len, from: hz(n + add), wave: 'saw', dull: 0.55, decay: 1.6, vol: 0.28, vibrato: 0.004 });
    return t.add({ at: 1.34, len: 1.2, wave: 'noise', dull: 0.1, decay: 5, vol: 0.22 });
  },
  fall: () => new Track(1.75).add({ len: 1.7, from: 1700, to: 240, wave: 'sine', decay: 0.3, vibrato: 0.012, vol: 0.5 }),
  piano: () => {
    const t = new Track(2.2).add({ len: 0.5, from: 120, to: 34, decay: 4, vol: 1 }).add({ len: 0.4, wave: 'noise', dull: 0.4, decay: 6, vol: 0.9 });
    [36, 37, 43, 48, 54, 61, 66, 73].forEach((n, i) => t.add({ at: 0.02 + i * 0.012, len: 2, from: hz(n), wave: 'tri', decay: 5, vol: 0.26 }));
    return t.add({ at: 1.1, len: 0.9, from: hz(96), wave: 'sine', decay: 7, vol: 0.3 });
  },
  start: () => melody(new Track(1), [60, 64, 67, 72, 76], 0.08, { len: 0.4, wave: 'square', dull: 0.5, decay: 5, vol: 0.4 }),
  good: () => new Track(0.4).add({ len: 0.1, from: hz(76), wave: 'square', dull: 0.5, vol: 0.4 }).add({ at: 0.09, len: 0.28, from: hz(83), wave: 'square', dull: 0.5, vol: 0.4 }),
  damage: () => new Track(0.7).add({ len: 0.6, from: 210, to: 45, wave: 'saw', dull: 0.5, decay: 4, vol: 0.8 }).add({ len: 0.4, wave: 'noise', dull: 0.7, decay: 5, vol: 1 }),
  alarm: () => {
    const t = new Track(1.3);
    for (let i = 0; i < 3; i++) t.add({ at: i * 0.42, len: 0.4, from: 520, to: 880, wave: 'square', dull: 0.6, decay: 0.6, vol: 0.45 });
    return t;
  },
  boom: () => new Track(1.9).add({ len: 1.8, wave: 'noise', dull: 0.93, decay: 4, vol: 3.4 }).add({ len: 1.1, from: 95, to: 24, decay: 3, vol: 1 }),
  warp: () => new Track(1.1).add({ len: 1, from: 70, to: 1300, wave: 'saw', dull: 0.7, decay: 1, attack: 0.1, vol: 0.6 }).add({ len: 1, wave: 'noise', dull: 0.8, attack: 0.5, decay: 1.5, vol: 0.6 }),
  levelup: () => melody(new Track(1.3), [67, 72, 76, 79, 84, 88], 0.1, { len: 0.5, wave: 'square', dull: 0.55, decay: 4, vol: 0.38 }),
  roar: () => new Track(1.7).add({ len: 1.6, from: 120, to: 48, wave: 'saw', dull: 0.72, attack: 0.12, decay: 1.6, vibrato: 0.12, vol: 1.6 })
    .add({ len: 1.5, from: 83, to: 40, wave: 'square', dull: 0.8, attack: 0.15, decay: 1.5, vibrato: 0.09, vol: 1.4 })
    .add({ len: 1.5, wave: 'noise', dull: 0.86, attack: 0.2, decay: 2.4, vol: 1.3 }),
  chomp: () => {
    const t = new Track(1.6);
    for (const at of [0, 0.32, 0.64]) t.add({ at, len: 0.12, wave: 'noise', dull: 0.35, decay: 6, vol: 0.9 }).add({ at, len: 0.16, from: 240, to: 80, wave: 'square', dull: 0.6, decay: 5, vol: 0.8 });
    return t.add({ at: 1.05, len: 0.45, from: 130, to: 70, wave: 'saw', dull: 0.75, decay: 1.5, vibrato: 0.2, vol: 1 });
  },
  ghost: () => new Track(1.7).add({ len: 0.85, from: 330, to: 690, attack: 0.2, decay: 0.6, vibrato: 0.03, vol: 0.5 })
    .add({ at: 0.75, len: 0.9, from: 690, to: 250, attack: 0.05, decay: 1.6, vibrato: 0.03, vol: 0.5 }),
  coin: () => new Track(0.6).add({ len: 0.09, from: hz(83), wave: 'square', dull: 0.4, decay: 3, vol: 0.4 }).add({ at: 0.08, len: 0.5, from: hz(88), wave: 'square', dull: 0.4, decay: 6, vol: 0.4 }),
  door: () => {
    const t = new Track(1.5);
    for (let at = 0; at < 0.95; at += 0.045) t.add({ at, len: 0.05, from: 260 + at * 190 + (Math.round(at / 0.045) % 3) * 35, wave: 'saw', dull: 0.6, decay: 5, vol: 0.5 });
    return t.add({ at: 1.05, len: 0.4, from: 110, to: 40, decay: 5, vol: 1 }).add({ at: 1.05, len: 0.15, wave: 'noise', dull: 0.7, decay: 6, vol: 1 });
  },
  card: () => new Track(0.25).add({ len: 0.12, wave: 'noise', attack: 0.03, dull: 0.35, decay: 4, vol: 0.6 }).add({ at: 0.11, len: 0.1, from: 320, to: 120, wave: 'tri', decay: 7, vol: 0.8 }),
  rattle: () => {
    const t = new Track(1.2);
    for (let i = 0; i < 16; i++) t.add({ at: i * 0.055 + (i % 3) * 0.012, len: 0.06, from: 900 + (i % 5) * 240, to: 500, wave: 'tri', decay: 7, vol: 0.4 }).add({ at: i * 0.055, len: 0.03, wave: 'noise', dull: 0.4, decay: 7, vol: 0.5 });
    return t.add({ at: 0.98, len: 0.18, from: 190, to: 70, decay: 6, vol: 1 });
  },
  shutter: () => new Track(0.35).add({ len: 0.05, wave: 'noise', dull: 0.2, decay: 7, vol: 0.9 }).add({ at: 0.13, len: 0.09, wave: 'noise', dull: 0.45, decay: 6, vol: 0.9 }).add({ at: 0.13, len: 0.08, from: 420, to: 180, wave: 'square', dull: 0.5, decay: 6, vol: 0.4 }),
  beep: () => new Track(0.18).add({ len: 0.15, from: 1050, wave: 'square', dull: 0.45, decay: 1.5, vol: 0.4 }),
  baa: () => new Track(0.95).add({ len: 0.85, from: 440, to: 330, wave: 'saw', dull: 0.72, attack: 0.05, decay: 1, vibrato: 0.09, vol: 1.2 }).add({ len: 0.85, from: 880, to: 640, wave: 'square', dull: 0.8, attack: 0.06, decay: 1.4, vibrato: 0.09, vol: 0.6 }),
  ding: () => new Track(1.1).add({ len: 1, from: hz(91), decay: 5, vol: 0.5 }).add({ len: 0.8, from: hz(103), decay: 7, vol: 0.2 }),
  paper: () => {
    const t = new Track(0.8);
    for (let i = 0; i < 9; i++) t.add({ at: i * 0.07 + (i % 3) * 0.015, len: 0.07 + (i % 4) * 0.03, wave: 'noise', dull: 0.1 + (i % 3) * 0.15, attack: 0.01, decay: 5, vol: 0.35 + (i % 2) * 0.3 });
    return t;
  },
  lift: () => new Track(1.5).add({ len: 0.9, from: hz(88), decay: 4, vol: 0.5 }).add({ at: 0.35, len: 1.1, from: hz(84), decay: 4, vol: 0.5 })
    .add({ at: 0.7, len: 0.7, wave: 'noise', dull: 0.88, attack: 0.25, decay: 2, vol: 1 }),
  overload: () => {
    const t = new Track(1.6);
    for (let i = 0; i < 4; i++) t.add({ at: i * 0.2, len: 0.14, from: 740, wave: 'square', dull: 0.5, decay: 1, vol: 0.4 });
    return t.add({ at: 0.8, len: 0.75, from: 190, to: 60, wave: 'saw', dull: 0.65, decay: 2, vibrato: 0.05, vol: 1 }).add({ at: 1.3, len: 0.3, wave: 'noise', dull: 0.75, decay: 5, vol: 1.6 });
  },
  organ: () => {
    const t = new Track(2.8);
    const chords: [number, number, number[]][] = [[0, 0.7, [48, 60, 63, 67]], [0.7, 0.7, [44, 60, 63, 68]], [1.4, 1.35, [43, 59, 62, 67]]];
    for (const [at, len, notes] of chords) for (const n of notes) t.add({ at, len, from: hz(n), attack: 0.05, decay: 0.5, vibrato: 0.004, vol: 0.24 }).add({ at, len, from: hz(n + 12), wave: 'tri', attack: 0.05, decay: 0.5, vol: 0.12 });
    return t;
  },
  chop: () => new Track(1.1).add({ len: 0.55, from: 500, to: 1500, wave: 'saw', dull: 0.75, attack: 0.1, decay: 1, vol: 0.4 }).add({ len: 0.55, wave: 'noise', dull: 0.4, attack: 0.3, decay: 1, vol: 0.35 })
    .add({ at: 0.55, len: 0.3, from: 160, to: 40, decay: 5, vol: 1 }).add({ at: 0.55, len: 0.12, wave: 'noise', dull: 0.4, decay: 6, vol: 1 }).add({ at: 0.85, len: 0.14, from: 210, to: 120, wave: 'tri', decay: 5, vol: 0.5 }),
  clang: () => {
    const t = new Track(1.1).add({ len: 0.05, wave: 'noise', dull: 0.1, decay: 6, vol: 0.8 });
    [523, 1187, 1931, 2760, 3410].forEach((from, i) => t.add({ len: 1 - i * 0.12, from, decay: 5 + i, vol: 0.34 - i * 0.05 }));
    return t;
  },
  trombone: () => {
    const t = new Track(2.1);
    [58, 57, 56].forEach((n, i) => t.add({ at: i * 0.36, len: 0.33, from: hz(n), wave: 'saw', dull: 0.72, attack: 0.03, decay: 1, vol: 0.9 }));
    return t.add({ at: 1.08, len: 0.95, from: hz(55), to: hz(53.5), wave: 'saw', dull: 0.72, attack: 0.03, decay: 1.2, vibrato: 0.03, vol: 0.9 });
  },
  applause: () => {
    const t = new Track(2.6);
    for (let i = 0; i < 260; i++) {
      const at = Math.random() * 2.4;
      const loud = Math.min(1, at / 0.3) * Math.min(1, (2.5 - at) / 1.3);
      t.add({ at, len: 0.03 + Math.random() * 0.03, wave: 'noise', dull: 0.15 + Math.random() * 0.45, attack: 0.001, decay: 7, vol: 0.55 * loud });
    }
    return t.add({ at: 0.5, len: 0.35, from: 900, to: 2100, decay: 1, attack: 0.05, vol: 0.13 });
  },
  boo: () => {
    const t = new Track(2);
    for (const [i, from] of [118, 131, 147, 163, 196].entries()) {
      t.add({ at: i * 0.05, len: 1.8 - i * 0.05, from, to: from * 0.8, wave: 'saw', dull: 0.86, attack: 0.25, decay: 1, vibrato: 0.012 + i * 0.003, vol: 0.75 });
    }
    return t;
  },
  tram: () => {
    const t = new Track(1.5);
    for (const at of [0, 0.32]) [1320, 2210, 3480].forEach((from, i) => t.add({ at, len: 1.1 - i * 0.25, from, decay: 5 + i * 2, vol: 0.42 - i * 0.12 }));
    return t;
  },
  crash: () => {
    const t = new Track(2).add({ len: 0.9, wave: 'noise', dull: 0.35, decay: 5, vol: 1 }).add({ len: 0.6, from: 130, to: 32, decay: 4, vol: 1 });
    [410, 977, 1630, 2390].forEach((from, i) => t.add({ at: 0.03 + i * 0.05, len: 0.8, from, wave: 'tri', decay: 6, vol: 0.26 }));
    for (let i = 0; i < 9; i++) t.add({ at: 0.55 + i * 0.11 + (i % 3) * 0.03, len: 0.09, from: 2600 + (i % 4) * 520, wave: 'tri', decay: 8, vol: 0.3 - i * 0.025 });
    return t;
  },
  slime: () => {
    const t = new Track(0.9);
    for (let i = 0; i < 6; i++) t.add({ at: i * 0.11, len: 0.16, from: 150 + (i % 3) * 60, to: 330 + (i % 2) * 120, dull: 0.3, attack: 0.03, decay: 3, vibrato: 0.09, vol: 0.45 });
    return t.add({ len: 0.8, wave: 'noise', dull: 0.93, attack: 0.15, decay: 2, vol: 1.3 });
  },
  whistle: () => {
    const t = new Track(1.9);
    for (const [at, len] of [[0, 0.35], [0.45, 1.3]]) {
      for (const from of [622, 740, 932]) t.add({ at, len, from: from * 0.97, to: from, wave: 'tri', attack: 0.05, decay: 0.7, vibrato: 0.006, vol: 0.28 });
      t.add({ at, len, wave: 'noise', dull: 0.6, attack: 0.05, decay: 1, vol: 0.25 });
    }
    return t;
  },
  punch: () => new Track(0.5).add({ len: 0.09, wave: 'noise', dull: 0.35, decay: 6, vol: 1 }).add({ len: 0.22, from: 240, to: 55, decay: 5, vol: 1 })
    .add({ at: 0.13, len: 0.3, from: 380, to: 760, wave: 'tri', decay: 3, vibrato: 0.12, vol: 0.28 }),
  robot: () => {
    const t = new Track(0.75);
    [540, 810, 405, 1080, 675].forEach((from, i) => t.add({ at: i * 0.12, len: 0.1, from, to: from * (i % 2 ? 1.25 : 0.85), wave: 'square', dull: 0.5, decay: 1.5, vol: 0.4 }));
    return t;
  },
  dice: () => {
    const t = new Track(1.1);
    [0, 0.09, 0.16, 0.27, 0.35, 0.47, 0.62, 0.82].forEach((at, i) => t.add({ at, len: 0.05, from: 1500 + (i % 3) * 420, to: 700, wave: 'tri', decay: 7, vol: 0.75 - i * 0.05 })
      .add({ at, len: 0.04, wave: 'noise', dull: 0.45, decay: 7, vol: 0.7 - i * 0.05 }));
    return t;
  },
  stomp: () => new Track(1.2).add({ len: 0.7, from: 88, to: 26, decay: 4, vol: 1.2 }).add({ len: 0.5, wave: 'noise', dull: 0.9, decay: 5, vol: 2.4 })
    .add({ at: 0.3, len: 0.5, wave: 'noise', dull: 0.5, attack: 0.05, decay: 5, vol: 0.2 }),
  splash: () => {
    const t = new Track(1).add({ len: 0.7, wave: 'noise', dull: 0.6, attack: 0.02, decay: 4, vol: 0.9 });
    for (let i = 0; i < 7; i++) t.add({ at: 0.18 + i * 0.09, len: 0.07, from: 500 + (i % 4) * 190, to: 1000 + (i % 3) * 260, decay: 4, vol: 0.32 - i * 0.025 });
    return t;
  },
  creak: () => {
    const t = new Track(1.5);
    for (let i = 0; i < 26; i++) t.add({ at: 0.02 + i * 0.045 + (i % 5) * 0.004, len: 0.05, from: 210 + i * 9 + (i % 3) * 14, wave: 'saw', dull: 0.55, decay: 3, vol: 0.2 + 0.35 * Math.sin((Math.PI * i) / 26) });
    return t;
  },
  sniff: () => {
    const t = new Track(1.5);
    [[0, 0.16], [0.24, 0.16], [0.48, 0.2], [0.86, 0.5]].forEach(([at, len], i) => t.add({ at, len, wave: 'noise', dull: 0.45, attack: len * 0.7, decay: 1, vol: 0.5 + i * 0.12 }));
    return t.add({ at: 0.9, len: 0.45, from: 90, to: 130, wave: 'saw', dull: 0.85, attack: 0.2, decay: 2, vol: 0.5 });
  },
  leak: () => {
    const t = new Track(1.8).add({ len: 0.4, from: 980, to: 610, wave: 'tri', decay: 6, vol: 0.7 }).add({ at: 0.08, len: 1.6, wave: 'noise', dull: 0.25, attack: 0.04, decay: 1.2, vol: 0.6 });
    for (let i = 0; i < 8; i++) t.add({ at: 0.5 + i * 0.15, len: 0.06, from: 700 + (i % 3) * 240, to: 1500, decay: 5, vol: 0.28 });
    return t;
  },
  storm: () => {
    const t = new Track(3).add({ len: 2.9, wave: 'noise', dull: 0.5, attack: 0.4, decay: 0.8, vol: 0.4 }).add({ at: 0.25, len: 0.12, wave: 'noise', dull: 0.2, decay: 6, vol: 1.2 });
    [0.3, 0.55, 0.95, 1.4].forEach((at, i) => t.add({ at, len: 1.4, wave: 'noise', dull: 0.96, decay: 3, vol: 4.6 - i }));
    return t;
  },
  scream: () => new Track(1.4).add({ len: 1.2, from: 640, to: 1180, wave: 'saw', dull: 0.6, attack: 0.05, decay: 1, vibrato: 0.05, vol: 0.6 })
    .add({ len: 1.2, from: 1290, to: 2350, wave: 'tri', attack: 0.05, decay: 1.2, vibrato: 0.05, vol: 0.4 }),
  lock: () => new Track(0.7).add({ len: 0.08, from: 900, to: 420, wave: 'square', dull: 0.5, decay: 5, vol: 0.6 }).add({ at: 0.16, len: 0.3, from: 180, to: 70, decay: 5, vol: 1 })
    .add({ at: 0.16, len: 0.14, wave: 'noise', dull: 0.6, decay: 6, vol: 1.1 }),
  till: () => {
    const t = new Track(1.5).add({ len: 0.09, wave: 'noise', dull: 0.4, decay: 6, vol: 0.9 }).add({ at: 0.1, len: 0.12, from: 210, to: 120, wave: 'square', dull: 0.6, decay: 5, vol: 0.7 });
    for (const n of [88, 95, 100]) t.add({ at: 0.2, len: 1.1, from: hz(n), decay: 5, vol: 0.34 });
    [0.34, 0.43, 0.5, 0.6].forEach((at, i) => t.add({ at, len: 0.12, from: 2300 + (i % 2) * 700, wave: 'tri', decay: 7, vol: 0.3 }));
    return t;
  },
  hammer: () => {
    const t = new Track(1.1);
    [0, 0.3].forEach((at, i) => t.add({ at, len: 0.22, from: 520, to: 190, wave: 'tri', decay: 8, vol: 0.9 + i * 0.3 }).add({ at, len: 0.07, wave: 'noise', dull: 0.45, decay: 8, vol: 0.8 })
      .add({ at, len: 0.4, from: 130, to: 80, decay: 7, vol: 0.7 }));
    return t;
  },
  latch: () => {
    const t = new Track(0.9);
    [0, 0.17].forEach((at) => t.add({ at, len: 0.05, from: 2600, to: 1500, wave: 'square', dull: 0.4, decay: 7, vol: 0.5 }).add({ at, len: 0.05, wave: 'noise', dull: 0.3, decay: 7, vol: 0.7 }));
    return t.add({ at: 0.34, len: 0.4, from: 260, to: 430, wave: 'saw', dull: 0.75, attack: 0.08, decay: 2, vibrato: 0.05, vol: 0.4 });
  },
  bang: () => new Track(1.1).add({ len: 0.07, wave: 'noise', dull: 0.1, decay: 4, vol: 1.2 }).add({ len: 0.45, from: 330, to: 48, wave: 'square', dull: 0.5, decay: 6, vol: 1 })
    .add({ at: 0.02, len: 0.9, wave: 'noise', dull: 0.86, decay: 5, vol: 2 }),
  click: () => new Track(0.35).add({ len: 0.04, from: 1700, to: 700, wave: 'square', dull: 0.35, decay: 6, vol: 0.7 }).add({ at: 0.09, len: 0.06, from: 900, to: 380, wave: 'square', dull: 0.45, decay: 7, vol: 0.6 }),
  pencil: () => {
    const t = new Track(1);
    [0, 0.17, 0.31, 0.5, 0.64].forEach((at, i) => t.add({ at, len: 0.13 + (i % 2) * 0.05, wave: 'noise', dull: 0.35 + (i % 2) * 0.2, attack: 0.03, decay: 1.6, vol: 0.6 })
      .add({ at, len: 0.13, from: 1900 + (i % 2) * 500, to: 2500 - (i % 2) * 500, wave: 'tri', attack: 0.03, decay: 2, vibrato: 0.2, vol: 0.09 }));
    return t;
  },
  crumple: () => {
    const t = new Track(1.2);
    for (let i = 0; i < 26; i++) {
      const at = (i / 26) ** 1.3 * 0.95;
      t.add({ at, len: 0.03 + (i % 4) * 0.018, wave: 'noise', dull: 0.1 + (i % 5) * 0.13, decay: 5, vol: 0.5 + ((i * 7) % 5) * 0.12 });
    }
    return t.add({ len: 1, wave: 'noise', dull: 0.7, attack: 0.1, decay: 1.5, vol: 0.5 });
  },
  sewing: () => {
    const t = new Track(1.7).add({ len: 1.5, from: 92, to: 128, wave: 'saw', dull: 0.8, attack: 0.12, decay: 0.5, vibrato: 0.04, vol: 0.5 });
    for (let i = 0, at = 0; at < 1.45; i++, at += 0.115 - Math.min(i, 8) * 0.007) {
      t.add({ at, len: 0.035, from: 1500, to: 520, wave: 'square', dull: 0.45, decay: 6, vol: 0.5 }).add({ at, len: 0.04, wave: 'noise', dull: 0.4, decay: 7, vol: 0.6 });
    }
    return t;
  },
  boing: () => new Track(1).add({ len: 0.9, from: 150, to: 430, wave: 'tri', decay: 3, vibrato: 0.28, vol: 0.9 }).add({ len: 0.5, from: 300, to: 860, wave: 'sine', decay: 5, vibrato: 0.28, vol: 0.35 }),
  buzzing: () => new Track(1.2).add({ len: 1.1, from: 196, to: 262, wave: 'saw', dull: 0.6, attack: 0.08, decay: 1, vibrato: 0.05, vol: 0.7 })
    .add({ len: 1.1, from: 203, to: 247, wave: 'saw', dull: 0.6, attack: 0.1, decay: 1, vibrato: 0.07, vol: 0.7 }),
  sizzle: () => {
    const t = new Track(1.3).add({ len: 1.2, wave: 'noise', dull: 0.15, attack: 0.02, decay: 3, vol: 0.45 });
    for (let i = 0; i < 14; i++) t.add({ at: 0.05 + i * 0.075 + (i % 3) * 0.02, len: 0.03, wave: 'noise', dull: 0.3, decay: 7, vol: 0.4 + (i % 4) * 0.12 });
    return t;
  },
  zap: () => {
    const t = new Track(0.9);
    for (let i = 0; i < 9; i++) t.add({ at: i * 0.075, len: 0.07, from: 120 + (i % 3) * 65, wave: 'saw', dull: 0.2, decay: 1, vol: 0.5 }).add({ at: i * 0.075, len: 0.06, wave: 'noise', dull: 0.05, decay: 3, vol: 0.35 });
    return t;
  },
  skid: () => new Track(0.6).add({ len: 0.36, from: 900, to: 1500, wave: 'saw', dull: 0.6, attack: 0.03, decay: 1, vibrato: 0.06, vol: 0.22 }).add({ len: 0.36, wave: 'noise', dull: 0.7, attack: 0.08, decay: 1.5, vol: 0.5 })
    .add({ at: 0.36, len: 0.2, from: 170, to: 60, decay: 5, vol: 1 }).add({ at: 0.36, len: 0.08, wave: 'noise', dull: 0.5, decay: 6, vol: 0.8 }),
  putt: () => new Track(0.3).add({ len: 0.05, wave: 'noise', dull: 0.3, decay: 8, vol: 0.6 }).add({ len: 0.16, from: 1250, to: 820, wave: 'tri', decay: 8, vol: 0.9 }).add({ len: 0.2, from: 300, to: 160, decay: 7, vol: 0.6 }),
  cup: () => {
    const t = new Track(1.3);
    [0, 0.1, 0.17, 0.22].forEach((at, i) => t.add({ at, len: 0.09, from: 760 - i * 60, to: 520, wave: 'tri', decay: 7, vol: 0.9 - i * 0.18 }).add({ at, len: 0.04, wave: 'noise', dull: 0.5, decay: 7, vol: 0.4 }));
    return melody(t, [0, 0, 0, 79, 84, 88], 0.11, { len: 0.4, wave: 'tri', decay: 5, vol: 0.3 });
  },
  static: () => {
    const t = new Track(0.55).add({ len: 0.5, wave: 'noise', dull: 0.1, attack: 0.01, decay: 2, vol: 0.35 });
    for (let i = 0; i < 5; i++) t.add({ at: i * 0.08, len: 0.05, from: 90 + (i % 3) * 700, wave: 'square', dull: 0.4, decay: 2, vol: 0.2 });
    return t;
  },
  build: () => new Track(0.6).add({ len: 0.16, from: 420, to: 170, wave: 'tri', decay: 7, vol: 0.9 }).add({ len: 0.05, wave: 'noise', dull: 0.4, decay: 7, vol: 0.7 })
    .add({ at: 0.17, len: 0.18, from: 520, to: 210, wave: 'tri', decay: 7, vol: 1 }).add({ at: 0.17, len: 0.05, wave: 'noise', dull: 0.4, decay: 7, vol: 0.8 }).add({ at: 0.3, len: 0.25, from: hz(84), decay: 6, vol: 0.2 }),
  nibble: () => new Track(0.08).add({ len: 0.07, from: 210, to: 420, wave: 'tri', decay: 5, vol: 0.45 }).add({ len: 0.03, wave: 'noise', dull: 0.5, decay: 7, vol: 0.3 }),
  slurp: () => new Track(0.75).add({ len: 0.5, from: 160, to: 1250, wave: 'saw', dull: 0.65, attack: 0.05, decay: 0.8, vibrato: 0.08, vol: 0.9 }).add({ len: 0.5, wave: 'noise', dull: 0.7, attack: 0.25, decay: 1, vol: 0.9 })
    .add({ at: 0.5, len: 0.2, from: 420, to: 90, decay: 5, vol: 1 }),
  meow: () => new Track(0.85).add({ len: 0.26, from: 480, to: 860, wave: 'saw', dull: 0.72, attack: 0.05, decay: 0.3, vibrato: 0.01, vol: 1 }).add({ at: 0.24, len: 0.56, from: 860, to: 430, wave: 'saw', dull: 0.74, attack: 0.01, decay: 1.8, vibrato: 0.02, vol: 1.2 }),
  hiss: () => new Track(1.4).add({ len: 0.6, wave: 'noise', attack: 0.04, dull: 0.05, decay: 2.2, vol: 0.7 }).add({ at: 0.1, len: 0.5, from: 700, to: 1150, wave: 'saw', dull: 0.6, attack: 0.04, decay: 1.2, vibrato: 0.09, vol: 0.8 })
    .add({ at: 0.55, len: 0.8, from: 420, to: 45, wave: 'saw', dull: 0.6, decay: 1.8, vol: 0.8 }),
  howl: () => new Track(2.6).add({ len: 0.7, from: 270, to: 590, wave: 'tri', attack: 0.12, decay: 0.2, vibrato: 0.01, vol: 0.55 })
    .add({ at: 0.66, len: 1.1, from: 590, to: 560, wave: 'tri', attack: 0.04, decay: 0.4, vibrato: 0.022, vol: 0.55 })
    .add({ at: 1.72, len: 0.85, from: 545, to: 230, wave: 'tri', attack: 0.04, decay: 1.8, vibrato: 0.02, vol: 0.42 })
    .add({ at: 0.3, len: 2.1, from: 1130, to: 1010, attack: 0.5, decay: 2, vibrato: 0.02, vol: 0.07 }),
  church: () => {
    const t = new Track(3.4);
    for (const at of [0, 1.15]) {
      for (const [ratio, vol, decay] of [[0.5, 0.35, 2.4], [1, 0.4, 3.2], [1.19, 0.25, 4], [1.5, 0.16, 5], [2, 0.24, 6], [2.74, 0.12, 8]]) t.add({ at, len: 2.2, from: 196 * ratio, decay, vol });
      t.add({ at, len: 0.05, wave: 'noise', dull: 0.4, decay: 7, vol: 0.4 });
    }
    return t;
  },
  heartbeat: () => {
    const t = new Track(2.7);
    for (const at of [0, 0.9, 1.8]) t.add({ at, len: 0.2, from: 98, to: 44, wave: 'tri', decay: 4, vol: 1 }).add({ at: at + 0.24, len: 0.24, from: 82, to: 38, wave: 'tri', decay: 4, vol: 0.75 });
    return t;
  },
  rooster: () => {
    const t = new Track(1.9);
    const cries: [number, number, number, number][] = [[0, 0.14, 520, 700], [0.18, 0.13, 680, 740], [0.35, 0.3, 760, 1010], [0.65, 1.05, 1010, 480]];
    for (const [at, len, from, to] of cries) t.add({ at, len, from, to, wave: 'saw', dull: 0.45, attack: 0.02, decay: 0.7, vibrato: 0.05, vol: 0.6 }).add({ at, len, from: from * 2, to: to * 2, wave: 'square', dull: 0.6, attack: 0.02, decay: 1, vibrato: 0.05, vol: 0.2 });
    return t;
  },
  siren: () => {
    const t = new Track(2.4);
    for (let i = 0; i < 4; i++) t.add({ at: i * 0.58, len: 0.57, from: i % 2 ? 494 : 660, wave: 'square', dull: 0.65, attack: 0.02, decay: 0.3, vol: 0.16 + (i < 2 ? i : 3 - i) * 0.2 });
    return t;
  },
};

interface Tune {
  bpm: number;
  chords: number[][];
  bass: number[];
  lead: (number | null)[];
  hats: boolean;
}

/** One bar per chord, eight eighth-notes per bar. `bass` holds chord-note indexes, `lead` runs over the whole loop. */
function song({ bpm, chords, bass, lead, hats }: Tune) {
  const eighth = 30 / bpm;
  const t = new Track(chords.length * 8 * eighth, true);
  chords.forEach((chord, bar) => {
    for (let i = 0; i < 8; i++) {
      const at = (bar * 8 + i) * eighth;
      if (bass[i] >= 0) t.add({ at, len: eighth * 1.2, from: hz(chord[bass[i]] - 24), wave: 'tri', decay: 3, vol: 0.5 });
      if (i % 4 === 2) for (const n of chord) t.add({ at, len: eighth * 0.8, from: hz(n), wave: 'square', dull: 0.7, decay: 5, vol: 0.12 });
      if (i % 4 === 0) t.add({ at, len: 0.12, from: 130, to: 45, decay: 5, vol: 0.45 });
      if (hats) t.add({ at, len: 0.04, wave: 'noise', decay: 8, vol: i % 2 ? 0.1 : 0.05 });
    }
  });
  lead.forEach((n, i) => {
    if (n) t.add({ at: i * eighth, len: eighth * 1.7, from: hz(n), wave: 'tri', decay: 4, vol: 0.24, vibrato: 0.006 });
  });
  return t;
}

const _ = null;
const tunes: Record<Exclude<Music, 'none'>, Tune> = {
  lobby: {
    bpm: 104, hats: true, bass: [0, -1, 2, -1, 0, 1, 2, -1],
    chords: [[60, 64, 67], [57, 60, 64], [62, 65, 69], [55, 59, 62], [60, 64, 67], [57, 60, 64], [65, 69, 72], [55, 59, 62]],
    lead: [76, _, 79, _, 76, 74, 72, _, 69, _, 72, _, 76, _, _, _, 74, _, 77, _, 74, 72, 69, _, 71, _, 74, _, 67, _, _, _,
      76, _, 79, _, 84, _, 79, _, 81, _, 79, 76, 72, _, _, _, 77, 76, 77, _, 81, _, 77, _, 79, _, 74, _, 71, _, _, _],
  },
  think: {
    bpm: 92, hats: false, bass: [0, -1, -1, 2, 0, -1, 1, -1],
    chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59], [57, 60, 64], [50, 53, 57], [53, 57, 60], [52, 56, 59]],
    lead: [69, _, _, 71, 72, _, _, _, _, _, 76, _, 75, _, 76, _, 72, _, _, _, 69, _, _, _, 68, _, 71, _, _, _, _, _,
      69, _, _, 71, 72, _, _, _, 74, _, 77, _, 76, _, 74, _, 72, _, 69, _, 65, _, _, _, 64, _, 68, _, 71, _, _, _],
  },
  ship: {
    bpm: 138, hats: true, bass: [0, 0, 2, 0, 1, 0, 2, 1],
    chords: [[62, 65, 69], [62, 65, 69], [58, 62, 65], [60, 64, 67], [62, 65, 69], [67, 70, 74], [58, 62, 65], [57, 61, 64]],
    lead: [74, _, 74, 77, _, 74, 81, _, 79, _, 77, _, 74, _, _, _, 74, _, 74, 77, _, 74, 82, _, 81, _, 79, _, 76, _, _, _,
      74, _, 74, 77, _, 74, 81, _, 82, _, 81, 79, 77, _, 79, _, 77, _, 74, _, 70, _, 74, _, 73, _, 76, _, 81, _, _, _],
  },
  spooky: {
    bpm: 84, hats: false, bass: [0, -1, 2, -1, 1, -1, 2, -1],
    chords: [[62, 65, 69], [62, 65, 69], [58, 62, 65], [57, 61, 64], [62, 65, 69], [55, 58, 62], [51, 55, 58], [57, 61, 64]],
    lead: [74, _, _, 73, 74, _, _, _, 77, _, _, 76, 77, _, _, _, 74, _, 70, _, 65, _, _, _, 69, _, 73, _, _, _, _, _,
      74, _, _, 73, 74, _, 81, _, 79, _, _, 77, 74, _, _, _, 75, _, 70, _, 67, _, _, _, 69, _, 67, _, 64, _, 61, _],
  },
  calm: {
    bpm: 70, hats: false, bass: [0, -1, -1, -1, 2, -1, -1, -1],
    chords: [[60, 64, 67], [57, 60, 64], [65, 69, 72], [55, 59, 62]],
    lead: [_, _, 79, _, _, _, 76, _, _, _, 72, _, _, _, _, _, _, _, 77, _, _, _, 81, _, _, _, 79, _, 74, _, _, _],
  },
  tense: {
    bpm: 126, hats: true, bass: [0, 0, 0, 1, 0, 0, 2, 1],
    chords: [[57, 60, 64], [57, 60, 64], [58, 62, 65], [56, 59, 64]],
    lead: [69, _, 69, _, 72, _, 69, _, 69, _, 69, _, 75, _, 74, _, 70, _, 70, _, 74, _, 70, _, 68, _, 71, _, 76, _, 75, _],
  },
  farm: {
    bpm: 116, hats: true, bass: [0, -1, 2, -1, 0, -1, 2, -1],
    chords: [[55, 59, 62], [60, 64, 67], [55, 59, 62], [62, 66, 69], [55, 59, 62], [60, 64, 67], [62, 66, 69], [55, 59, 62]],
    lead: [74, _, 74, 71, 74, _, 79, _, 76, _, 76, 72, 76, _, _, _, 74, _, 74, 71, 74, _, 71, _, 69, _, 71, 72, 69, _, _, _,
      74, _, 74, 71, 74, _, 79, _, 76, _, 79, 76, 72, _, _, _, 74, 72, 71, _, 69, _, 66, _, 67, _, 71, _, 67, _, _, _],
  },
  race: {
    bpm: 152, hats: true, bass: [0, 2, 1, 2, 0, 2, 1, 2],
    chords: [[60, 64, 67], [60, 64, 67], [65, 69, 72], [67, 71, 74], [57, 60, 64], [62, 65, 69], [55, 59, 62], [60, 64, 67]],
    lead: [79, 79, _, 79, _, 76, 79, _, 84, _, 79, _, 76, _, _, _, 81, 81, _, 81, _, 77, 81, _, 83, _, 79, _, 74, _, _, _,
      76, 76, _, 76, _, 72, 76, _, 77, _, 81, _, 77, _, 74, _, 79, _, 77, 76, 74, _, 71, _, 72, _, 76, _, 72, _, _, _],
  },
  west: {
    bpm: 112, hats: true, bass: [0, -1, 2, 2, 0, -1, 2, 2],
    chords: [[57, 60, 64], [57, 60, 64], [55, 59, 62], [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59], [57, 60, 64]],
    lead: [69, 76, 69, 76, 74, _, 72, _, 76, _, _, _, _, _, 69, 72, 74, _, 71, _, 67, _, 71, _, 69, _, _, _, _, _, _, _,
      72, 77, 72, 77, 76, _, 72, _, 74, _, 79, _, 74, _, 71, _, 68, _, 71, _, 76, _, 74, _, 69, _, _, _, _, _, _, _],
  },
  sneak: {
    bpm: 100, hats: false, bass: [0, -1, 2, -1, 0, -1, 1, -1],
    chords: [[55, 58, 62], [55, 58, 62], [51, 55, 58], [50, 54, 57], [55, 58, 62], [48, 51, 55], [50, 54, 57], [55, 58, 62]],
    lead: [67, _, 70, _, 73, 74, _, _, _, _, 73, _, 70, _, _, _, 67, _, 70, _, 75, 74, _, _, 72, _, 69, _, 66, _, _, _,
      67, _, 70, _, 73, 74, _, 79, _, _, 75, _, 72, _, _, _, 69, 70, 72, _, 66, _, 62, _, 67, _, _, _, _, _, _, _],
  },
  island: {
    bpm: 104, hats: true, bass: [0, -1, -1, 2, 0, -1, 1, -1],
    chords: [[60, 64, 67], [65, 69, 72], [60, 64, 67], [55, 59, 62], [57, 60, 64], [65, 69, 72], [55, 59, 62], [60, 64, 67]],
    lead: [76, _, 79, _, _, 76, 72, _, 77, _, 81, _, _, 77, _, _, 79, _, 76, _, _, 72, 76, _, 74, _, _, 71, 67, _, _, _,
      72, _, 76, _, _, 72, 69, _, 77, _, 76, _, _, 74, 72, _, 71, _, 74, _, _, 79, 77, _, 76, _, _, 72, _, _, _, _],
  },
  swing: {
    bpm: 122, hats: true, bass: [0, -1, 1, -1, 2, -1, 1, -1],
    chords: [[55, 58, 62, 65], [60, 64, 67, 70], [53, 57, 60, 64], [58, 62, 65, 69], [52, 55, 58, 62], [57, 61, 64, 67], [50, 53, 57, 60], [50, 54, 57, 60]],
    lead: [_, 74, _, 77, 74, _, 70, _, _, 72, _, 76, _, 79, _, _, _, 76, _, 72, 69, _, 72, _, 74, _, _, 70, _, _, _, _,
      _, 70, _, 74, 76, _, 74, _, 73, _, 76, _, 79, _, _, 76, 77, _, 74, _, 69, _, 72, _, 72, _, 69, _, 66, _, _, _],
  },
  lounge: {
    bpm: 88, hats: true, bass: [0, -1, -1, 2, -1, -1, 1, -1],
    chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65], [64, 67, 71, 74], [57, 61, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]],
    lead: [79, _, _, 76, _, 74, _, _, 72, _, _, _, 76, _, _, _, 77, _, _, 74, _, 72, _, _, 71, _, _, _, _, _, _, _,
      79, _, _, 83, _, 79, _, _, 76, _, _, 73, _, _, 76, _, 77, _, 81, _, _, 77, 74, _, 71, _, 74, _, 67, _, _, _],
  },
  studio: {
    bpm: 108, hats: true, bass: [0, -1, 2, -1, 1, -1, 2, -1],
    chords: [[60, 64, 67], [57, 60, 64], [65, 69, 72], [55, 59, 62], [60, 64, 67], [64, 67, 71], [65, 69, 72], [55, 59, 62]],
    lead: [72, _, 76, 79, _, 76, _, _, 81, _, 79, _, 76, _, _, _, 77, _, 81, _, 84, _, 81, _, 79, _, _, 74, _, _, _, _,
      72, _, 76, 79, _, 84, _, _, 83, _, 79, _, 76, _, _, _, 77, 79, 81, _, 77, _, 74, _, 71, _, 74, _, 72, _, _, _],
  },
  night: {
    bpm: 66, hats: false, bass: [0, -1, 2, -1, 1, -1, 2, -1],
    chords: [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59], [57, 60, 64], [58, 62, 65], [52, 56, 59], [57, 60, 64]],
    lead: [81, _, _, 76, _, 72, _, _, 77, _, _, 72, _, 69, _, _, 74, _, 77, _, 81, _, _, _, 80, _, _, _, 76, _, _, _,
      81, _, _, 84, _, 83, 81, _, 82, _, _, 77, _, 74, _, _, 80, _, 77, _, 74, _, 71, _, 69, _, _, _, _, _, _, _],
  },
  noir: {
    bpm: 82, hats: true, bass: [0, -1, 1, -1, 2, -1, 3, -1],
    chords: [[50, 53, 57, 60], [55, 58, 62, 65], [50, 53, 57, 60], [57, 61, 64, 67], [58, 62, 65, 69], [55, 58, 62, 65], [52, 55, 58, 62], [57, 61, 64, 67]],
    lead: [_, _, 69, _, 74, _, _, 77, 76, _, 74, _, 70, _, _, _, _, _, 69, _, 72, _, 74, _, 73, _, _, _, _, _, 69, _,
      77, _, _, 74, _, 72, 70, _, 74, _, 70, _, 67, _, _, _, _, 67, _, 70, _, 74, _, 76, 73, _, _, 70, 69, _, _, _],
  },
  mayhem: {
    bpm: 144, hats: true, bass: [0, 2, 1, 2, 0, 2, 1, 2],
    chords: [[60, 64, 67], [60, 64, 67], [67, 71, 74], [67, 71, 74], [65, 69, 72], [60, 64, 67], [62, 66, 69], [67, 71, 74]],
    lead: [72, _, 76, 77, 79, _, 76, _, 79, 78, 79, _, 84, _, _, _, 83, _, 79, _, 74, _, 79, _, 77, 76, 74, _, 71, _, _, _,
      81, _, 77, _, 84, _, 81, _, 79, 80, 79, 76, 72, _, _, _, 74, 76, 78, _, 81, _, 78, _, 79, _, 74, _, 67, _, _, _],
  },
};

// Noise is random, so making everything again changes files that sound the same.
const wanted = process.argv.slice(2);
const isWanted = ([name]: [string, unknown]) => !wanted.length || wanted.includes(name);

mkdirSync('public/audio/sfx', { recursive: true });
mkdirSync('public/audio/music', { recursive: true });
for (const [name, make] of Object.entries(effects).filter(isWanted)) {
  writeFileSync(`public/audio/sfx/${name}.mp3`, mp3(make().levelled(), RATE, 80));
}
for (const [name, tune] of Object.entries(tunes).filter(isWanted)) {
  writeFileSync(`public/audio/music/${name}.wav`, wav(song(tune).levelled(), RATE));
}
console.log(wanted.length ? wanted.join(' ') : `${Object.keys(effects).length} effects, ${Object.keys(tunes).length} music loops`);
