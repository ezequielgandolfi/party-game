import type { Machine } from './machine.ts';

export interface VendingSeat {
  id: string;
  machine: Machine;
  /** Coins in this week and in the whole game. */
  earned: number;
  total: number;
  /** While it pays: what each place earned, and the places where something disappeared or changed. */
  coins?: number[];
  gone?: number[];
  /** What this player did today: `null` is nothing. */
  move?: { place: number; id: string } | null;
  /** After a week: whether it was enough. */
  enough?: boolean;
  /** What Norbert took away because it was not. */
  taken?: string;
}

export interface VendingStep {
  stage: 'choose' | 'pay' | 'rent';
  week: number;
  day: number;
  target: number;
  offers: string[];
}
export interface VendingTv extends VendingStep {
  seats: VendingSeat[];
}
export interface VendingPhone extends VendingStep {
  me: VendingSeat;
  alone: boolean;
}
