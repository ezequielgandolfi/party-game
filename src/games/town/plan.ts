import { shuffle } from '../../server/random.ts';

/** A town is a square of this many tiles. */
export const SIDE = 6;
/** Road, house, park, shop, factory and pond. */
export type Tile = 'r' | 'h' | 'p' | 's' | 'f' | 'w';
export const TILES: Tile[] = ['r', 'h', 'p', 's', 'f', 'w'];
/** One letter for each tile, and a dot for nothing. */
export type Town = string;
export const EMPTY: Town = '.'.repeat(SIDE * SIDE);

/** Two tiles that are built together. */
export type Pair = string;
/** Where the second half goes: right, down, left or up. */
export type Turn = 0 | 1 | 2 | 3;

const BAG: Record<Tile, number> = { r: 14, h: 12, p: 6, s: 6, f: 5, w: 5 };

/** Enough pairs for two to choose from in every turn. */
export function newPairs(): Pair[] {
  const halves = shuffle(TILES.flatMap((t) => Array.from({ length: BAG[t] }, () => t)));
  return Array.from({ length: halves.length / 2 }, (_, i) => halves[i * 2] + halves[i * 2 + 1]);
}

export function neighbours(cell: number) {
  const x = cell % SIDE;
  return [x < SIDE - 1 ? cell + 1 : -1, cell + SIDE, x ? cell - 1 : -1, cell - SIDE].filter((c) => c >= 0 && c < SIDE * SIDE);
}

/** The tile for the second half, or nothing if it would be outside. */
export function secondCell(cell: number, turn: Turn) {
  const x = cell % SIDE;
  const at = [x < SIDE - 1 ? cell + 1 : -1, cell + SIDE, x ? cell - 1 : -1, cell - SIDE][turn];
  return at >= 0 && at < SIDE * SIDE ? at : undefined;
}

export function build(town: Town, pair: Pair, cell: number, turn: Turn): Town | undefined {
  const other = secondCell(cell, turn);
  if (town[cell] !== '.' || other === undefined || town[other] !== '.') return undefined;
  const tiles = [...town];
  tiles[cell] = pair[0];
  tiles[other] = pair[1];
  return tiles.join('');
}

/** Every way to build a pair. */
export function waysToBuild(town: Town, pair: Pair) {
  const ways: { cell: number; turn: Turn; town: Town }[] = [];
  for (let cell = 0; cell < town.length; cell++) {
    for (const turn of [0, 1, 2, 3] as Turn[]) {
      const next = build(town, pair, cell, turn);
      if (next) ways.push({ cell, turn, town: next });
    }
  }
  return ways;
}

/** Groups of this tile that touch each other. */
export function groups(town: Town, tile: string) {
  const seen = new Set<number>();
  const found: number[][] = [];
  [...town].forEach((t, start) => {
    if (t !== tile || seen.has(start)) return;
    const group = [start];
    seen.add(start);
    for (const cell of group) {
      for (const next of neighbours(cell)) {
        if (town[next] !== tile || seen.has(next)) continue;
        seen.add(next);
        group.push(next);
      }
    }
    found.push(group);
  });
  return found;
}

const count = (town: Town, cell: number, tile: Tile) => neighbours(cell).filter((c) => town[c] === tile).length;

/** What a tile is worth where it is. Roads count together, in `worth`. */
export function tileWorth(town: Town, cell: number) {
  switch (town[cell]) {
    case 'h': return Math.max(0, (count(town, cell, 'r') ? 3 : 1) - 2 * count(town, cell, 'f'));
    case 's': return 2 * count(town, cell, 'h');
    case 'p': return new Set(neighbours(cell).map((c) => town[c]).filter((t) => t !== '.' && t !== 'p')).size;
    case 'f': return 4;
    case 'w': return 1 + count(town, cell, 'w');
    default: return 0;
  }
}

export const worth = (town: Town) =>
  [...town].reduce((sum, _, cell) => sum + tileWorth(town, cell), 0) + Math.max(0, ...groups(town, 'r').map((g) => g.length));
