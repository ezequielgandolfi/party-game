import type { RouteMine, RouteTv } from '../common/shortest-view.ts';

/** How long the words are in each round, and how many letters the shortest way changes. */
export const LEVELS = [
  { letters: 3, steps: 3 }, { letters: 3, steps: 4 }, { letters: 4, steps: 3 }, { letters: 4, steps: 4 }, { letters: 4, steps: 5 }, { letters: 4, steps: 6 },
];
/** How long one word takes in the replay on the TV. */
export const WORD_MS = 800;

export interface LettersTv extends RouteTv<string> {
  from: string;
  to: string;
}

export interface LettersPhone extends RouteMine {
  round: number;
  from: string;
  to: string;
}
