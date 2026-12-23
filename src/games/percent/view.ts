import type { ScorePhone, ScoresTv } from '../common/view.ts';

export type Kind = 'world' | 'room';
export type Bet = 'much-lower' | 'lower' | 'exact' | 'higher' | 'much-higher';
export type Stage = 'sides' | 'climb' | 'answer';

/** From this many points away, it is "much" higher or lower. */
export const MUCH = 15;
export const BET_POINTS = 500;
export const MUCH_POINTS = 1000;
/** How long the number climbs on the TV. */
export const CLIMB_MS = 4300;

export const EXPERT_POINTS = [
  { within: 0, points: 1500 }, { within: 3, points: 1000 }, { within: 8, points: 700 }, { within: 15, points: 400 }, { within: 25, points: 200 },
];
/** For questions about the room, by how many possible steps the expert is off. */
export const ROOM_POINTS = [1000, 300];

export const RANKED = 9;
export const PICKS = 3;
export const PICK_POINTS = 500;
export const ALL_PICKS_BONUS = 500;

export const betsFor = (kind: Kind, guess: number): Bet[] => {
  if (kind === 'room') return [...(guess < 100 ? ['higher' as const] : []), 'exact', ...(guess > 0 ? ['lower' as const] : [])];
  const bets: [Bet, boolean][] = [
    ['much-higher', guess + MUCH <= 100], ['higher', guess < 100], ['lower', guess > 0], ['much-lower', guess - MUCH >= 0],
  ];
  return bets.filter(([, possible]) => possible).map(([bet]) => bet);
};

export const pointsForBet = (bet: Bet, guess: number, truth: number) => {
  const above = bet.endsWith('higher') ? truth - guess : guess - truth;
  if (bet === 'exact') return truth === guess ? BET_POINTS : 0;
  if (bet.startsWith('much')) return above >= MUCH ? MUCH_POINTS : 0;
  return above > 0 ? BET_POINTS : 0;
};

export interface Question {
  text: string;
  expert: string;
  number: number;
  of: number;
  /** The only percentages that are possible, if there are few. */
  steps?: number[];
}

export interface BetView {
  id: string;
  bet?: Bet;
  points: number;
}

export interface Statement {
  text: string;
  /** Only once it's open. */
  percent?: number;
  source?: string;
  /** The place, from 1, once it's open. */
  place?: number;
  pickers: string[];
}

export interface PercentTv extends ScoresTv {
  kind?: Kind;
  question?: Question;
  guess?: number;
  /** Nobody set the guess, so the machine did. */
  machine?: boolean;
  /** Who has finished what the scene asks for. */
  ready: string[];
  stage?: Stage;
  bets: BetView[];
  truth?: number;
  source?: string;
  expertPoints: number;
  statements: Statement[];
}

export interface PercentPhone extends ScorePhone {
  role?: 'expert' | 'crowd';
  kind?: Kind;
  question?: Question;
  guess?: number;
  secret?: { text: string; number: number; of: number };
  bet?: Bet;
  points?: number;
  statements: string[];
  picks?: number[];
  hits?: number;
}
