export type FamilyId = 'mortlake' | 'bogsworth' | 'fangley' | 'quill' | 'hollow';
export type Art =
  | 'animal' | 'food' | 'weather' | 'love' | 'money' | 'house' | 'travel' | 'work' | 'letter' | 'music'
  | 'health' | 'party' | 'object' | 'ghost' | 'twist' | 'forget' | 'will';
export type CardKind = 'sad' | 'happy' | 'ending' | 'twist' | 'forget' | 'will';

export const HAND = 5;
/** Cards per turn. */
export const PLAYS = 2;
/** How many events count for the mood of somebody. A new one replaces the oldest. */
export const MEMORY = 3;
/** Whoever is at least this sad can have an ending. */
export const READY = -4;

export const membersFor = (players: number) => (players === 3 ? 4 : 3);
/** The undertaker goes home after this round, so a game never takes the whole evening. */
export const roundsFor = (players: number) => (players === 3 ? 15 : 12);

export interface CardView {
  id: string;
  kind: CardKind;
  value: number;
  title: string;
  text: string;
  art: Art;
}

export interface MemberView {
  /** `<family>-<number>`, which is also its portrait. */
  id: string;
  name: string;
  short: string;
  mood: number;
  /** The values of what they remember, the oldest first. */
  events: number[];
  gone: boolean;
}

export interface FamilyView {
  owner: string;
  family: FamilyId;
  name: string;
  members: MemberView[];
  /** The mood of the members who are gone. */
  total: number;
}

/** The last thing that happened. */
export interface ShowView {
  /** Grows with every card. */
  n: number;
  by: string;
  card?: CardView;
  member?: string;
  before?: number;
  after?: number;
  /** What had to go because they only remember a few things. */
  forgot?: string;
  /** The event that a twist turned around. */
  turned?: { title: string; from: number };
}

export interface FuneralView {
  member: string;
  by: string;
  title: string;
  text: string;
  events: { title: string; value: number }[];
}

export interface FuneralTv {
  phase: 'meet' | 'play' | 'funeral';
  round: number;
  rounds: number;
  families: FamilyView[];
  /** Whose family Norbert introduces. */
  meet?: string;
  turn?: string;
  /** Cards that this player can still play. */
  left: number;
  show?: ShowView;
  funeral?: FuneralView;
  /** First how it happened, and then the funeral itself. */
  stage?: 'ending' | 'obituary';
  /** Why nobody plays any more: a family is complete, or it got late. */
  over?: 'family' | 'late';
}

export interface FuneralPhone {
  phase: FuneralTv['phase'];
  round: number;
  rounds: number;
  families: FamilyView[];
  turn?: string;
  left: number;
  hand: CardView[];
  /** The chosen card waits until Norbert has read the one before. */
  queued: boolean;
}

/** Who this card can be played on. */
export function targetsOf(card: Pick<CardView, 'kind'>, families: FamilyView[], me: string): string[] {
  const allowed = (family: FamilyView, m: MemberView) => {
    if (m.gone) return false;
    switch (card.kind) {
      case 'sad': return family.owner === me;
      case 'happy': return family.owner !== me;
      case 'ending': return m.mood <= READY;
      case 'twist':
      case 'forget': return m.events.length > 0;
      default: return false;
    }
  };
  return families.flatMap((f) => f.members.filter((m) => allowed(f, m)).map((m) => m.id));
}

/** An ending has to be the first card of a turn, so the others get a chance to cheer the poor thing up. */
export const tooLate = (card: Pick<CardView, 'kind'>, left: number) => card.kind === 'ending' && left < PLAYS;

export const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0');
