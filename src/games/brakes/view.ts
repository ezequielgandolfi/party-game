import type { Move, Puzzle } from './ice.ts';

/** How many moves the shortest route has in each round, and whether the goose is there. */
export const LEVELS: { moves: number; goose?: boolean }[] = [
  { moves: 3 }, { moves: 4 }, { moves: 3, goose: true }, { moves: 5 }, { moves: 4, goose: true }, { moves: 6 }, { moves: 5, goose: true }, { moves: 7 },
];
/** For the shortest route, and for each move more. Everything longer gets the last one. */
export const POINTS = [100, 70, 50, 30];
export const FIRST_POINTS = 30;
/** How long one slide takes in the replay on the TV. */
export const SLIDE_MS = 700;

export interface BrakesSeat {
  id: string;
  /** How many moves the best route of this player has. */
  best?: number;
  done: boolean;
  gained?: number;
  score: number;
}

export interface BrakesTv {
  stage: 'solve' | 'replay';
  round: number;
  place: string;
  puzzle: Puzzle;
  seats: BrakesSeat[];
  /** Who found the best route first. */
  first?: string;
  shortest?: Move[];
}

export interface BrakesPhone {
  stage: 'solve' | 'replay';
  round: number;
  puzzle: Puzzle;
  best?: number;
  /** Whether the best route is the shortest possible one. */
  perfect: boolean;
  done: boolean;
  gained?: number;
  shortest?: number;
}
