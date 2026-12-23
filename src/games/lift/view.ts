export type LiftPhase = 'choose' | 'reveal' | 'enter' | 'pick' | 'overload' | 'blame' | 'end';

export const LETTERS = ['A', 'B', 'C', 'D'];

/** How many complaints a passenger causes. */
export const complaintsOf = (n: number) => (n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1);
export const complaintsIn = (people: number[]) => people.reduce((sum, n) => sum + complaintsOf(n), 0);

/** The lift whose last passenger is the closest one below `n`, or -1 if all of them are higher. */
export function liftFor(lasts: number[], n: number) {
  const below = Math.max(0, ...lasts.filter((last) => last < n));
  return below ? lasts.indexOf(below) : -1;
}

export const complaints = (n: number) => `${n} complaint${n === 1 ? '' : 's'}`;

export interface RowView {
  id: string;
  total: number;
  /** Has chosen, during `choose`. */
  ready: boolean;
  /** The passenger of this turn, once everybody has chosen. */
  card?: number;
  /** Where it went. */
  lift?: number;
}

export interface BlameView {
  id: string;
  lift: number;
  points: number;
  why: 'full' | 'low';
}

export interface LiftTv {
  phase: LiftPhase;
  round: number;
  rounds: number;
  /** Passengers that each player still has. */
  left: number;
  /** Changes the faces of the ordinary passengers. */
  faces: number;
  lifts: number[][];
  /** In each lift. One passenger more overloads it. */
  places: number;
  /** In the order in which they enter, once that is known. */
  rows: RowView[];
  now?: { id: string; card: number; lift?: number };
  blame?: BlameView;
}

export interface LiftPhone {
  phase: LiftPhase;
  faces: number;
  lifts: number[][];
  /** In each lift. One passenger more overloads it. */
  places: number;
  hand: number[];
  total: number;
  sent?: number;
  /** The time was up, so the hotel chose. */
  late: boolean;
  /** Where the passenger of this turn went. */
  lift?: number;
  now?: { id: string; card: number };
  /** Has to choose a lift to empty. */
  mustPick: boolean;
  blame?: BlameView;
}
