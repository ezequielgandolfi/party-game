import type { Blow } from './fight.ts';

export const WIN_POINTS = 100;
export const FALL_POINTS = 10;

export interface BlowView extends Blow {
  /** Goes up with every blow. */
  n: number;
  by: string;
  cards: number[];
  royal: number;
}

export interface OverthrowCommon {
  step: 'strike' | 'show' | 'pay' | 'over';
  /** Who has to decide. */
  active?: string;
  /** Whoever is on the throne, and the ones that wait behind. */
  royals: number[];
  health: number;
  most: number;
  shield: number;
  attack: number;
  /** What is left of the attack. */
  threat: number;
  torches: number;
  deck: number;
  discard: number;
  won?: boolean;
}

export interface OverthrowTv extends OverthrowCommon {
  seats: { id: string; cards: number; score: number }[];
  blow?: BlowView;
  /** The last one who lost a torch. */
  burnt?: { n: number; who: string };
}

export interface OverthrowPhone extends OverthrowCommon {
  hand: number[];
  score: number;
}
