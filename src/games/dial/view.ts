import type { ScorePhone, ScoresTv } from '../common/view.ts';

export interface PairView {
  left: string;
  right: string;
}

export interface NeedleView {
  id: string;
  at: number;
  points: number;
}

export interface CardView extends PairView {
  clue: string;
  giver: string;
  number: number;
  of: number;
}

export interface DialTv extends ScoresTv {
  done: string[];
  card?: CardView;
  /** Only during the reveal. */
  needles: NeedleView[];
  /** Only after the drum roll. */
  target?: number;
  giverPoints: number;
}

export interface DialPhone extends ScorePhone {
  /** The pair to write a clue for. */
  secret?: PairView & { target: number; number: number; of: number; submitted?: string };
  card?: CardView;
  mine: boolean;
  at?: number;
  locked: boolean;
  /** Points for this clue, once revealed. */
  points?: number;
}

/** The furthest from the target that still scores, with its points. */
export const BANDS = [
  { within: 5, points: 1000 },
  { within: 12, points: 600 },
  { within: 20, points: 300 },
] as const;
