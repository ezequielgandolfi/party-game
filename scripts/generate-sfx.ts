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
};

mkdirSync('public/audio/sfx', { recursive: true });
mkdirSync('public/audio/music', { recursive: true });
for (const [name, make] of Object.entries(effects)) {
  writeFileSync(`public/audio/sfx/${name}.mp3`, mp3(make().levelled(), RATE, 80));
}
for (const [name, tune] of Object.entries(tunes)) {
  writeFileSync(`public/audio/music/${name}.wav`, wav(song(tune).levelled(), RATE));
}
console.log(`${Object.keys(effects).length} effects, ${Object.keys(tunes).length} music loops`);
