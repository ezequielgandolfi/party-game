import type { RouteMine, RouteTv } from '../common/shortest-view.ts';
import type { Move, Puzzle } from './ice.ts';

/** How many moves the shortest route has in each round, and whether the goose is there. */
export const LEVELS: { moves: number; goose?: boolean }[] = [
  { moves: 3 }, { moves: 4 }, { moves: 3, goose: true }, { moves: 5 }, { moves: 4, goose: true }, { moves: 6 }, { moves: 5, goose: true }, { moves: 7 },
];
/** How long one slide takes in the replay on the TV. */
export const SLIDE_MS = 700;

export interface BrakesTv extends RouteTv<Move> {
  place: string;
  puzzle: Puzzle;
}

export interface BrakesPhone extends RouteMine {
  round: number;
  puzzle: Puzzle;
}
