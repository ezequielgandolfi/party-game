import type { Challenge, Result } from '../five/view.ts';
import type { BoardId } from './boards.ts';
import type { AwardId, FormatId, ItemId } from './content.ts';

export const PRICE = 15;
export const START_COINS = 10;
export const MOST_ITEMS = 3;
export const COINS = 3;
export const LOSS = 3;
export const NORBERT_TRAP = 4;
export const TRAP_PAYS = 5;
export const SLIP = 2;
export const STAKE = 5;
/** How far ahead a trap can go. */
export const TRAP_REACH = 8;
export const SIDES = 10;
/** The last rounds, where everything counts double. */
export const DOUBLE_ROUNDS = 2;
export const roundsFor = (players: number) => (players <= 4 ? 11 : players <= 6 ? 10 : 9);

export type NowKind =
  | 'round' | 'gift' | 'item' | 'roll' | 'walk' | 'trophy' | 'moved' | 'coins' | 'lose' | 'trap' | 'slip' | 'saved' | 'shop'
  | 'duel' | 'event' | 'wheel' | 'warp' | 'jump' | 'rest';

/** What the TV shows now. A new `n` means that something new happened. */
export interface Now {
  n: number;
  kind: NowKind;
  text: string;
  more?: string;
  who?: string;
  other?: string;
  /** Where pieces go, from the space where each was. */
  paths?: { id: string; path: number[] }[];
  /** The ms of each hop. */
  hop?: number;
  dice?: number[];
  coins?: { id: string; n: number }[];
  item?: ItemId;
  event?: string;
  /** Index in `WHEEL`. */
  wheel?: number;
}

export interface BoardSeat {
  id: string;
  at: number;
  coins: number;
  trophies: number;
  items: ItemId[];
  /** Rolled, or chose, in the steps where everybody does. */
  done?: boolean;
}

export interface Laid {
  at: number;
  by: string;
}

export interface BoardState {
  board: BoardId;
  round: number;
  rounds: number;
  double: boolean;
  seats: BoardSeat[];
  /** The space with the trophy. */
  trophy: number;
  bananas: Laid[];
  traps: Laid[];
}

export interface BoardTv extends BoardState {
  step: 'show' | 'roll' | 'choose';
  mode: NowKind | 'roll' | 'choose';
  now?: Now;
  /** Who has something to choose, and where. */
  choosing?: { id: string; what: Choice['kind'] }[];
}

export type Choice =
  | { kind: 'shop'; offers: ItemId[]; picked?: ItemId | 'nothing' }
  | { kind: 'duel'; stake: number; rivals: string[]; picked?: string }
  | { kind: 'trap'; places: number[]; picked?: number };

export interface Plan {
  item?: ItemId;
  target?: string;
  /** For the remote control. */
  number?: number;
  way?: number;
  dice?: number[];
}

export interface BoardPhone extends BoardState {
  step: 'show' | 'roll' | 'choose';
  /** What this player can do now. */
  mode: 'wait' | 'plan' | 'rolled' | Choice['kind'];
  plan: Plan;
  choice?: Choice;
  text?: string;
}

export type Stage = 'title' | 'bet' | 'ready' | 'play' | 'race' | 'result' | 'done';

export interface ContestSeat {
  id: string;
  wins: number;
  result?: Result;
  /** Seconds that this player needed. */
  time?: number;
  out?: boolean;
  /** For the team formats. */
  side?: 'a' | 'b';
  bet?: number;
  /** Whether the bet was made, while it is still a secret. */
  ready?: boolean;
  place?: number;
  /** At the end: whether this player, or this side, was the best. */
  won?: boolean;
  /** For the race, from 0 to 1. */
  progress: number;
  gained?: number;
}

export interface Duel {
  by: string;
  rival: string;
  stake: number;
  /** Nobody pays after a tie. */
  winner?: string;
}

export interface ContestTv {
  kind: FormatId;
  stage: Stage;
  /** Which challenge this is, from 1. */
  game: number;
  games: number;
  text: string;
  double: boolean;
  seats: ContestSeat[];
  duels: Duel[];
  averages?: { a: number; b: number };
  verdict?: string;
}

export interface ContestPhone {
  format: FormatId;
  mode: 'act' | 'wait';
  stage: Stage;
  challenge?: Challenge;
  ms: number;
  /** For the race: all of them, and how many are done and won. */
  race?: { list: Challenge[]; at: number; goal: number };
  me: ContestSeat;
  bets?: number[];
  coins: number;
}

export interface AwardsTv {
  seats: { id: string; coins: number; trophies: number }[];
  award: AwardId;
  winner?: string;
  which: number;
}

export interface AwardsPhone {
  award: AwardId;
  mine: boolean;
  shown: boolean;
}
