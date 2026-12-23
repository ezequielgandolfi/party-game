import type { Gadget, Move, Setup, Ticket, Trick } from './chase.ts';
import type { District, Hop } from './town.ts';

/** Points. The family gets `CATCH` and one more for each turn that was left. */
export const CATCH = 8;
export const CATCHER = 3;
/** For each turn that somebody ends one move away from her. */
export const CLOSE = 1;
export const BISCUIT = 2;
export const FREE = 5;

export interface Thing {
  stop: number;
  kind: 'block' | 'biscuits';
  /** Turns that a barrier still stands. */
  left?: number;
}

export interface Relative {
  id: string;
  at: number;
  ready: boolean;
  gadgets: Gadget[];
}

/** What everybody sees of a turn. `seen` has several stops when she wore a disguise. */
export interface TurnView {
  tickets: Ticket[];
  seen?: number[];
}

export type News =
  | { kind: 'ticket'; tickets: Ticket[] }
  | { kind: 'go'; moves: (Move & { id: string; via?: number })[]; put: { id: string; thing: Thing['kind']; stop: number }[]; dog?: number[] }
  | { kind: 'crumbs'; stops: number[] }
  | { kind: 'neighbour'; id: string; district: District; yes: boolean }
  | { kind: 'dog'; barks: boolean }
  | { kind: 'hush'; caught: boolean }
  | { kind: 'seen'; stops: number[]; near?: string }
  | { kind: 'strike'; id: string }
  | { kind: 'caught'; stop: number; by?: string; dog: boolean; met: boolean }
  | { kind: 'free' };

/** One part of her way, for the recap. `near` were one move away from her, and `left` had just been there. */
export interface Leg extends Hop {
  from: number;
  turn: number;
  ticket: Ticket;
  near: string[];
  left?: string;
}

interface Town {
  turn: number;
  turns: number;
  grandma: string;
  /** Where she may be, after everything that the family knows. */
  known: number[];
  dog?: number;
  /** Who leads the dog in this turn. */
  leader?: string;
  things: Thing[];
  strike: boolean;
}

export interface GrandmaTv extends Town {
  phase: 'choose' | 'move';
  round: number;
  rounds: number;
  reason: string;
  family: Relative[];
  log: TurnView[];
  tricks: Record<Trick, number>;
  news?: News & { n: number };
}

export interface MeetTv {
  round: number;
  rounds: number;
  grandma: string;
  reason: string;
  family: Relative[];
  setup: Setup;
}

export interface RecapTv {
  grandma: string;
  reason: string;
  legs: Leg[];
  /** How many of them the TV has drawn. */
  shown: number;
  done: boolean;
  caught?: { stop: number; by?: string; dog: boolean };
  family: { id: string; at: number }[];
  dog?: number;
  points: Record<string, number>;
}

export interface VolunteerTv {
  round: number;
  rounds: number;
  candidates: string[];
  answered: string[];
}

export interface VolunteerPhone {
  candidate: boolean;
  answer?: boolean;
}

export interface Flight {
  path: Hop[];
  trick?: Trick;
}

export interface Chase {
  to: number;
  by: Move['by'];
  gadget?: Gadget;
  district?: District;
  /** Where the dog goes, from whoever leads him. */
  dog?: number;
}

export interface GrandmaPhone extends Town {
  phase: 'choose' | 'move';
  role: 'grandma' | 'family';
  /** Her stop on her own phone. For everybody else, their own. */
  at: number;
  shows: boolean;
  family: { id: string; at: number }[];
  tricks?: Record<Trick, number>;
  gadgets?: Gadget[];
  flight?: Flight;
  chase?: Chase;
  /** What the rest of the family has chosen. Never on the phone of Grandma. */
  plans?: { id: string; to: number; dog?: number }[];
  news?: string;
}

export interface MeetPhone {
  role: 'grandma' | 'family';
  name: string;
  gadgets?: Gadget[];
}

export const MODES: Record<Ticket | 'bike' | 'wait', { label: string; by: string; color: string }> = {
  foot: { label: 'Walk', by: 'on foot', color: '#fff6e0' },
  bus: { label: 'Bus', by: 'by bus', color: '#f2553d' },
  tram: { label: 'Tram', by: 'by tram', color: '#3f6fe0' },
  black: { label: 'Secret', by: 'in secret', color: '#1d1a2f' },
  bike: { label: 'Bike', by: 'by bike', color: '#3fc7a0' },
  wait: { label: 'Stay', by: '', color: '#cdbfe0' },
};

export const TRICKS: Record<Trick, { label: string; hint: string }> = {
  double: { label: 'Twice', hint: 'Two moves in this turn. Nobody can catch you in the middle.' },
  black: { label: 'Secret ticket', hint: 'The TV will not say how you travelled.' },
  disguise: { label: 'Disguise', hint: 'When you are shown this turn, the TV shows two false grandmas too.' },
};

export const GADGET_INFO: Record<Gadget, { label: string; hint: string }> = {
  block: { label: 'Barrier', hint: 'Closes the stop you leave to her, for 3 turns.' },
  biscuits: { label: 'Biscuits', hint: 'Stay at the stop you leave. If she comes, everybody knows.' },
  neighbour: { label: 'Neighbour', hint: 'Tells you if she is in one part of town, after this turn.' },
  bike: { label: 'Bike', hint: 'Go two stops on foot in one turn.' },
  strike: { label: 'Strike', hint: 'Next turn, she can only walk. No bus, no tram.' },
};
