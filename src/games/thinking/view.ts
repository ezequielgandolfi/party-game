import type { Answer, Question } from './things.ts';

export const FIRST_POINTS = 130;
export const QUESTION_COST = 10;
export const LEAST_POINTS = 20;
export const MISS_COST = 10;
export const LAST_POINTS = 20;

export interface Asked {
  q: Question;
  answer: Answer;
  /** Who asked it. */
  by: string;
}

export interface ThinkingSeat {
  id: string;
  score: number;
  solved: boolean;
  /** Has chosen in the last chance. */
  chose: boolean;
  misses: number;
  /** Once the round is over. */
  points?: number;
}

export interface ThinkingView {
  stage: 'start' | 'ask' | 'answer' | 'last' | 'reveal';
  round: number;
  rounds: number;
  asked: Asked[];
  most: number;
  asker?: string;
  seats: ThinkingSeat[];
  /** What Norbert was thinking of, at the end. */
  thing?: string;
}

export interface ThinkingPhone {
  stage: ThinkingView['stage'];
  round: number;
  asked: Asked[];
  asker?: string;
  /** Questions to choose from, for whoever asks. */
  offers?: Question[];
  solved: boolean;
  /** The last guess was wrong, so the next one has to wait for another answer. */
  missed?: string;
  /** What a right guess is worth now. */
  worth: number;
  /** The last chance. */
  options?: string[];
  choice?: string;
  thing?: string;
  points?: number;
}
