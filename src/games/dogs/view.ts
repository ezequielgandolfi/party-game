import type { Level } from './levels.ts';

export const MEADOWS = 6;
export const HEARTS = 3;
export const MOST_STARS = 3;

/** What `Positions` says about a sheep. */
export const WOOL = { scared: 1, left: 2, walks: 4, home: 8, bad: 16 };
/** And about a dog. */
export const PAWS = { runs: 1, left: 2, swims: 4, barks: 8 };
/** x, y and flags for each sheep, and then x, y, flags and the x and y of its goal for each dog. */
export type Positions = number[];

export type Ground = Pick<Level, 'id' | 'name' | 'pen' | 'hedges' | 'ponds'>;

interface MeadowView {
  stage: 'ready' | 'play' | 'result';
  number: number;
  hearts: number;
  ground: Ground;
  /** With `stars`, 0 means that too few got home. */
  stars?: number;
}

export interface DogsTv extends MeadowView {
  sheep: number;
  need: number;
  home: number;
  /** Who each dog belongs to. */
  dogs: string[];
  at: Positions;
  collected: number;
}

export interface DogsPhone extends MeadowView {
  /** Which ones this player leads, and where they start. */
  dogs: { index: number; x: number; y: number }[];
  brought: number;
}

export interface DogsEnd {
  won: boolean;
  number: number;
  stars: number;
  /** For each dog owner, the most first. */
  team: { id: string; brought: number }[];
  /** Whoever has a new record of stars. */
  records: string[];
}
