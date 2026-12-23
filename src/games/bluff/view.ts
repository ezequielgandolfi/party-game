export interface OptionView {
  id: number;
  text: string;
}

export interface RevealView extends OptionView {
  stage: 'picked' | 'answer';
  truth: boolean;
  pickers: string[];
  authors: string[];
  robot: boolean;
  points: number;
}

export interface ScoreView {
  id: string;
  score: number;
  gained: number;
}

export interface BluffTv {
  round: number;
  rounds: number;
  multiplier: number;
  text: string;
  done: string[];
  options: OptionView[];
  reveal?: RevealView;
  scores: ScoreView[];
  falling?: string;
  squashed?: string;
}

export interface BluffPhone {
  text: string;
  score: number;
  submitted?: string;
  options: (OptionView & { mine: boolean })[];
  voted?: number;
  rank: number;
  gained: number;
}
