import type { Path, Pose } from './physics.ts';
import type { PieceId } from './pieces.ts';

/** How wide the platform is on each floor, in cm. */
export const PLATFORMS = [240, 205, 170];
export const JUNIOR_EXTRA = 40;
export const BROKEN_COST = 10;
export const HIGHEST_BONUS = 50;

export interface FallView extends Path {
  /** Counts up, so a screen knows whether it already showed this one. */
  n: number;
}

export interface LiftView {
  width: number;
  /** While something falls, how it was before that, with the new piece over it. */
  pile: Pose[];
  fall?: FallView;
  /** What to place now, and what comes after that. */
  load: PieceId[];
  height: number;
  broken: number;
  /** The doors are closed. */
  done: boolean;
  gained?: number;
}

interface FloorView {
  stage: 'stack' | 'ride' | 'result';
  floor: number;
}

export interface RemovalsTv extends FloorView {
  lifts: (LiftView & { id: string; score: number; best: boolean })[];
}

export interface RemovalsPhone extends FloorView {
  lift: LiftView;
}

/** What the TV gets while somebody aims: who, where, and how many quarter turns. */
export type Aim = [player: number, x: number, turn: number];
