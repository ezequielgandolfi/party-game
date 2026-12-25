/** What the boxes of every show are worth, from the least to the most. */
export const VALUES = [0, 1, 5, 10, 20, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 700, 850, 1000];
export const BOXES = VALUES.length;

export type Stage = 'choose' | 'open' | 'reveal' | 'offer' | 'answer' | 'end';

export interface BoxView {
  /** Whoever keeps this box. */
  owner?: string;
  /** Known once it's open. */
  value?: number;
  thing?: string;
}

export interface OfferSeat {
  id: string;
  score: number;
  box?: number;
  /** The offer that they took. */
  deal?: number;
  /** Has decided in this stage, but the others don't know what. */
  done: boolean;
  /** What this show gave them, once that's known. */
  won?: number;
}

export interface ShowView {
  stage: Stage;
  show: number;
  shows: number;
  /** Which offer this is, from 1. */
  round: number;
  boxes: BoxView[];
  seats: OfferSeat[];
  offer?: number;
  /** How many boxes are left to open before the next offer. */
  toOpen: number;
  /** The box that opens now, and who chose it. */
  now?: { box: number; by?: string };
}

export interface OfferPhone {
  stage: Stage;
  round: number;
  boxes: BoxView[];
  me: OfferSeat;
  /** How many boxes this player chooses now. */
  picks: number;
  picked: number[];
  offer?: number;
  /** The average of all closed boxes. Only juniors know that. */
  average?: number;
  /** Yes or no, in the offer stage. */
  answer?: boolean;
}
