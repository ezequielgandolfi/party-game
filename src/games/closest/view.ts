import type { ScorePhone, ScoresTv } from '../common/view.ts';

export type ClosestStage = 'guess' | 'bet' | 'drumroll' | 'answer';

export const CHIPS = 2;
export const MOST_DIGITS = 9;

export interface BoardGuess {
  value: number;
  /** Who guessed this number. */
  by: string[];
  /** Points for each chip on it, if it's the closest. */
  pays: number;
  /** One entry for each chip, only after the bets. */
  chips?: string[];
  closest?: boolean;
}

export interface ClosestTv extends ScoresTv {
  done: string[];
  stage: ClosestStage;
  number: number;
  of: number;
  text: string;
  unit?: string;
  board: BoardGuess[];
  answer?: number;
  won?: { id: string; points: number }[];
}

export interface ClosestPhone extends ScorePhone {
  text: string;
  unit?: string;
  guess?: number;
  board: Pick<BoardGuess, 'value' | 'by' | 'pays'>[];
  /** The number that each of this player's chips is on. */
  bets?: number[];
  answer?: number;
  points?: number;
}

export const showNumber = (value: number, unit?: string) =>
  unit === 'year' ? String(value) : value.toLocaleString('en-US');
export const withUnit = (value: number, unit?: string) =>
  `${showNumber(value, unit)}${unit && unit !== 'year' ? ` ${unit}` : ''}`;
