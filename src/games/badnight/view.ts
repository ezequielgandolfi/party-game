import type { AccusationPhone, AccusationTv, ScorePhone, ScoresTv } from '../common/view.ts';
import type { Deed, Outcome, PickRule, Slot } from './night.ts';
import type { Role } from './roles.ts';

export const POINTS = { village: 500, wolves: 700, tourist: 1000, vote: 100 };

/** How long a card takes to turn over at the end. */
export const TURN_MS = 650;

export type RevealStage = 'dealt' | 'covered' | 'event' | 'turning' | 'dog' | 'verdict';

/** The night, shown again after the vote. By then nothing is secret any more. */
export interface ReplayTv {
  /** The cards as they were dealt: first the players, then the middle. */
  dealt: Role[];
  /** Which card lies in each place now. */
  places: number[];
  /** Which event is on the screen, from 0. */
  at: number;
  event?: { kind: Deed; by: Slot[]; at: Slot[]; text: string };
  /** Places whose card has been turned over at the end. */
  up: Slot[];
}

export interface BadnightTv extends Partial<ScoresTv> {
  night: number;
  nights: number;
  /** The players in the order of their places. */
  seats: string[];
  /** Every card that is in play tonight. */
  cards: Role[];
  ready: string[];
  claims: Record<string, Role>;
  stage?: string;
  /** Who is on the stage at night. Norbert calls all the roles in play, whoever has them. */
  call?: Role;
  called: number;
  calls: number;
  sheep?: string;
  gossip?: { text: string; top: string[]; votes: number };
  vote?: AccusationTv;
  out: string[];
  replay?: ReplayTv;
  verdict?: { outcome: Outcome; title: string; why: string; winners: string[] };
}

export interface CardPhone {
  role: Role;
  /** What to do, or what this player saw. */
  text: string;
}

export interface BadnightPhone extends Partial<ScorePhone> {
  night: number;
  cards: Role[];
  seats: string[];
  me: Slot;
  card?: CardPhone;
  rule?: PickRule;
  question?: string;
  claim?: Role;
  claims: Record<string, Role>;
  talking: boolean;
  ready: boolean;
  vote?: AccusationPhone;
  result?: { won: boolean; from: Role; to: Role; notes: string[] };
}
