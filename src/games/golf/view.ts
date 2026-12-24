import type { Knock, Point } from './physics.ts';

export const HOLES_PLAYED = 9;
export const MOST_STROKES = 8;
/** For finishing at par, and for each stroke less or more. */
export const PAR_POINTS = 100;
export const UNDER_POINTS = 30;
export const OVER_POINTS = 20;
export const LEAST_POINTS = 10;
export const ACE_POINTS = 50;

export interface ShotView {
  /** Counts up, so a screen knows whether it already showed this one. */
  n: number;
  path: number[];
  knocks: { at: number; what: Knock }[];
}

export interface BallView {
  /** Where it is, or where it was before the shot that is rolling. */
  at: Point;
  strokes: number;
  shot?: ShotView;
  /** In the hole, or out of strokes. */
  done: boolean;
  holed: boolean;
  gained?: number;
}

interface HoleView {
  stage: 'play' | 'result';
  number: number;
  name: string;
  par: number;
  map: string[];
}

export interface GolfTv extends HoleView {
  balls: (BallView & { id: string; score: number })[];
}

export interface GolfPhone extends HoleView {
  ball: BallView;
  /** Which of the colours is this player's. */
  color: number;
}
