import type { Guest } from './guests.ts';

/** How many guests come each night. */
export const NIGHTS = [4, 5, 6, 7, 8, 9];
export const MOST_COMPLAINTS = 5;
export const RIGHT_POINTS = 10;
/** A tip starts here and is gone after this long. */
export const MOST_TIP = 10;
export const TIP_MS = 40_000;
export const CLEAN_POINTS = 30;

export interface DeskView {
  /** `rules` at the start of a night, `guest` while somebody waits, `result` after the stamp, `end` after the night. */
  stage: 'rules' | 'guest' | 'result' | 'end';
  night: number;
  today: number;
  rules: string[];
  /** The number of this guest, from 1, and how many come tonight. */
  number: number;
  count: number;
  guest?: Guest;
  /** How much of the time for the tip is over, from 0 to 1. */
  late: number;
  let?: boolean;
  right?: boolean;
  /** Why the guest had to go. */
  reason?: string;
  points: number;
  score: number;
  complaints: number;
}
