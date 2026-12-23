import type { MonsterId } from './content.ts';

export const LIVES = 2;
export const TREASURES = 2;

export type DungeonPhase =
  /** The hero of the round appears. */
  | 'hero'
  /** Draw a monster, or pass. */
  | 'draw'
  /** What to do with the monster. */
  | 'choose'
  /** Shows what a player just did. */
  | 'done'
  /** Only one player is left. */
  | 'enter'
  /** Names a monster for the pencil or the letter. */
  | 'name'
  /** Before the next monster comes out. */
  | 'door'
  | 'meet'
  /** Use something that works once, or take the damage. */
  | 'use'
  /** What happened with the monster, in `result`. */
  | 'hit'
  | 'alive'
  | 'dead';

export type Result = 'beaten' | 'hurt' | 'swapped' | 'revived';

export interface SeatView {
  id: string;
  lives: number;
  treasures: number;
  passed: boolean;
  out: boolean;
}

export interface FightView {
  who: string;
  health: number;
  /** Health at the door. */
  full: number;
  /** Monsters that are still inside. */
  left: number;
  monster?: MonsterId;
  /** Already out, in order. */
  met: MonsterId[];
  /** Items that worked once, and are finished. */
  used: string[];
  named?: MonsterId;
  item?: string;
  /** How much the health changed. */
  change?: number;
}

interface Shared {
  phase: DungeonPhase;
  round: number;
  hero: string;
  /** Equipment that is left. */
  items: string[];
  pile: number;
  deck: number;
  turn?: string;
  result?: Result;
  fight?: FightView;
}

export interface DungeonTv extends Shared {
  seats: SeatView[];
  /** The last thing somebody did. `n` changes every time. */
  event?: { n: number; kind: 'in' | 'out' | 'pass'; by: string; item?: string };
  /** Everything that was in the dungeon, once it's over. */
  inside?: { monster: MonsterId; by: string; met: boolean }[];
}

export interface Seen {
  monster: MonsterId;
  where: 'in' | 'out';
  /** Already came out of the dungeon. */
  met: boolean;
}

export interface DungeonPhone extends Shared {
  lives: number;
  treasures: number;
  passed: boolean;
  out: boolean;
  canPass: boolean;
  /** The monster that this player drew. Nobody else knows. */
  drawn?: MonsterId;
  saw: Seen[];
  /** Items that this player can use on the monster now. */
  uses: string[];
}
