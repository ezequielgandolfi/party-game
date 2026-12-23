export type Role = 'banker' | 'thief' | 'reporter' | 'diplomat' | 'lawyer';
export type MoveKind = 'work' | 'gift' | 'tax' | 'steal' | 'scandal' | 'swap' | 'exile';
export type FriendsPhase = 'turn' | 'react' | 'block' | 'doubt' | 'lose' | 'swap' | 'result';

export const ROLES: Role[] = ['banker', 'thief', 'reporter', 'diplomat', 'lawyer'];
export const ROLE_NAMES: Record<Role, string> = { banker: 'Banker', thief: 'Pickpocket', reporter: 'Reporter', diplomat: 'Diplomat', lawyer: 'Lawyer' };

export interface MoveRule {
  label: string;
  effect: string;
  /** The friend that somebody says they have when they do this. */
  role?: Role;
  cost: number;
  target?: boolean;
  /** The friends that can stop it. */
  blockers: Role[];
}

export const MOVES: Record<MoveKind, MoveRule> = {
  work: { label: 'Work', effect: 'Get 1 coin', cost: 0, blockers: [] },
  gift: { label: 'Take a gift', effect: 'Get 2 coins', cost: 0, blockers: ['banker'] },
  tax: { label: 'Banker', effect: 'Get 3 coins', role: 'banker', cost: 0, blockers: [] },
  steal: { label: 'Pickpocket', effect: 'Steal 2 coins', role: 'thief', cost: 0, target: true, blockers: ['thief', 'diplomat'] },
  scandal: { label: 'Reporter', effect: 'Pay 3: a scandal costs somebody a friend', role: 'reporter', cost: 3, target: true, blockers: ['lawyer'] },
  swap: { label: 'Diplomat', effect: 'Swap your friends', role: 'diplomat', cost: 0, blockers: [] },
  exile: { label: 'Send away', effect: 'Pay 7: somebody loses a friend, for sure', cost: 7, target: true, blockers: [] },
};
export const MOVE_KINDS = Object.keys(MOVES) as MoveKind[];

/** With this many coins, sending a friend away is the only move. */
export const TOO_RICH = 10;

export interface TableView {
  phase: FriendsPhase;
  turn: string;
  move?: { kind: MoveKind; by: string; target?: string };
  block?: { by: string; role: Role };
  doubt?: { by: string; against: string; role: Role; honest: boolean };
  /** Who has to give up a friend. */
  loser?: string;
}

export interface FriendSeat {
  id: string;
  coins: number;
  friends: number;
  lost: Role[];
  accepts: boolean;
}

export interface FriendsTv extends TableView {
  seats: FriendSeat[];
}

export interface FriendsPhone extends TableView {
  hand: Role[];
  coins: number;
  others: { id: string; coins: number; friends: number }[];
  moves: MoveKind[];
  canDoubt: boolean;
  canBlock: Role[];
  accepted: boolean;
  /** How many friends to keep, in the middle of a swap. */
  keep: number;
}
