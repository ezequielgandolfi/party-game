import type { OffersPhone } from '../common/view.ts';

export const LEGAL = ['sock', 'duck', 'cheese', 'gnome'] as const;
export const CONTRABAND = ['pigeon', 'moustache', 'trumpet', 'penguin', 'pants'] as const;
export const GOODS = [...LEGAL, ...CONTRABAND] as const;
export type Legal = (typeof LEGAL)[number];
export type Contraband = (typeof CONTRABAND)[number];
export type Good = Legal | Contraband;

export const INFO: Record<Good, { one: string; many: string; label: string; price: number }> = {
  sock: { one: 'sock', many: 'socks', label: 'Sock', price: 2 },
  duck: { one: 'rubber duck', many: 'rubber ducks', label: 'Rubber duck', price: 2 },
  cheese: { one: 'cheese', many: 'cheeses', label: 'Cheese', price: 3 },
  gnome: { one: 'garden gnome', many: 'garden gnomes', label: 'Garden gnome', price: 4 },
  pigeon: { one: 'suspicious pigeon', many: 'suspicious pigeons', label: 'Suspicious pigeon', price: 5 },
  moustache: { one: 'stolen moustache', many: 'stolen moustaches', label: 'Stolen moustache', price: 6 },
  trumpet: { one: 'illegal trumpet', many: 'illegal trumpets', label: 'Illegal trumpet', price: 7 },
  penguin: { one: 'runaway penguin', many: 'runaway penguins', label: 'Runaway penguin', price: 8 },
  pants: { one: 'pair of royal underpants', many: 'pairs of royal underpants', label: 'Royal underpants', price: 9 },
};

export const START_COINS = 20;
export const HAND = 6;
export const MOST_SWAPS = 3;
export const MOST_PACKED = 5;
/** What the officer pays per item to an honest passenger. */
export const SORRY = 2;
/** What a passenger pays to the officer per item that wasn't declared. */
export const FINE = 4;
export const WANTED_REWARD = 5;
/** What a right guess about a suitcase pays. */
export const GUESS_PAYS = { yes: 3, no: 1 };
/** For having the most of a legal kind at the end. */
export const MOST_BONUS = 8;

export const isLegal = (good: Good): good is Legal => (LEGAL as readonly string[]).includes(good);
export const counted = (count: number, good: Good) => `${count} ${count === 1 ? INFO[good].one : INFO[good].many}`;
export const worthOf = (goods: Good[]) => goods.reduce((sum, g) => sum + INFO[g].price, 0);
export const sorted = (goods: Good[]) => [...goods].sort((a, b) => GOODS.indexOf(a) - GOODS.indexOf(b));

/**
 * `desk`: the officer decides about one suitcase. `verdict`: what was decided. `open`: the goods come out one by one.
 * `result`, `reward` and `guesses`: who pays whom. `stall`: what each player really got through. `most`: the bonuses.
 */
export type CustomsPhase = 'pack' | 'wanted' | 'desk' | 'verdict' | 'open' | 'result' | 'reward' | 'guesses' | 'stall' | 'most';
export type Verdict = 'open' | 'free' | 'bribe' | 'late';
export type Guess = 'yes' | 'no';

/** Coins that change hands now. Without `from` or `to`, that is the bank. The purses already include it. */
export interface Move {
  from?: string;
  to?: string;
  amount: number;
}

export interface CustomsSeat {
  id: string;
  coins: number;
  /** Suitcases that nobody opened. */
  closed: number;
  /** What everybody saw going through. */
  seen: Good[];
}

export interface CustomsBag {
  id: string;
  kind: Legal;
  count: number;
  /** What has come out so far. */
  items: Good[];
  /** Who saw one thing in it. */
  peeker: string;
  guessed: string[];
}

export interface CustomsTv {
  phase: CustomsPhase;
  round: number;
  rounds: number;
  officer: string;
  seats: CustomsSeat[];
  /** Who has closed the suitcase, and the officer once there's a wanted poster. */
  ready: string[];
  wanted?: Contraband;
  bag?: CustomsBag;
  /** Who still has to pass, after this one. */
  queue: string[];
  /** The officer has listened long enough to decide. */
  heard: boolean;
  verdict?: Verdict;
  moves: Move[];
  /** What everybody guessed, once it's settled. */
  guesses?: Record<string, Guess>;
  /** The suitcases that nobody opened, of one player. Without `items`, they are still closed. */
  stall?: { id: string; bags: { kind: Legal; count: number; items?: Good[] }[]; seen: Good[]; worth?: number };
  most?: { good: Legal; counts: { id: string; count: number }[] };
}

export interface CustomsCard {
  id: number;
  good: Good;
}

export interface CustomsPhone extends CustomsTv {
  role: 'officer' | 'passenger' | 'peeker' | 'other';
  hand: CustomsCard[];
  swapped: boolean;
  /** What this player packed in this round. */
  packed?: { kind: Legal; items: Good[] };
  /** Only for the officer, before everybody sees it. */
  chosen?: Contraband;
  saw?: Good;
  guess?: Guess;
  /** Only for the officer and the passenger at the desk. */
  offers?: OffersPhone;
  /** Everything this player got through, open or not. */
  stock: Good[];
}
