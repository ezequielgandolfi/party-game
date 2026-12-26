import type { ScorePhone, ScoresTv } from '../common/view.ts';
import type { Stroke } from '../../shared/drawing.ts';

export const SLOGAN_LENGTH = 40;
/** How many shirt colours and lettering styles there are. Their looks are in `src/client/lib/shirts.ts`. */
export const COLOR_COUNT = 6;
export const FONT_COUNT = 4;
export const MODEL_COUNT = 8;

export type Task = 'draw' | 'write' | 'mix';
export type RingStage = 'open' | 'show' | 'vote' | 'count' | 'judge' | 'result';
export type BoutKind = 'heat' | 'belt' | 'final';
export type Job = 'drew' | 'wrote' | 'made';

export interface ShirtView {
  strokes: Stroke[];
  text: string;
  color: number;
  font: number;
}

/** Player ids. Without one, it was Norbert. */
export interface CreditsView {
  drew?: string;
  wrote?: string;
  made?: string;
}

export interface FighterView {
  id: number;
  shirt: ShirtView;
  model: number;
  /** Fights won in this tournament. */
  streak: number;
  votes?: number;
  won?: boolean;
  /** Only for a champion. */
  credits?: CreditsView;
  /** What each of its makers earned with it. */
  points?: number;
}

export interface RingView {
  stage: RingStage;
  kind: BoutKind;
  number: number;
  of: number;
  fighters: FighterView[];
  voted: number;
  voters: number;
}

export interface ShirtsTv extends Partial<ScoresTv> {
  round: number;
  theme?: string;
  workers?: { id: string; count: number; done: boolean }[];
  /** How many of whatever they are making is expected from each. */
  of?: number;
  ring?: RingView;
  champion?: FighterView;
  /** How many of the three makers are known. */
  known?: number;
}

export interface Choice {
  /** Ids from the hand. */
  picture: number;
  slogan: number;
  color: number;
  font: number;
}

export interface HandView {
  pictures: { id: number; color: number; strokes: Stroke[] }[];
  slogans: { id: number; text: string }[];
  choice?: Choice;
}

export interface ShirtsPhone extends Partial<ScorePhone> {
  round: number;
  theme?: string;
  task?: Task;
  /** How many this player has finished, and how many are expected. */
  count: number;
  of: number;
  strokes?: Stroke[];
  color?: number;
  idea?: string;
  more?: boolean;
  slogans?: string[];
  suggestion?: { n: number; text: string };
  hand?: HandView;
  shirts?: ShirtView[];
  /** Whether this player may vote for these shirts. */
  judge?: boolean;
  voted?: number;
  /** What this player did for the shirt that the TV has just revealed. */
  jobs?: Job[];
  earned?: number;
}
