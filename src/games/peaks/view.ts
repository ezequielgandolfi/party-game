export const DEALS: { high: boolean }[] = [{ high: false }, { high: false }, { high: true }, { high: true }, { high: true }];
export const FIRST_POINTS = 30;
/** Only for cards that are free. The others are face down. */
export type Shown = (number | null)[];

export interface PeaksSeat {
  id: string;
  cards: Shown;
  gone: number[];
  top: number;
  /** How many cards the stock still has. */
  left: number;
  streak: number;
  /** In this deal, and in the whole game. */
  points: number;
  score: number;
  state: 'climbing' | 'stuck' | 'cleared';
  /** Whether this player cleared it before the others. */
  first: boolean;
}

export interface PeaksTv {
  stage: 'play' | 'over';
  round: number;
  high: boolean;
  seats: PeaksSeat[];
}

export interface PeaksPhone {
  stage: 'play' | 'over';
  round: number;
  high: boolean;
  me: PeaksSeat;
}
