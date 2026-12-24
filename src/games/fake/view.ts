import type { AuctionKind, Painting } from './paintings.ts';

export const START_MONEY = 50;
/** What the paintings of the three artists who sold most pay, on top of what they paid before. */
export const PAYS = [30, 20, 10];
/** By the number of players: how many paintings are sold in each season, what each player is dealt, and how much of it is forged. */
export const SETUP: Record<number, { seasons: number[]; hand: number; forged: number }> = {
  3: { seasons: [6, 6, 6], hand: 8, forged: 3 },
  4: { seasons: [5, 5, 6], hand: 5, forged: 2 },
  5: { seasons: [5, 5, 5], hand: 4, forged: 2 },
};

export interface Lot extends Painting {
  kind: AuctionKind;
}

export interface ArtistView {
  /** Sold in this season. */
  sold: number;
  /** What its paintings have paid in earlier seasons. */
  before: number;
  /** What each of its paintings would pay if the season ended now. */
  pays: number;
}

export type FakePhase =
  | 'choose' | 'pitch' | 'bid' | 'show' | 'sold' | 'doubt' | 'expert' | 'verdict';

export interface BidderView {
  id: string;
  /** Out of this auction. */
  out: boolean;
  /** Has answered in secret. */
  ready: boolean;
  /** An offer that everybody can see. */
  bid?: number;
  /** The answer to a fixed price, once it is shown. */
  yes?: boolean;
  /** What this player bought in this season. */
  bought: Painting[];
  /** Money that just moved, never how much there is. */
  moved?: number;
}

export interface SaleView {
  buyer: string;
  price: number;
  /** The seller bought it, so the bank gets the money. */
  own: boolean;
}

export interface FakeTv {
  phase: FakePhase;
  season: number;
  seasons: number;
  lot: number;
  lots: number;
  seller: string;
  painting?: Lot;
  artists: ArtistView[];
  bidders: BidderView[];
  price?: number;
  sale?: SaleView;
  /** What the buyer risks by calling the expert. */
  stake?: number;
  verdict?: 'real' | 'forged';
}

export interface HungView {
  painting: Painting;
  owner: string;
  seller: string;
  price: number;
  /** Only once the expert has found it. */
  forged?: boolean;
  /** What the bank pays for it. */
  pays?: number;
}

export type SeasonStep = 'hang' | 'fashion' | 'forged' | 'pay';

export interface SeasonTv {
  season: number;
  seasons: number;
  step: SeasonStep;
  /** `place` counts from 0, and only the places that were announced are here. */
  artists: { sold: number; before: number; place?: number; pays?: number }[];
  hung: HungView[];
  /** The painting that was found out just now. */
  found?: string;
  gains?: { id: string; amount: number }[];
}

export interface CountTv {
  /** Everybody, in the order of the table. Without `money`, the safe is still closed. */
  safes: { id: string; money?: number }[];
  open?: string;
}

export interface HandCard extends Lot {
  forged: boolean;
  /** What it would pay if it was sold now and the season ended. */
  worth: number;
}

export interface FakePhone {
  phase: FakePhase | 'season' | 'count';
  season: number;
  seasons: number;
  lot: number;
  seller: string;
  money: number;
  hand: HandCard[];
  painting?: Lot;
  /** Only the seller knows this. */
  forged?: boolean;
  worth: number;
  price?: number;
  high?: string;
  out: boolean;
  /** What this player answered in secret. */
  answer?: number;
  sale?: SaleView;
  stake?: number;
  verdict?: 'real' | 'forged';
  bought: { painting: Painting; worth: number }[];
  gained?: number;
}
