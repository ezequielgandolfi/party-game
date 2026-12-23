import type { AccusationPhone, AccusationTv } from '../common/view.ts';

/** From the top of the building to the basement. `at` completes "somebody was...". */
export const ROOMS = {
  roof: { name: 'Roof', at: 'on the roof', job: 'Connect the wires' },
  ballroom: { name: 'Ballroom', at: 'in the ballroom', job: 'Find the same fuse' },
  lift: { name: 'Lift', at: 'in the lift', job: 'Tighten the bolts in order' },
  laundry: { name: 'Laundry', at: 'in the laundry', job: 'Socks left, shirts right' },
  kitchen: { name: 'Kitchen', at: 'in the kitchen', job: 'Wipe off all the slime' },
  lobby: { name: 'Lobby', at: 'in the lobby', job: 'Carry the tray slowly' },
  boiler: { name: 'Boiler room', at: 'in the boiler room', job: 'Hold to stay in the green' },
  pool: { name: 'Pool', at: 'at the pool', job: 'Pump: all the way up and down' },
} as const;
export type RoomId = keyof typeof ROOMS;
export const ROOM_IDS = Object.keys(ROOMS) as RoomId[];
export const WORST = 3;

export const HOURS = ['Midnight', '1 am', '2 am', '3 am', '4 am'];

export type Pantry = 'peel' | 'listen';
export const CHORES: Record<Pantry, string> = { peel: 'Peel the potatoes', listen: 'Find the spot, then keep still' };
export type Pen = 'red' | 'blue';

export interface Task {
  kind: RoomId | Pantry;
  seed: number;
  /** How much there is to do. */
  n: number;
  ms: number;
}

export type Stage = 'hour' | 'choose' | 'work' | 'results' | 'report' | 'talk' | 'morning' | 'collapse';
export type Outcome = 'triumph' | 'stands' | 'draw' | 'gremlin' | 'ruin';

export interface RoomView {
  id: RoomId;
  cracks: number;
  /** Known after the reveal of this hour. */
  people?: number;
  failed?: number;
}

export interface ReportView {
  guest: number;
  text: string;
  /** What it means, in plain words. */
  fact: string;
}

/** What everybody knows about an hour. */
export interface HourView {
  worked: number;
  failed: number;
  locked?: string;
}

export interface NightTv {
  stage: Stage;
  hour: number;
  rooms: RoomView[];
  health: number;
  /** The health of a new hotel. */
  most: number;
  /** What the last event did to the health. */
  change?: number;
  focus?: RoomId | 'pantry' | 'empty';
  /** The rooms that break or get worse now. */
  worse: RoomId[];
  locked?: string;
  pantry?: { chore: Pantry; done: boolean };
  ready: string[];
  reports: ReportView[];
  log: HourView[];
}

export interface RolesTv {
  ready: string[];
  /** The most gremlins there could be. */
  most: number;
}

export interface VoteTv {
  stage: 'vote' | 'count' | 'verdict';
  hour: number;
  board: AccusationTv;
  guilty: string[];
  log: HourView[];
  /** What guests said: in this hour, or all night for the last vote. */
  facts: { hour: number; text: string; wrongIn: number }[];
  stood?: boolean;
}

export interface RevealTv {
  stage: 'doubt' | 'truth' | 'culprit';
  /** Nobody in particular when undefined, because they could not agree. */
  accused?: string;
  right?: boolean;
  gremlins?: string[];
}

export interface RecapTv {
  hours: { deeds: { by: string; what: string; bad: boolean }[]; luck: string[] }[];
  gremlins: string[];
}

export interface EndTv {
  outcome: Outcome;
  stood: boolean;
  right: boolean;
  places: { id: string; gremlin: boolean; note: string }[];
}

export interface RoleView {
  gremlin: boolean;
  /** Names of the other gremlins. */
  friends: string[];
}

export interface NightPhone {
  role: RoleView;
  hour: number;
  rooms: RoomView[];
  locked: boolean;
  chosen?: RoomId | Pantry;
  task?: Task;
  step?: 'task' | 'sign' | 'done';
  won?: boolean;
  /** The order of the pens, and the one in the small print. */
  pens: [Pen, Pen];
  special: Pen;
  clue?: string;
  notes: { hour: number; text: string }[];
  ready: boolean;
}

export interface VotePhone {
  board: AccusationPhone;
  hour: number;
}

export interface EndPhone {
  outcome: Outcome;
  gremlin: boolean;
}
