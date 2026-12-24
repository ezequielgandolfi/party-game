export const FIELDS = [
  { width: 6, height: 6, geese: 5 }, { width: 7, height: 7, geese: 8 }, { width: 8, height: 7, geese: 9 }, { width: 8, height: 7, geese: 11 }, { width: 8, height: 7, geese: 13 },
];
export const HEARTS = 3;
export const STEP_POINTS = 10;
export const BITE_POINTS = 30;
export const FIELD_POINTS = 50;

/** From 0 to 8, how many geese are around an open place. */
export const HIDDEN = -1;
export const SIGN = -2;
export const GOOSE = -3;
/** A goose that somebody stepped on. */
export const ANGRY = -4;

export interface GeeseField {
  stage: 'play' | 'cleared' | 'lost' | 'late';
  round: number;
  width: number;
  height: number;
  cells: number[];
  hearts: number;
  /** Geese without a sign. */
  left: number;
}

export interface GeeseTv extends GeeseField {
  seats: { id: string; score: number; steps: number; bites: number }[];
  bitten?: { n: number; who: string };
}

export interface GeesePhone extends GeeseField {
  score: number;
  /** The ms until this player may walk again. */
  locked: number;
}
