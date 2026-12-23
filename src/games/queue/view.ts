import type { Head } from './nobles.ts';

export type QueuePhase = 'arrive' | 'turn' | 'card' | 'move' | 'walk' | 'chop' | 'give' | 'taken';

export const DAYS = 3;
export const TURN_SECONDS = 30;

export interface Basket {
  id: string;
  /** In the order they arrived. */
  heads: Head[];
  score: number;
  /** How many cards, never which ones. */
  cards: number;
}

export interface QueueTable {
  phase: QueuePhase;
  day: number;
  /** Nobles at the start of a day. */
  size: number;
  /** From the front to the back. Whoever is at the guillotine isn't in it. */
  queue: string[];
  locked: string[];
  /** Whose turn it is. */
  turn: string;
  /** Cannot play cards in this turn. */
  hushed: boolean;
  played?: { card: string; nobles: string[]; player?: string };
  victim?: string;
  /** What the head has to say about it. */
  moan?: string;
  taken?: { by: string; worth: number };
  baskets: Basket[];
}

export type QueueTv = QueueTable;

export interface QueuePhone extends QueueTable {
  hand: string[];
  /** The place of the newest card in the hand. */
  fresh?: number;
  canPlay: boolean;
  canGive: boolean;
}

export interface DayView {
  day: number;
  /** The leader first. */
  baskets: Basket[];
}

/** What a phone sends to finish a turn. Without a card, it only takes the first head. */
export interface TurnChoice {
  card?: string;
  nobles?: string[];
  player?: string;
}
