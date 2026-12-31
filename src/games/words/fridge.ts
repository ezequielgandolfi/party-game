import { pick, shuffle } from '../../server/random.ts';
import { isWord } from './dictionary.ts';
import {
  CELLS, CRITIC_LETTERS, CRITIC_POINTS, MANY, RACK, SIZE, STAINS, valueOf, VOWEL_POINTS, WILD,
  type FridgeView, type Placed, type Preview, type Stain, type Tile, type TrickId, type WordView,
} from './view.ts';

const COUNTS: Record<string, number> = {
  a: 7, b: 2, c: 3, d: 4, e: 9, f: 2, g: 3, h: 3, i: 7, j: 1, k: 2, l: 5, m: 3, n: 5, o: 7, p: 3, q: 1, r: 6, s: 5, t: 6,
  u: 4, v: 1, w: 2, x: 1, y: 2, z: 1, [WILD]: 2,
};
const VOWELS = 'aeiou';
export const isVowel = (letter: string) => VOWELS.includes(letter);

/** One quarter of the stains, as [row, column]. The other three are the same after a quarter turn. */
const QUARTER: Record<Stain, [number, number][]> = {
  ketchup: [[0, 9]],
  coffee: [[1, 1], [3, 6], [2, 11]],
  honey: [[0, 4], [3, 3], [5, 10]],
  jam: [[0, 1], [1, 7], [4, 8], [2, 8]],
};

export interface Magnet {
  letter: string;
  wild?: boolean;
}

/** A magnet of a rack, with its place. */
export interface Laid extends Placed {
  wild: boolean;
}

export const cellAt = (row: number, column: number) => row * SIZE + column;
const rowOf = (cell: number) => Math.floor(cell / SIZE);
const columnOf = (cell: number) => cell % SIZE;
/** The next cell to the right or below, or undefined at the edge. */
function step(cell: number, down: boolean, by: 1 | -1) {
  const at = (down ? rowOf(cell) : columnOf(cell)) + by;
  return at < 0 || at >= SIZE ? undefined : cell + by * (down ? SIZE : 1);
}

function firstStains() {
  const stains = new Map<number, Stain>();
  for (const [stain, places] of Object.entries(QUARTER) as [Stain, [number, number][]][]) {
    for (let [row, column] of places) {
      for (let turn = 0; turn < 4; turn++) {
        stains.set(cellAt(row, column), stain);
        [row, column] = [column, SIZE - 1 - row];
      }
    }
  }
  return stains;
}

/** The letters that nobody has. A new box opens when it's empty, so they never run out. */
export class Box {
  private tiles: Tile[] = [];
  private last = 0;

  private take(wanted: (letter: string) => boolean = () => true): Tile {
    const at = this.tiles.findIndex((t) => wanted(t.letter));
    if (at >= 0) return this.tiles.splice(at, 1)[0];
    const more = Object.entries(COUNTS).flatMap(([letter, count]) => Array.from({ length: count }, () => ({ id: ++this.last, letter })));
    this.tiles.push(...shuffle(more));
    return this.take(wanted);
  }

  wild = () => this.take((l) => l === WILD);

  /** Fills a rack. With new magnets, there are always at least 2 vowels and 2 other letters to work with. */
  fill(rack: Tile[], size = RACK): Tile[] {
    const kept = [...rack];
    const vowels = () => kept.filter((t) => isVowel(t.letter)).length;
    while (kept.length < size) {
      const left = size - kept.length;
      const others = kept.length - vowels();
      kept.push(vowels() < 2 && left <= 2 - vowels() ? this.take(isVowel) : others < 2 && left <= 2 - others ? this.take((l) => !isVowel(l)) : this.take());
    }
    return kept;
  }

  back(tiles: Tile[]) {
    this.tiles = shuffle([...this.tiles, ...tiles]);
  }
}

export class Fridge {
  magnets: (Magnet | undefined)[] = Array(CELLS).fill(undefined);
  stains = firstStains();
  cat: number[] = [];

  /** Norbert's own word goes in the middle, so that the first player has something to touch. */
  constructor(start: string) {
    const from = Math.floor((SIZE - start.length) / 2);
    [...start].forEach((letter, i) => this.put(cellAt((SIZE - 1) / 2, from + i), { letter }));
  }

  put(cell: number, magnet: Magnet) {
    this.magnets[cell] = magnet;
    this.stains.delete(cell);
  }

  free = (cell: number) => !this.magnets[cell] && !this.cat.includes(cell);

  touches(cell: number) {
    return [true, false].some((down) => ([1, -1] as const).some((by) => {
      const next = step(cell, down, by);
      return next !== undefined && !!this.magnets[next];
    }));
  }

  /** What this would give, or why it isn't possible. It changes nothing. */
  judge(placed: Laid[], trick?: TrickId): Preview {
    const none = (problem: string): Preview => ({ words: [], points: 0, problem });
    if (!placed.length) return none('Put some magnets on the fridge');
    const fresh = new Map(placed.map((p) => [p.cell, p]));
    if (fresh.size < placed.length || placed.some((p) => !this.free(p.cell))) return none('That place is taken');
    const rows = new Set(placed.map((p) => rowOf(p.cell)));
    const columns = new Set(placed.map((p) => columnOf(p.cell)));
    if (rows.size > 1 && columns.size > 1) return none('Keep them all in one line');

    const letterAt = (cell: number) => fresh.get(cell)?.letter ?? this.magnets[cell]?.letter;
    const run = (cell: number, down: boolean) => {
      let from = cell;
      for (let next = step(from, down, -1); next !== undefined && letterAt(next); next = step(from, down, -1)) from = next;
      const cells: number[] = [];
      for (let at: number | undefined = from; at !== undefined && letterAt(at); at = step(at, down, 1)) cells.push(at);
      return cells;
    };
    const down = columns.size === 1 && (rows.size > 1 || run(placed[0].cell, true).length > 1);
    const main = run(placed[0].cell, down);
    if (placed.some((p) => !main.includes(p.cell))) return none('There is a gap in your word');
    if (!placed.some((p) => this.touches(p.cell))) return none('Touch a word that is already there');

    const runs = [main, ...placed.map((p) => run(p.cell, !down))].filter((cells) => cells.length > 1);
    const words: WordView[] = runs.map((cells) => {
      let sum = 0;
      let times = 1;
      for (const cell of cells) {
        const own = fresh.get(cell);
        const isWild = (own ?? this.magnets[cell]!).wild;
        sum += valueOf(isWild ? WILD : letterAt(cell)!, trick);
        if (own) times *= STAINS[this.stains.get(cell)!]?.times ?? 1;
      }
      return { word: cells.map((cell) => letterAt(cell)).join(''), points: sum * times };
    });
    const wrong = words.filter((w) => !isWord(w.word)).map((w) => w.word.toUpperCase());
    let points = words.reduce((sum, w) => sum + w.points, 0) + (MANY[placed.length] ?? 0);
    for (const p of placed) points += (STAINS[this.stains.get(p.cell)!]?.plus ?? 0) + (trick === 'vowels' && isVowel(p.letter) ? VOWEL_POINTS : 0);
    if (trick === 'critic' && words.some((w) => w.word.length >= CRITIC_LETTERS)) points += CRITIC_POINTS;
    if (trick === 'happy') points *= 2;
    return { words, points, ...(wrong.length && { problem: `${wrong.join(' and ')} ${wrong.length > 1 ? 'are not words' : 'is not a word'}` }) };
  }

  /** The stains that are left get new places. */
  wipe() {
    const places = shuffle(this.magnets.flatMap((m, cell) => (m ? [] : [cell])));
    this.stains = new Map([...this.stains.values()].map((stain, i) => [places[i], stain]));
  }

  /** The cat takes four free places, next to a word if possible. Returns false if there is no room for it. */
  seatCat() {
    const spots = this.magnets.flatMap((_, cell) => {
      if (rowOf(cell) === SIZE - 1 || columnOf(cell) === SIZE - 1) return [];
      const cells = [cell, cell + 1, cell + SIZE, cell + SIZE + 1];
      return cells.some((c) => this.magnets[c]) ? [] : [cells];
    });
    const annoying = spots.filter((cells) => cells.some((c) => this.touches(c)));
    if (!spots.length) return false;
    this.cat = pick(annoying.length ? annoying : spots);
    return true;
  }

  view(): FridgeView {
    return {
      letters: this.magnets.map((m) => (m ? (m.wild ? m.letter.toUpperCase() : m.letter) : '.')).join(''),
      stains: this.magnets.map((_, cell) => this.stains.get(cell)?.[0] ?? '.').join(''),
      cat: this.cat,
    };
  }
}
