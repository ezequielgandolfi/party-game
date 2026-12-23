import type { Find } from './house.ts';
import type { LuckArt, Weapon } from './content.ts';

/** How a weapon works, and so how it looks when it does. */
export type WeaponKind = 'squash' | 'boom' | 'poison' | 'zap' | 'fall';

export type Trick = 'passage' | 'dark' | 'tea';
export const TRICKS: Record<Trick, { name: string; text: string }> = {
  passage: { name: 'Secret passage', text: 'Go to any room you like.' },
  dark: { name: 'Blown fuse', text: 'In the dark, nobody sees through the arches.' },
  tea: { name: 'Pot of tea', text: 'The count stays where he is.' },
};

export type StaffId = 'butler' | 'maid';
export const STAFF: Record<StaffId, string> = { butler: 'the butler', maid: 'the maid' };

/** A weapon is stronger where it belongs. */
export const BONUS = 2;
export const START_LUCK = 5;
export const MOST_WEAPONS = 3;
/** Each of them saves the count once, and then resigns. */
export const angelsFor = (players: number) => (players < 5 ? 3 : 2);
/** What it is worth to get rid of one, instead of the usual 1 for a plan that failed. */
export const ANGEL_GRUDGE = 3;
/** From nine in the evening until the round that starts at midnight, and then at the same pace. */
export function clockAt(round: number, midnight: number) {
  const minutes = 21 * 60 + Math.round(((round - 1) * 180) / (midnight - 1) / 5) * 5;
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export type HousePhase = 'move' | 'trick' | 'walk' | 'search' | 'stroll' | 'chance';

export interface GuestView {
  id: string;
  room: number;
  cards: number;
  grudge: number;
  ready: boolean;
  /** Ids of players and staff who can see them. */
  seenBy: string[];
  found: number;
}
export interface StaffView { id: StaffId; room: number; next: number }

export interface HouseTv {
  phase: HousePhase;
  time: string;
  count: number;
  /** Where he goes next, in this order. */
  next: number[];
  angels: number;
  night: number;
  dark: boolean;
  tea: boolean;
  guests: GuestView[];
  staff: StaffView[];
  trick?: { by: string; trick: Trick };
  /** Who is alone with the count. */
  alone?: string;
}

export interface Strength { weapon: number; place: number; grudge: number; night: number; total: number }
export type PlotStage = 'plan' | 'luck' | 'flip' | 'result';
export type Outcome = 'saved' | 'angel' | 'gone';

export interface PlotTv {
  stage: PlotStage;
  by: string;
  room: number;
  weapon: Weapon;
  strength: Strength;
  angels: number;
  decided: string[];
  /** Only the luck that is already on the table. */
  total: number;
  last?: { n: number; art: LuckArt; text: string; luck: number; by: string };
  result?: Outcome;
  remark?: string;
  /** What everybody gave, once it is over. */
  spent?: { id: string; luck: number }[];
}

export interface MotivesTv { guests: { id: string; text: string }[] }
export interface CaseTv { guests: { id: string; text: string }[] }
export interface PaperTv {
  headline: string;
  winner: string;
  weapon: Weapon;
  room: number;
  attempts: number;
  time: string;
  kindest?: { id: string; luck: number };
  laziest?: { id: string; luck: number };
}

export interface ManorPhone {
  phase: HousePhase | PlotStage;
  time: string;
  room: number;
  count: number;
  next: number[];
  angels: number;
  night: number;
  dark: boolean;
  guests: { id: string; room: number }[];
  staff: StaffView[];
  seenBy: string[];
  luck: number;
  weapons: Weapon[];
  tricks: Trick[];
  grudge: number;
  /** What can always be tried. Only for whoever is alone with the count. */
  push?: Weapon;
  found?: { find: Find; luck?: number; weapons?: string[]; tricks?: Trick[] };
  goal?: number;
  trick?: Trick;
  /** Who is alone with the count. */
  alone?: string;
  plot?: { by: string; weapon: string; strength: number; result?: Outcome; given?: number };
}
