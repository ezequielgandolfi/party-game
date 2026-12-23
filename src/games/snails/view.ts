export const SNAILS = ['Rocket', 'Brenda', 'Kevin', 'Duchess', 'Pickle'];

/** Spaces of the garden path. The finish line is right behind the last one. */
export const TRACK = 17;
/** What a ticket pays, for whoever takes it first, second and third. Then it is sold out. */
export const PRICES = [5, 3, 2];
/** What a ticket pays when its snail is second at the end of the leg. */
export const SECOND = 1;
export const WRONG = 1;
/** What a race bet pays, by the leg in which it was made. The last number is for all later legs. */
export const RACE_PAYS = [8, 6, 4, 3, 2];
export const ENVELOPES = 3;
export const PIECE_PAYS = 2;
export const WAIT_PAYS = 1;
export const RACES = 2;
export const START_COINS = 3;

/** How long a snail needs for one space. */
export const CRAWL_MS = 620;

export const coins = (n: number) => `${n} coin${n === 1 ? '' : 's'}`;

export type PieceKind = 'lettuce' | 'salt';
export interface Piece {
  kind: PieceKind;
  space: number;
  /** Id of the player who gets the coins. */
  by: string;
}

export interface Ticket {
  snail: number;
  pays: number;
  /** What it was worth, once the leg is over. */
  won?: number;
}

export interface RaceBet {
  snail: number;
  on: 'first' | 'last';
  pays: number;
}

export type Choice =
  | { do: 'ticket'; snail: number }
  | { do: 'race'; snail: number; on: RaceBet['on'] }
  | { do: 'garden'; kind: PieceKind; space: number }
  | { do: 'wait' };

/** Where garden stuff can go: ahead of the last snail, on an empty space, and not next to other garden stuff. */
export function freeSpaces(track: number[][], pieces: Piece[]) {
  const last = track.findIndex((stack) => stack.length);
  return Array.from({ length: TRACK }, (_, i) => i + 1)
    .filter((n) => n > last && !track[n].length && !pieces.some((p) => Math.abs(p.space - n) < 2));
}

export type SnailsPhase = 'choose' | 'choices' | 'draw' | 'drawn' | 'crawl' | 'garden' | 'over' | 'pay';

export interface MoveView {
  snail: number;
  steps: number;
  riders: number[];
  /** Snails that were ahead before this move, and are not any more. */
  passed: number[];
  /** The snail right under it now. */
  under?: number;
}

export interface SnailRow {
  id: string;
  coins: number;
  ready: boolean;
  /** What this player did in this turn, once everybody has chosen. A race bet stays secret. */
  did?: Choice['do'] | 'late';
  tickets: Ticket[];
  /** Race bets made so far. */
  sealed: number;
  /** Coins from the tickets, when the leg is over, or from somebody who landed on their garden stuff. */
  gained?: number;
}

export interface SnailsTv {
  phase: SnailsPhase;
  race: number;
  leg: number;
  track: number[][];
  /** Snails that still have to crawl in this leg. */
  waiting: number[];
  /** For each snail, how many tickets are gone. */
  sold: number[];
  racePays: number;
  pieces: Piece[];
  rows: SnailRow[];
  now?: MoveView;
  /** The garden stuff that somebody just landed on. */
  hit?: Piece;
}

export interface EnvelopeView {
  bet?: RaceBet;
  won?: number;
}

export interface FinishTv {
  race: number;
  first: number;
  last: number;
  rows: { id: string; coins: number; envelopes: EnvelopeView[] }[];
  /** The envelope that was opened just now. */
  open?: { id: string; index: number };
  opened: number;
  of: number;
}

export interface SnailsPhone {
  phase: SnailsPhase | 'finish';
  race: number;
  leg: number;
  track: number[][];
  waiting: number[];
  sold: number[];
  racePays: number;
  pieces: Piece[];
  coins: number;
  tickets: Ticket[];
  bets: RaceBet[];
  chosen?: Choice;
  late: boolean;
  /** Coins from the tickets of this leg. */
  gained?: number;
  first?: number;
  last?: number;
}
