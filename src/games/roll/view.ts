import type { Climb } from './ladders.ts';

/** Who climbs against somebody who plays alone. */
export const NORBERT = 'norbert';
export const LADDER_POINTS = 100;
export const STEP_POINTS = 5;
export const WIN_POINTS = 200;

export interface RollSeat {
  id: string;
  safe: Climb;
  ladders: number;
}

export interface RollView {
  stage: 'roll' | 'choose' | 'decide' | 'fall' | 'safe' | 'won';
  /** Counts up with every roll. */
  rolls: number;
  who: string;
  dice: number[];
  choices: number[][];
  picked?: number[];
  /** The climbers of this turn, as ladder and height. */
  now: [ladder: number, height: number][];
  owners: (string | null)[];
  /** How many ladders win. */
  goal: number;
  seats: RollSeat[];
}

export interface RollPhone extends RollView {
  mine: boolean;
}
