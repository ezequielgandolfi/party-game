import type { ScorePhone, ScoresTv } from '../common/view.ts';
import type { MinigameId } from './minigames.ts';

export type Gesture =
  | 'fast' | 'nothing' | 'moment' | 'calm' | 'right' | 'rub' | 'trace' | 'careful' | 'place' | 'flick' | 'hold' | 'spin' | 'move' | 'balance'
  | 'remember' | 'pump' | 'air';

/** `wrong` is for touching what nobody may touch. */
export type Result = 'win' | 'fail' | 'wrong';
export type IdeaStage = 'ready' | 'play' | 'result';

export interface Turn {
  kind: MinigameId;
  shout: string;
  gesture: Gesture;
  /** From 0 to `LEVELS - 1`. */
  level: number;
  /** How many wasps, taps, sharks... */
  n: number;
  /** From 0 to 1, the same for everybody. */
  seed: number;
}

export interface IdeaSeat {
  id: string;
  score: number;
  result?: Result;
  gained?: number;
  /** Which of the endings this player gets. */
  ending: number;
}

export interface IdeaTv {
  stage: IdeaStage;
  round: number;
  kind: MinigameId;
  shout: string;
  gesture: Gesture;
  level: number;
  faster: boolean;
  double: boolean;
  seats: IdeaSeat[];
}

export interface IdeaPhone extends Turn {
  stage: IdeaStage;
  round: number;
  ms: number;
  double: boolean;
  score: number;
  result?: Result;
  gained?: number;
  ending: number;
}

export interface Best {
  id: string;
  best: number;
  beaten: boolean;
  saved: number;
}

export interface IdeaFinalTv extends ScoresTv {
  bests: Best[];
}
export interface IdeaFinalPhone extends ScorePhone {
  best: Best;
  alone: boolean;
}

export const ROUNDS = 24;
export const ROUNDS_PER_LEVEL = 4;
export const LEVELS = ROUNDS / ROUNDS_PER_LEVEL;
export const DOUBLE_FROM = ROUNDS - 3;
/** For surviving where nobody can be faster, everybody gets half of the speed bonus. */
export const POINTS = { saved: 100, speed: 50, steady: 25, wrong: -50 };
