/** The bathtub is a square of this many squares. Columns have letters, and rows have numbers. */
export const SIZE = 8;
export const SQUARES = SIZE * SIZE;

/** In the order of every `Layout`. */
export const TOYS = [
  { id: 'croc', name: 'Crocodile', length: 4 },
  { id: 'boat', name: 'Boat', length: 3 },
  { id: 'sub', name: 'Submarine', length: 3 },
  { id: 'duck', name: 'Rubber duck', length: 2 },
] as const;

export interface Place {
  x: number;
  y: number;
  across: boolean;
}
export type Layout = Place[];

export const HIT_POINTS = 10;
export const SINK_POINTS = 30;
export const FLOAT_POINTS = 20;

export const nameOfSquare = (square: number) => `${'ABCDEFGH'[square % SIZE]}${Math.floor(square / SIZE) + 1}`;

export interface TubView {
  id: string;
  /** One letter per square: `.` is unknown, `o` is only water, and `x` is a hit. */
  squares: string;
  sunk: { toy: number; place: Place }[];
  score: number;
}

export interface Shot {
  /** Counts all shots of the game, so that each one is shown once. */
  n: number;
  by: string;
  squares: number[];
  big: boolean;
}

export type Stage = 'aim' | 'fire' | 'after';

export interface SeaView {
  stage: Stage;
  round: number;
  tubs: TubView[];
  /** Who has already aimed. */
  done: string[];
  shot?: Shot;
}

export interface HideView {
  done: string[];
}

export interface HidePhone {
  layout: Layout;
  ready: boolean;
}

export interface SeaPhone {
  stage: Stage;
  round: number;
  mine: TubView;
  layout: Layout;
  others: TubView[];
  /** How many squares to aim at in every round. */
  shots: number;
  bigLeft: boolean;
  aims: number[];
  done: boolean;
  /** Points in this round. */
  gained: number;
}
