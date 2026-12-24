export const HOME_POINTS = 10;
export const TURN_POINTS = 5;
export const DONE_POINTS = 100;
export const FIRST_POINTS = 100;
/** Who finishes gets a point for each of these that is left on the clock. */
export const SECONDS_PER_POINT = 3;

export interface TableView {
  /** How many cards are face down, and the ones on top of them. */
  columns: { down: number; up: number[] }[];
  /** How many cards of each suit are home. */
  home: number[];
  stock: number;
  /** The last cards of the waste, the top one at the end. */
  waste: number[];
}

export interface SolitaireSeat extends TableView {
  id: string;
  state: 'playing' | 'done' | 'quit';
  points: number;
  first: boolean;
  /** Seconds it took to finish. */
  took?: number;
}

export interface SolitaireTv {
  stage: 'play' | 'over';
  seats: SolitaireSeat[];
  /** Somebody has finished, so the others have little time left. */
  rush: boolean;
}

export interface SolitairePhone {
  stage: 'play' | 'over';
  me: SolitaireSeat;
  canUndo: boolean;
  rush: boolean;
}
