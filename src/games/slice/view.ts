import type { Point } from './cut.ts';

/** Two toppings with the same colour are never on the same cake. */
export const TOPPINGS: Record<string, { name: string; colour: string }> = {
  strawberry: { name: 'Strawberries', colour: 'red' },
  chilli: { name: 'Chillies', colour: 'red' },
  tomato: { name: 'Tomatoes', colour: 'red' },
  lemon: { name: 'Lemons', colour: 'yellow' },
  cheese: { name: 'Cheese', colour: 'yellow' },
  banana: { name: 'Bananas', colour: 'yellow' },
  pickle: { name: 'Pickles', colour: 'green' },
  broccoli: { name: 'Broccoli', colour: 'green' },
  gummy: { name: 'Gummy bears', colour: 'green' },
  egg: { name: 'Fried eggs', colour: 'white' },
  tooth: { name: 'Teeth', colour: 'white' },
  eye: { name: 'Eyeballs', colour: 'white' },
  sock: { name: 'Socks', colour: 'blue' },
  sardine: { name: 'Sardines', colour: 'blue' },
  button: { name: 'Buttons', colour: 'blue' },
  pretzel: { name: 'Pretzels', colour: 'brown' },
  mushroom: { name: 'Mushrooms', colour: 'brown' },
  snail: { name: 'Snails', colour: 'brown' },
  olive: { name: 'Olives', colour: 'dark' },
  grapes: { name: 'Grapes', colour: 'dark' },
  onion: { name: 'Onion rings', colour: 'dark' },
  shrimp: { name: 'Shrimps', colour: 'pink' },
  doughnut: { name: 'Doughnuts', colour: 'pink' },
  ham: { name: 'Ham', colour: 'pink' },
};

/** What a whole topping is worth, from the favourite to the hated one. */
export const VALUES = [10, 6, 3, 0, -5];
export const GUESS_POINTS = 20;

export interface Spot {
  /** Which of the 5 toppings. */
  kind: number;
  x: number;
  y: number;
  turn: number;
}

export interface Cake {
  name: string;
  shape: Point[];
  icing: string;
  spots: Spot[];
}

export interface PieceView {
  shape: Point[];
  /** The toppings that are on it, at least partly. */
  spots: number[];
  owner?: string;
}

export type Stage = 'cut' | 'choose' | 'eat';

export interface CakeView {
  stage: Stage;
  round: number;
  rounds: number;
  cake: Cake;
  toppings: string[];
  pieces: PieceView[];
  /** How many pieces the cake needs. */
  slices: number;
  /** The one who cuts, and gets the last piece. */
  cutter: string;
  /** The one who decides now. */
  active?: string;
}

export interface SliceSeat {
  id: string;
  score: number;
  /** In which order they choose, from 1. The cutter is the last one. */
  turn: number;
  gained?: number;
}

export type SliceView = CakeView & { seats: SliceSeat[] };

export type SlicePhone = CakeView & {
  /** What each of the 5 toppings is worth to this player. */
  taste: number[];
  mine: boolean;
  gained?: number;
  /** What each piece is worth. Only juniors know that. */
  worth?: number[];
};

export interface GuessView {
  toppings: string[];
  seats: { id: string; guesser: string; done: boolean; taste?: number[]; guess?: number }[];
}

export interface GuessPhone {
  toppings: string[];
  target: string;
  guess?: number;
  /** The favourite of the target, once it's known. */
  right?: number;
}
