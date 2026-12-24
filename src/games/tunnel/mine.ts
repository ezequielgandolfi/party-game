import { shuffle } from '../../server/random.ts';

export const COLS = 9;
export const ROWS = 5;
export const START = 2 * COLS;
/** Where something is buried. Only one is gold. */
export const GOALS = [COLS - 1, 3 * COLS - 1, 5 * COLS - 1];

/** The open sides of a piece of tunnel, as letters of `nesw`. With a `!`, it is blocked in the middle. */
export type Tile = string;
export type Trick = 'break' | 'fix' | 'map' | 'rock';
export type Kind = Tile | Trick;
export const TRICKS: Trick[] = ['break', 'fix', 'map', 'rock'];
export const isTrick = (kind: Kind): kind is Trick => TRICKS.includes(kind as Trick);

const SIDES = 'nesw';
const OTHER: Record<string, string> = { n: 's', e: 'w', s: 'n', w: 'e' };
export const isDead = (tile: Tile) => tile.includes('!');
/** Turned half around. */
export const turned = (tile: Tile): Tile => [...SIDES].filter((s) => tile.includes(OTHER[s])).join('') + (isDead(tile) ? '!' : '');

const next = (cell: number, side: string) => {
  const [x, y] = [cell % COLS, Math.floor(cell / COLS)];
  if (side === 'n') return y ? cell - COLS : -1;
  if (side === 's') return y < ROWS - 1 ? cell + COLS : -1;
  if (side === 'e') return x < COLS - 1 ? cell + 1 : -1;
  return x ? cell - 1 : -1;
};

/** One tile for each cell, or nothing. Buried things are not on it until somebody finds them. */
export type Mine = Tile[];
/** With these numbers of players the competition would win too often, so the first part is already there. */
const HEAD_START: Record<number, number> = { 3: 2, 5: 2, 7: 1, 10: 1 };
export const newMine = (players: number): Mine =>
  Array.from({ length: COLS * ROWS }, (_, i) => (i === START ? 'nesw' : i > START && i <= START + (HEAD_START[players] ?? 0) ? 'ew' : ''));

/** Which cells can be reached from the start, and what their open ends lead to. */
export function explore(mine: Mine) {
  const reached = new Set([START]);
  const ends = new Map<number, string[]>();
  for (const cell of reached) {
    if (isDead(mine[cell])) continue;
    for (const side of SIDES) {
      if (!mine[cell].includes(side)) continue;
      const to = next(cell, side);
      if (to < 0) continue;
      if (!mine[to]) ends.set(to, [...(ends.get(to) ?? []), OTHER[side]]);
      else if (mine[to].includes(OTHER[side])) reached.add(to);
    }
  }
  return { reached, ends };
}

export function fits(mine: Mine, tile: Tile, cell: number, { ends } = explore(mine)) {
  if (GOALS.includes(cell) || mine[cell] || !ends.get(cell)?.some((side) => tile.includes(side))) return false;
  return [...SIDES].every((side) => {
    const other = next(cell, side);
    return other < 0 || !mine[other] || mine[other].includes(OTHER[side]) === tile.includes(side);
  });
}

export interface Way {
  cell: number;
  /** As the card shows it, or turned. */
  tile: Tile;
}

export function waysToDig(mine: Mine, tile: Tile): Way[] {
  const known = explore(mine);
  return [...new Set([tile, turned(tile)])].flatMap((t) => [...known.ends.keys()].filter((cell) => fits(mine, t, cell, known)).map((cell) => ({ cell, tile: t })));
}

/** What rocks can fall on. */
export const loose = (mine: Mine) => mine.flatMap((tile, cell) => (tile && cell !== START && !GOALS.includes(cell) ? [cell] : []));

/** The goals that the tunnel just got to. */
export const foundIn = (mine: Mine) => [...explore(mine).ends.keys()].filter((cell) => GOALS.includes(cell));

const TILES: [Tile, number][] = [
  ['nesw', 6], ['new', 6], ['nes', 6], ['ne', 4], ['nw', 4], ['ew', 5], ['ns', 3],
  ['nesw!', 1], ['new!', 1], ['nes!', 1], ['ne!', 1], ['nw!', 1], ['ew!', 1], ['ns!', 1], ['w!', 1], ['n!', 1],
];
/** Few people have nobody to spare for repairs. */
const toolsFor = (players: number): [Trick, number][] => [['break', 5], ['fix', 6], ['map', 5], ['rock', players < 6 ? 2 : 3]];
const pack = (list: [Kind, number][]) => shuffle(list.flatMap(([kind, count]) => Array.from({ length: count }, () => kind)));

/** More players need more cards, but not in proportion, so a round never gets long. */
export function newDeck(players: number): Kind[] {
  const size = Math.min(58, 22 + players * 5);
  const tricks = Math.round(size * 0.3);
  const tiles = pack(TILES).slice(0, size - tricks);
  return shuffle([...tiles, ...pack(toolsFor(players)).slice(0, tricks)]);
}

export const handSize = (players: number) => (players <= 5 ? 5 : 4);

/** How many steps are left from here to a goal, through what is not dug yet. */
export function stepsTo(mine: Mine, goals: number[]) {
  const { ends } = explore(mine);
  const steps = new Map([...ends.keys()].map((cell) => [cell, 1]));
  for (const [cell, count] of steps) {
    if (goals.includes(cell)) return count;
    for (const side of SIDES) {
      const to = next(cell, side);
      if (to >= 0 && !mine[to] && !steps.has(to)) steps.set(to, count + 1);
    }
  }
  return 99;
}

/** How many are paid by the competition, out of one card more than there are players. */
const PAID: Record<number, number> = { 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
export const mostPaid = (players: number) => PAID[players];
export function dealRoles(players: number): boolean[] {
  return shuffle(Array.from({ length: players + 1 }, (_, i) => i < PAID[players])).slice(0, players);
}
