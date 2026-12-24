import type { AccusationPhone, AccusationTv } from '../common/view.ts';
import type { Kind, Mine } from './mine.ts';

export const ROUNDS = 3;
/** Points for everybody honest when the gold is found, for the last piece of that tunnel, and for the paid ones when it is not. */
export const GOLD_POINTS = 3;
export const FINDER_POINTS = 1;
export const PAID_POINTS = 4;
/** For accusing somebody who is paid, and for being paid without a single vote. */
export const RIGHT_POINTS = 1;
export const HIDDEN_POINTS = 1;

export interface DiggerView {
  id: string;
  cards: number;
  stuck: boolean;
  /** Whose turn it is. */
  active: boolean;
}

export interface LastMove {
  /** Counts up. */
  n: number;
  by: string;
  what: 'dig' | 'break' | 'fix' | 'map' | 'rock' | 'discard';
  cell?: number;
  target?: string;
}

/** What everybody may know. */
export interface MineView {
  round: number;
  mine: Mine;
  /** Goals where only a stone was. */
  stones: number[];
  /** Where the gold is, once it's found. */
  found?: number;
  deck: number;
  diggers: DiggerView[];
  last?: LastMove;
  over: boolean;
}

export interface CardView {
  id: number;
  kind: Kind;
}

/** Only for one phone. */
export interface OwnView {
  paid: boolean;
  hand: CardView[];
  /** What the maps said about the goals. */
  known: { cell: number; gold: boolean }[];
}

export interface TunnelPhone extends MineView {
  me: OwnView;
}

export interface RolePhone {
  paid: boolean;
  ready: boolean;
}

export interface RoleTv {
  round: number;
  /** How many of the players can be paid at most. */
  most: number;
  ready: string[];
}

export interface VerdictTv {
  accusation: AccusationTv;
  won: boolean;
  /** Only after the votes are shown. */
  paid?: string[];
}

export interface VerdictPhone extends AccusationPhone {
  won: boolean;
  /** Only after the votes are shown. */
  paid?: string[];
}
