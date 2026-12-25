/** What a word is worth after each clue. Without the right answer after the last one, it's lost. */
export const VALUES = [100, 80, 60, 40, 20];
export const MAX_CLUE = 16;
export const MAX_GUESS = 20;

export type Stage = 'clue' | 'guess' | 'show' | 'result';

export interface ClueView {
  /** Nothing if the time was up. */
  text?: string;
  /** Wrong answers, once everybody has guessed. */
  wrong: { id: string; text: string }[];
  /** Who knew it after this clue. */
  right: string[];
}

export interface WordSeat {
  id: string;
  score: number;
  gives: boolean;
  solved: boolean;
  done: boolean;
  gained: number;
}

export interface WordView {
  stage: Stage;
  round: number;
  rounds: number;
  clues: ClueView[];
  seats: WordSeat[];
  /** Whose turn it is to write a clue. */
  speaker?: string;
  secret?: string;
}

export interface WordPhone {
  stage: Stage;
  clues: string[];
  /** Which clue it is now, from 0. */
  turn: number;
  /** Only for those who give clues, or at the end. */
  secret?: string;
  gives: boolean;
  /** Has to write something now. */
  asked: boolean;
  speaker: string;
  canSwap: boolean;
  guess?: string;
  solved: boolean;
  gained: number;
}
