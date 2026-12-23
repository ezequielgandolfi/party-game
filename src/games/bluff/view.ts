import type { OptionView, RevealView, ScorePhone, ScoresTv, VotePhone } from '../common/view.ts';

export interface BluffTv extends ScoresTv {
  round: number;
  rounds: number;
  multiplier: number;
  text: string;
  done: string[];
  options: OptionView[];
  reveal?: RevealView;
}

export interface BluffPhone extends ScorePhone, VotePhone {
  text: string;
}
