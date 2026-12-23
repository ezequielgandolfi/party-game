import type { ScorePhone, ScoresTv } from '../common/view.ts';

export interface AskView {
  /** The player that the question is about. */
  star: string;
  text: string;
  options: string[];
  number: number;
  of: number;
}

export interface KnowsTv extends ScoresTv {
  done: string[];
  ask?: AskView;
  /** Only during the reveal: who picked each option. */
  picks?: { id: string; option: number; sure: boolean; points: number }[];
  answer?: number;
  starPoints: number;
}

export interface KnowsPhone extends ScorePhone {
  /** The question about this player, to answer in secret. */
  own?: { text: string; options: string[]; number: number; of: number; answered?: number };
  ask?: AskView;
  mine: boolean;
  /** What this player really answered, when the question is about them. */
  truth?: number;
  picked?: number;
  sure: boolean;
  /** Whether "I am sure" is still unused. */
  canBeSure: boolean;
  points?: number;
}
