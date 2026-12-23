export type Disc = 'flower' | 'skull';
export type SkullsPhase = 'place' | 'turn' | 'flip' | 'success' | 'fail' | 'lose';

export const WINS = 2;

export interface MatView {
  id: string;
  /** From the bottom of the stack to the top. `down` is still face down. */
  mat: (Disc | 'down')[];
  /** Discs that aren't on the mat. */
  hand: number;
  wins: number;
  bid?: number;
  passed: boolean;
  out: boolean;
  ready: boolean;
}

export interface SkullsTv {
  phase: SkullsPhase;
  round: number;
  seats: MatView[];
  total: number;
  /** Whose turn it is to bid, flip or lose a disc. */
  turn?: string;
  bid?: { count: number; by: string };
  flipped: number;
  /** Whose skull it was. */
  trap?: string;
}

export interface SkullsPhone extends Omit<SkullsTv, 'seats'> {
  hand: Disc[];
  mat: Disc[];
  wins: number;
  out: boolean;
  passed: boolean;
  /** Mats that this player can flip, with the discs left on each. */
  targets: { id: string; left: number }[];
  /** The disc that was just lost. Nobody else knows. */
  lost?: Disc;
}
