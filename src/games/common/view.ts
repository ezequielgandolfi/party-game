export interface ScoreView {
  id: string;
  score: number;
  gained: number;
}

export interface ScoresTv {
  scores: ScoreView[];
  falling?: string;
  squashed?: string;
}

export interface ScorePhone {
  score: number;
  rank: number;
  gained: number;
}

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
  /** Points for someone who didn't vote, such as the artist of a drawing that was recognised. */
  bonus?: { id: string; points: number };
}

export interface VotePhone {
  submitted?: string;
  options: (OptionView & { mine: boolean })[];
  voted?: number;
}
