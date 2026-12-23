import type { BallotPhone, ScorePhone, ScoresTv } from '../common/view.ts';

export const MAX_LENGTH = 60;
/** The last round asks for more words. */
export const FINAL_LENGTH = 75;

export type FinalKind = 'letters' | 'three' | 'comic';

export interface Panel {
  who: 'cat' | 'dog' | 'granny' | 'robot' | 'dragon' | 'knight' | 'alien' | 'ghost';
  says: string;
}

export interface PromptView {
  text: string;
  final?: FinalKind;
  letters?: string;
  panels?: Panel[];
}

/** Two or three authors against each other with the rest as judges, or everybody at once with medals. */
export type BattleKind = 'duel' | 'group';
export type BattleStage = 'prompt' | 'answers' | 'vote' | 'count' | 'slam' | 'result';
export type Outcome = 'nobody' | 'tie' | 'slam' | 'landslide' | 'win' | 'robotWin' | 'robotLost';

export interface AnswerView {
  id: number;
  text: string;
  /** Who voted for it: everybody in a duel, and by medal in a group. Empty until the votes are counted. */
  gold: string[];
  silver: string[];
  /** The rest is hidden until the result. */
  author?: string;
  points?: number;
  borrowed?: boolean;
  won?: boolean;
}

export interface QuipTv extends ScoresTv {
  act: number;
  last: boolean;
  multiplier: number;
  kind: BattleKind;
  stage?: BattleStage;
  /** A duel's prompt stays secret while they write. */
  prompt?: PromptView;
  number: number;
  of: number;
  answers: AnswerView[];
  outcome?: Outcome;
  voters: string[];
  done: string[];
  /** How many answers each player has sent, and how many they have to. */
  sent: { id: string; count: number }[];
  each: number;
}

export interface QuipPhone extends ScorePhone, Partial<BallotPhone> {
  kind: BattleKind;
  prompt?: PromptView;
  number: number;
  of: number;
  maxlength: number;
  /** What this player wrote for these prompts. */
  written: { prompt: string; text: string; borrowed: boolean }[];
  /** Whether this player's answer is on the stage. */
  mine: boolean;
  points?: number;
  won?: boolean;
}
