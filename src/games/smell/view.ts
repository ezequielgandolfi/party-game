import type { Half, HuntId, PlaceId, TrickId } from './content.ts';

export const HEARTS = 3;
export const STINK = 5;
export const TRICK_HAND = 3;
export const HUNT_HAND = 3;
/** The day when the creature starts to drool. */
export const DROOL_DAY = 4;

/**
 * Steps to the end of each track, by the number of players. The rescue moves almost every day by itself, and the dinner
 * only after a catch, so it is much shorter. In simulated games, a perfect creature wins 9 of 10, and one that only
 * counts cards wins 2 or 3 of 10. People are in between.
 */
export const GOALS: Record<number, { rescue: number; dinner: number }> = {
  3: { rescue: 13, dinner: 8 },
  4: { rescue: 14, dinner: 8 },
  5: { rescue: 15, dinner: 8 },
  6: { rescue: 16, dinner: 8 },
  7: { rescue: 17, dinner: 8 },
};

export type Side = 'passengers' | 'creature';
export type SmellPhase = 'creature' | 'choose' | 'trail' | 'show';

export interface SeatView {
  id: string;
  scent: string;
  hearts: number;
  smell: number;
  /** Where this passenger can still go. Everybody knows. */
  hand: PlaceId[];
  used: PlaceId[];
  tricks: number;
  ready: boolean;
  /** Only from the reveal on. */
  at?: PlaceId;
  fate?: 'caught' | 'saved';
  /** Today a catch costs no hearts. */
  strong: boolean;
  /** What they did in front of everybody today. */
  news?: string;
}

/** One step of the reveal. `n` changes every time. */
export interface Beat {
  n: number;
  kind: 'go' | 'hunt' | 'mind' | 'drool' | 'sniff' | 'pounce' | 'broken' | 'help' | 'trick' | 'night';
  who: string[];
  place?: PlaceId;
  hunt?: HuntId;
  /** The hunt card was taped. */
  off?: boolean;
  trick?: TrickId;
}

export interface Trail {
  scent: string;
  who: string;
  half: Half;
}

export interface SmellShared {
  phase: SmellPhase;
  day: number;
  /** This game's places. The first half of the list is the north. */
  map: PlaceId[];
  creature: string;
  goals: { rescue: number; dinner: number };
  rescue: number;
  dinner: number;
  seats: SeatView[];
  trails: Trail[];
  /** Nobody leaves a trail today. */
  calm: boolean;
  /** The creature cannot play a hunt card today. */
  toothache: boolean;
  /** The creature has its second token. */
  drools: boolean;
  title: string;
  note: string;
  beat?: Beat;
  /** Only from the moment when they are revealed. */
  target?: PlaceId;
  drool?: PlaceId;
}

export type SmellTv = SmellShared;

export interface SmellPhone extends SmellShared {
  /** The passenger's place, or the creature's. */
  pick?: PlaceId;
  /** The creature's second token. */
  spill?: PlaceId;
  tricks: TrickId[];
  /** Tricks that can be played now. */
  usable: TrickId[];
  /** The secret trick for today. */
  trick?: TrickId;
  /** One trick a day. */
  spent: boolean;
  /** Where Second Thoughts leads. */
  detour?: PlaceId;
  hunts: HuntId[];
  hunt?: HuntId;
  /** This card is already played, and cannot go back. */
  played: boolean;
  done: boolean;
  /** What happened to this player today. */
  mine?: string;
}

export interface WhoTv { answers: { id: string; yes?: boolean }[] }
export interface WhoPhone { yes?: boolean }

export interface Award { id: string; title: string; note: string }
export interface SmellFinalTv {
  side: Side;
  creature: string;
  passengers: string[];
  days: number;
  awards: Award[];
}
export interface SmellFinalPhone { won: boolean; side: Side; creature: boolean; award?: string }
