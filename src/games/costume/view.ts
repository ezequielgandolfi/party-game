import type { ScorePhone, ScoresTv } from '../common/view.ts';
import type { CostumeId } from './costumes.ts';

export type CostumeStage = 'vision' | 'claim' | 'choose' | 'arrive' | 'caught';

export interface GuestView {
  id: string;
  costume?: CostumeId;
  /** Somebody else came in the same costume. */
  shared: boolean;
  caught?: boolean;
  points: number;
}

export interface CostumeTv extends ScoresTv {
  done: string[];
  stage: CostumeStage;
  number: number;
  of: number;
  teller: string;
  board: CostumeId[];
  /** How many of the board the teller saw. */
  seenCount: number;
  /** What the teller says to have seen. */
  claims: CostumeId[];
  guests: GuestView[];
  /** Only at the end of the round. */
  seen?: CostumeId[];
  tellerPoints: number;
}

export interface CostumePhone extends ScorePhone {
  stage: CostumeStage;
  mine: boolean;
  teller: string;
  board: CostumeId[];
  seenCount: number;
  /** Only for the teller, and only for a moment. */
  vision?: CostumeId[];
  claims: CostumeId[];
  claimed: boolean;
  costume?: CostumeId;
  caught?: boolean;
  shared: boolean;
  points?: number;
}

export const CLAIMS = 2;
