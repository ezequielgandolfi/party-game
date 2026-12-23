import type { ScorePhone, ScoresTv } from '../common/view.ts';

export interface GuessView {
  /** Counts all guesses, so that the TV knows which are new. */
  id: number;
  player: string;
  /** Missing when it was right. */
  text?: string;
  points?: number;
}

/** A template with the words chosen so far. Blanks are still in it, as `{thing}`. */
export type Draft = string;

export interface CluesTv extends ScoresTv {
  knower?: string;
  category?: string;
  turn: number;
  turns: number;
  sentences: string[];
  draft?: Draft;
  /** The latest guesses, oldest first. */
  guesses: GuessView[];
  found: { id: string; points: number }[];
  guessers: number;
  /** Only once the turn is over. */
  secret?: string;
  knowerPoints: number;
}

export interface CluesPhone extends ScorePhone {
  knower?: string;
  mine: boolean;
  /** For the knower, who picks one of these. */
  choices?: { text: string; category: string }[];
  /** For the knower, while building. */
  machine?: { secret: string; draft?: Draft; tiles: string[]; left: number };
  category?: string;
  /** The last wrong guess. */
  missed?: { text: string; count: number };
  /** Points for this turn, once the player has them. */
  points?: number;
}

export const MAX_SENTENCES = 10;
export const MAX_GUESS = 24;
