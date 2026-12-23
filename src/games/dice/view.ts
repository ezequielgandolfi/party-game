export interface Bid {
  count: number;
  face: number;
}

export type DicePhase = 'turn' | 'call' | 'reveal' | 'verdict';

export interface SeatView {
  id: string;
  /** How many dice are left. */
  dice: number;
  /** What they are, only once a bid was called. */
  faces?: number[];
  /** The last bid in this round. */
  bid?: Bid;
  /** Right predictions since being out. */
  predictions: number;
  out: boolean;
  /** Has predicted this call. */
  predicted?: boolean;
  /** Dice lost at the end of this round. */
  loses?: number;
}

export interface DiceTv {
  phase: DicePhase;
  round: number;
  total: number;
  cost: number;
  seats: SeatView[];
  turn?: string;
  bid?: Bid & { by: string };
  caller?: string;
  /** How many of the matching dice have been counted, seat by seat. */
  counted: number;
  matching: number;
  wasTrue?: boolean;
}

export interface DicePhone {
  phase: DicePhase;
  dice: number[];
  out: boolean;
  total: number;
  myTurn: boolean;
  /** Whose turn it is. */
  turn?: string;
  bid?: Bid & { by: string };
  caller?: string;
  junior: boolean;
  /** For those who are out: whether they think the bid is true. */
  prediction?: boolean;
  predictions: number;
  wasTrue?: boolean;
  loses?: number;
}

export interface DiceFinalTv {
  /** The winner first. */
  places: { id: string; place: number; predictions: number }[];
  falling?: string;
  squashed?: string;
}

export interface DiceFinalPhone {
  place: number;
  predictions: number;
}

export const FACES = [2, 3, 4, 5, 6];
/** Ones are wild. */
export const matches = (die: number, face: number) => die === face || die === 1;
export const isHigher = (bid: Bid, last?: Bid) => !last || bid.count > last.count || (bid.count === last.count && bid.face > last.face);
/** The smallest bid that beats the last one. */
export const nextBid = (last?: Bid): Bid =>
  !last ? { count: 1, face: 2 } : last.face < 6 ? { count: last.count, face: last.face + 1 } : { count: last.count + 1, face: 2 };
