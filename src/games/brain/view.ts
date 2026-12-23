import type { ScorePhone, ScoresTv } from '../common/view.ts';

export type RoundKind = 'same' | 'flip';

export interface GroupView {
  id: number;
  texts: string[];
  members: string[];
  /** Enough players said that it's not an answer. */
  struck: boolean;
  points: number;
}

export interface BrainTv extends ScoresTv {
  round: number;
  rounds: number;
  kind: RoundKind;
  multiplier: number;
  text: string;
  done: string[];
  groups: GroupView[];
}

export interface BrainPhone extends ScorePhone {
  kind: RoundKind;
  text: string;
  submitted?: string;
  groups: (GroupView & { mine: boolean; objected: boolean })[];
  ready: boolean;
}
