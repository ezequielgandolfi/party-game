import type { PodiumPhone, PodiumTv } from '../common/view.ts';

/** How the phone plays a challenge. */
export type Way =
  | 'pick' | 'target' | 'dodge' | 'swipe' | 'hold' | 'mash' | 'catch' | 'wait' | 'rub' | 'slide' | 'stop' | 'steer';

export interface Challenge {
  id: string;
  way: Way;
  /** What to do, in a few words. */
  text: string;
  /** Compared to the normal time. */
  pace: number;
  /** Shown above the arena, such as a sum. */
  puzzle?: string;
  /** For `pick`: `face:3`, `sad:3`, `ink:red:BLUE`, `art:bee` or plain text. */
  items?: string[];
  /** For `pick`: what to tap. Anything else is a mistake. */
  right?: number[];
  /** For `pick`: `right` only counts in that order. */
  ordered?: boolean;
  /** For `pick`: the items fly around. */
  moving?: boolean;
  /** For `pick`: shown for a moment before the items. */
  peek?: string;
  /** How many taps, or how many seconds. */
  n?: number;
  /** For `swipe`. */
  direction?: 'left' | 'right' | 'up' | 'down';
  /** From 0 to 1, different for each challenge. */
  seed: number;
}

export type Result = 'win' | 'fail';

export interface FiveSeat {
  id: string;
  lives: number;
  result?: Result;
  /** Wins in a row while out. Enough of them bring the player back, once. */
  streak?: number;
  back?: boolean;
}

export type FiveStage = 'ready' | 'play' | 'result';

export interface FiveTv {
  stage: FiveStage;
  round: number;
  speed: number;
  text: string;
  way: Way;
  seats: FiveSeat[];
  faster: boolean;
}

export interface FivePhone {
  stage: FiveStage;
  challenge: Challenge;
  ms: number;
  lives: number;
  result?: Result;
  streak?: number;
  /** Whether winning can still bring this player back. */
  canReturn: boolean;
}

export type FiveFinalTv = PodiumTv;
export type FiveFinalPhone = PodiumPhone;

export const LIVES = 3;
export const STREAK = 3;
