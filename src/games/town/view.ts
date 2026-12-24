import type { Pair, Town } from './plan.ts';

export const TURNS = 12;

export interface GoalView {
  who: string;
  text: string;
  /** For the first ones who do it, and for everybody later. */
  points: number[];
  /** Who has done it, the first ones first. */
  by: { id: string; points: number }[];
}

export interface TownSeat {
  id: string;
  name: string;
  town: Town;
  /** The tiles of the last turn. */
  fresh: number[];
  /** What the town is worth, without the goals. */
  worth: number;
  goals: number;
  done: boolean;
}

export interface TownTv {
  stage: 'build' | 'show';
  turn: number;
  offers: Pair[];
  goals: GoalView[];
  seats: TownSeat[];
}

export interface TownPhone {
  stage: 'build' | 'show';
  turn: number;
  offers: Pair[];
  goals: (GoalView & { mine?: number })[];
  me: TownSeat;
}
