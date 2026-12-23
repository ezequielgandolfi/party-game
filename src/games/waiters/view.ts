import type { Beat, Bot, CardKind, Cell } from './world.ts';

export interface HandCard {
  id: string;
  kind: CardKind;
}

/** A robot, with its colour: the number of the seat of its player. */
export interface BotView extends Bot {
  seat: number;
}

export interface WaiterRow {
  id: string;
  points: number;
  /** Has sent a plan. */
  ready: boolean;
  /** Only the cards that everybody may see already. Empty if there was none. */
  cards: (CardKind | '')[];
}

export interface WaitersTv {
  phase: 'plan' | 'run';
  place: string;
  round: number;
  rounds: number;
  goal: number;
  /** The card that is played now, from 0. */
  step: number;
  /** In the order in which they move this round. */
  rows: WaiterRow[];
  bots: BotView[];
  puddles: Cell[];
  /** Rounds that each table has waited, or -1 if it did not order. Table 1 first. */
  waits: number[];
  /** What has just happened. `bots` and `rows` already have the result. */
  beat?: Pick<Beat, 'kind' | 'moves'> & { n: number };
}

export interface WaitersPhone {
  phase: 'plan' | 'run';
  place: string;
  points: number;
  goal: number;
  bots: BotView[];
  hand: HandCard[];
  sent?: string[];
  step: number;
  /** What happened to this player's robot in this step. */
  news: ('served' | 'fell' | 'pushed' | 'bump' | 'filled')[];
}

/** Colours of the robots, by seat. */
export const COLORS = ['#f2553d', '#5cb8ff', '#ffc63a', '#a98cf0', '#6fcf5b', '#ff8fb8'];

export const CARDS: Record<CardKind, { label: string; color: string; hint?: string }> = {
  f1: { label: 'Forward 1', color: '#8fe0c6' },
  f2: { label: 'Forward 2', color: '#8fe0c6' },
  f3: { label: 'Forward 3', color: '#8fe0c6' },
  b1: { label: 'Back 1', color: '#ffc3d8' },
  left: { label: 'Left', color: '#a9d8ff' },
  right: { label: 'Right', color: '#a9d8ff' },
  around: { label: 'Around', color: '#a9d8ff' },
  turbo: { label: 'Turbo 4', color: '#ffd873', hint: 'Turbo: 4 spaces forward, very fast.' },
  dance: { label: 'Dance', color: '#ffd873', hint: 'Dance: the robots next to you turn around.' },
  horn: { label: 'Horn', color: '#ffd873', hint: 'Horn: pushes away the robots next to you.' },
};

export const portions = (n: number) => `${n} portion${n === 1 ? '' : 's'}`;
