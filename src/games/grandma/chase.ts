import { DISTRICTS, hopsFrom, stopAt, STOPS, steps, type District, type Hop, type Mode } from './town.ts';

/** What the family sees of a move. */
export type Ticket = Mode | 'black';
export type Trick = 'double' | 'black' | 'disguise';
export type Gadget = 'block' | 'biscuits' | 'neighbour' | 'bike' | 'strike';
export const GADGETS: Gadget[] = ['block', 'biscuits', 'neighbour', 'bike', 'strike'];

export interface Setup {
  turns: number;
  /** A dog, which the family leads in turns. */
  dog: boolean;
  tricks: Record<Trick, number>;
  /** For each person in the family. */
  gadgets: number;
}

export const SETUPS: Record<number, Setup> = {
  3: { turns: 9, dog: true, tricks: { double: 2, black: 2, disguise: 1 }, gadgets: 1 },
  4: { turns: 8, dog: true, tricks: { double: 2, black: 2, disguise: 2 }, gadgets: 1 },
  5: { turns: 11, dog: false, tricks: { double: 1, black: 1, disguise: 1 }, gadgets: 1 },
  6: { turns: 10, dog: false, tricks: { double: 2, black: 1, disguise: 1 }, gadgets: 1 },
};

export const SHOWN_EVERY = 3;
export const isShown = (turn: number, turns: number) => turn % SHOWN_EVERY === 0 && turn < turns;
export const BLOCK_TURNS = 3;

/** What everybody knows about the streets in one turn. */
export interface Streets {
  blocked: number[];
  biscuits: number[];
  strike: boolean;
}

/** Where Grandma can go. She is never locked in: then the barriers and the strike do not stop her. */
export function escapes(from: number, { blocked, strike }: Pick<Streets, 'blocked' | 'strike'>): Hop[] {
  const free = hopsFrom(from).filter(({ to, mode }) => !blocked.includes(to) && (!strike || mode === 'foot'));
  return free.length ? free : hopsFrom(from);
}

const onFoot = (from: number, far: number[]) => STOPS.map((s) => s.n).filter((n) => far.includes(steps(from, n)));
/** Where a bike goes: two stops further on foot. */
export const rides = (from: number) => onFoot(from, [2]);
export const runs = (dog: number) => onFoot(dog, [0, 1, 2]);

export interface Move {
  from: number;
  to: number;
  by: Mode | 'bike' | 'wait';
}

export const crosses = (moves: Move[], from: number, hop: Hop) =>
  moves.find((m) => m.from === hop.to && m.to === from && m.by === hop.mode);

/** What the family found out after a turn. */
export interface Clues {
  tickets: Ticket[];
  streets: Streets;
  moves?: Move[];
  eaten?: number[];
}

const fits = (ticket: Ticket, mode: Mode) => ticket === 'black' || ticket === mode;

/** Every stop where she may be now, if she was on one of `before` and left these clues. */
export function whereabouts(before: number[], { tickets, streets, moves = [], eaten }: Clues): number[] {
  const single = tickets.length === 1;
  let paths = before.map((n) => [n]);
  for (const ticket of tickets) {
    paths = paths.flatMap((path) => {
      const at = path[path.length - 1];
      return escapes(at, streets)
        .filter((hop) => fits(ticket, hop.mode) && !(single && crosses(moves, at, hop)))
        .map((hop) => [...path, hop.to]);
    });
  }
  if (eaten) paths = paths.filter((path) => String(crumbs(path, streets)) === String(eaten));
  const found = new Set(paths.map((path) => path[path.length - 1]));
  for (const m of moves) found.delete(m.to);
  return [...found].sort((a, b) => a - b);
}

/** The plates of biscuits on her way, in order. She cannot walk past one. */
export const crumbs = (path: number[], { biscuits }: Pick<Streets, 'biscuits'>) =>
  [...new Set(path.slice(1).filter((n) => biscuits.includes(n)))];

export const isDistrict = (value: unknown): value is District => typeof value === 'string' && Object.keys(DISTRICTS).includes(value);
export const lives = (n: number, district: District) => stopAt(n).district === district;
