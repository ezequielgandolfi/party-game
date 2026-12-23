import type { Stroke } from '../../shared/drawing.ts';
import type { OptionView, RevealView, ScorePhone, ScoresTv, VotePhone } from '../common/view.ts';

export interface DoodleTv extends ScoresTv {
  drawing: number;
  drawings: number;
  multiplier: number;
  artist?: string;
  strokes: Stroke[];
  done: string[];
  options: OptionView[];
  reveal?: RevealView;
}

export interface DoodlePhone extends ScorePhone, VotePhone {
  /** Only what this player has to draw, or drew. */
  prompt?: string;
  strokes: Stroke[];
  finished: boolean;
}
