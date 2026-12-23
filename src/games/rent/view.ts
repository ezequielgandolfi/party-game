import type { MonsterId } from './content.ts';

/** The faces of a die, in the order of the view. */
export const FACES = ['1', '2', '3', 'claw', 'heart', 'coin'] as const;
export const CLAW = 3;
export const HEART = 4;
export const COIN = 5;

/** Points that win. Two players collect them much faster. */
export const goalFor = (players: number) => (players === 2 ? 30 : 20);
/** With many players, everybody starts with some points, and there is also room in the suburbs. */
export const HEAD_START = 3;
export const MANY = 5;
export const HEALTH = 10;
export const DICE = 6;
export const ROLLS = 3;
/** Dice in the first turn after a knock-out. */
export const GROGGY_DICE = 4;
export const WAKE_HEALTH = 6;
/** Points that a knocked-out monster loses, and how many of them the attacker gets. */
export const DEPOSIT = 3;
export const REWARD = 2;
export const ENTER_POINTS = 1;
/** At the start of a turn in the city, and in the suburbs. */
export const RENT = [2, 1];
export const SWEEP = 2;
export const PLACES = ['the city', 'the suburbs'];

export type RentPhase =
  /** Rolls and keeps dice. */
  | 'roll'
  /** The last roll lands, and nothing else can be chosen. */
  | 'landed'
  /** Shows one thing that happened, in `event`. */
  | 'event'
  /** Whoever was hit in the city decides whether to leave. */
  | 'leave'
  | 'shop'
  | 'won';

export interface TenantView {
  id: string;
  monster: MonsterId;
  points: number;
  health: number;
  /** The most health this one can have. */
  full: number;
  coins: number;
  cards: string[];
  /** 0 is the city, 1 the suburbs, and nothing is outside. */
  place?: number;
  out: boolean;
}

export interface Change {
  points?: number;
  health?: number;
  coins?: number;
}

export type EventKind =
  | 'wake' | 'income' | 'points' | 'gather' | 'nothing' | 'roar' | 'hit' | 'saved' | 'out' | 'leave' | 'stay' | 'enter' | 'buy' | 'sweep';

export interface EventView {
  /** Different every time. */
  n: number;
  kind: EventKind;
  by: string;
  /** Whoever leaves, falls or is saved. */
  who?: string;
  card?: string;
  place?: number;
  changes: Record<string, Change>;
}

/** What the dice on the table would do now. */
export interface Tally {
  points: number;
  coins: number;
  heal: number;
  damage: number;
  hits: { id: string; damage: number }[];
  /** Would move into a free place. */
  enters: boolean;
}

export interface RentTv {
  phase: RentPhase;
  /** Whose turn it is. */
  turn: string;
  tenants: TenantView[];
  dice: { face: number; kept: boolean }[];
  /** How many times the dice were rolled this turn. `throws` counts all of the game. */
  rolled: number;
  rolls: number;
  throws: number;
  /** Dice that moved in the last roll. */
  moved: number[];
  tally?: Tally;
  event?: EventView;
  /** Who has to decide whether to leave, and who already did. */
  asked: string[];
  answered: string[];
  shop: string[];
  places: number;
  goal: number;
  /** All the damage of the game, for the state of the buildings. */
  ruin: number;
}

export interface RentPhone extends RentTv {
  chose?: 'leave' | 'stay';
  /** What each card in the shop costs this player. */
  prices: number[];
}

export interface PickTv {
  taken: { id: string; monster: MonsterId }[];
}

export interface PickPhone extends PickTv {
  mine?: MonsterId;
}

/** Sent with `ctx.stream`. */
export interface Fling {
  kind: 'tomato' | 'flower';
  by: string;
  at: string;
}
