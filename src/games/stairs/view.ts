import type { Body, FloorKind } from './climb.ts';
import type { Move } from './foes.ts';

export const FLOOR_POINTS = 10;
export const TOP_POINTS = 100;

/** The last thing that happened. */
export interface Deed {
  n: number;
  who: 'me' | 'foe';
  card?: string;
  /** The name of what the enemy did. */
  move?: string;
  damage: number;
  /** What the cover stopped. */
  stopped: number;
  /** What the shame did to the enemy. */
  shame: number;
}

export interface StairsView {
  /** `foe` is while the enemy moves, and `over` after the last fight. */
  stage: 'play' | 'foe' | 'won' | 'over' | 'cards' | 'item' | 'landing';
  /** The floor where the player is, from 1. */
  floor: number;
  kind: FloorKind;
  me: Body;
  items: string[];
  deck: string[];
  fight?: { id: string; foe: Body; move: Move; energy: number; hand: string[]; pile: number; used: number; extra: boolean };
  /** Cards or things to choose from. */
  offer?: string[];
  deed?: Deed;
  /** Goes up with every action, so that a double tap doesn't play two cards. */
  n: number;
  top: boolean;
}
