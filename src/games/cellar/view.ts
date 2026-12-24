import type { Dive, Mood, Weapon } from './deck.ts';

export const CELLARS = 2;

/** The last thing that happened to a player. `n` changes every time. */
export interface Deed {
  n: number;
  text: string;
  hearts: number;
}

export interface CellarSeat {
  id: string;
  health: number;
  most: number;
  weapon?: Weapon;
  depth: number;
  points: number;
  state: Dive['state'] | 'late';
  deed?: Deed;
  room: number[];
}

export interface CellarTv {
  stage: 'dive' | 'over';
  cellar: number;
  mood: Mood;
  seats: CellarSeat[];
}

export interface CellarPhone {
  stage: 'dive' | 'over';
  mood: Mood;
  me: CellarSeat;
  eaten: number;
  left: number;
  canRun: boolean;
}
