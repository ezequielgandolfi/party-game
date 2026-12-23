import type { ScorePhone, ScoresTv } from '../common/view.ts';

export type AlibiStage = 'plot' | 'ask' | 'compare' | 'answer' | 'verdict';

export interface AskedView {
  question: string;
  by: string;
  /** In the order of the suspects. */
  answers?: [string, string];
  same?: boolean;
}

export interface AlibiTv extends ScoresTv {
  done: string[];
  stage: AlibiStage;
  number: number;
  of: number;
  crime: string;
  place: string;
  suspects: [string, string];
  asked: AskedView[];
  total: number;
  innocent?: boolean;
}

export interface AlibiPhone extends ScorePhone {
  role: 'suspect' | 'detective';
  crime: string;
  place: string;
  suspects: [string, string];
  /** What a detective can ask, and how many of them. */
  options: { id: string; text: string }[];
  picks: number;
  chosen: boolean;
  question?: string;
  answer?: string;
  answers?: [string, string];
  same?: boolean;
  points?: number;
}
