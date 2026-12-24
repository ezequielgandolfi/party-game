export const WOUNDS = 3;
export const REAL = 3;
export const EMPTY = 5;
/** All amounts are in thousands of dollars. */
export const PRIDE = 5;
/** What a hit takes from the cash of the victim, at most. */
export const ROBBED = 20;
export const KIT_SALE = 10;
export const BET = 5;
export const HAUNT = 10;
const DIAMONDS = [0, 5, 14, 27, 44, 65, 90];
const PAINTINGS = [0, 2, 12, 36, 70, 110, 150];

/** Each one beyond the table. */
const MORE = 15;
const worthOf = (table: number[], count: number) => {
  const last = table.length - 1;
  return table[Math.min(count, last)] + Math.max(0, count - last) * MORE;
};
export const diamondsWorth = (count: number) => worthOf(DIAMONDS, count);
export const paintingsWorth = (count: number) => worthOf(PAINTINGS, count);

export type LootKind = 'note5' | 'note10' | 'note20' | 'diamond' | 'painting' | 'kit' | 'bullet' | 'hat';
export const LOOT_NAMES: Record<LootKind, string> = {
  note5: '$5k', note10: '$10k', note20: '$20k', diamond: 'Diamond', painting: 'Painting', kit: 'First aid', bullet: 'Real shot', hat: 'Boss hat',
};
export const NOTES: Partial<Record<LootKind, number>> = { note5: 5, note10: 10, note20: 20 };
export const money = (n: number) => (n < 0 ? `-$${-n}k` : n ? `$${n}k` : '$0');

export interface LootView { id: number; kind: LootKind }
export interface Pile { cash: number; diamonds: number; paintings: number }
export type HeistPhase = 'plan' | 'count' | 'order' | 'nerve' | 'shots' | 'loot';
export type StepKind =
  | 'arrive' | 'count' | 'aimed' | 'bets' | 'ask' | 'order' | 'obey' | 'nerve' | 'draw' | 'bang' | 'click' | 'miss' | 'jam'
  | 'standing' | 'turn' | 'take' | 'all' | 'nobody';

/** One thing that happens in the warehouse. The rest of the view is already as it is afterwards. */
export interface StepView {
  /** Different for every step. */
  n: number;
  kind: StepKind;
  /** Who does it. */
  id?: string;
  /** Who it happens to. */
  to?: string;
  ids?: string[];
  loot?: LootView[];
  /** What the loot changed, such as "+$10k". */
  note?: string;
  /** From 3 down to 1. */
  count?: number;
  /** The victim is out of the shoot-out. */
  out?: boolean;
  /** The shot that hit nobody was real. */
  real?: boolean;
}

export interface GangView {
  id: string;
  wounds: number;
  out: boolean;
  /** How often this player ducked. */
  ducks: number;
  pile: Pile;
  /** Real shots that everybody has seen, and how many there can be at most. */
  fired: number;
  reals: number;
  ready: boolean;
  /** Until the shot. */
  target?: string;
  nerve?: 'duck' | 'stay';
  hit: boolean;
}

export interface HeistTv {
  phase: HeistPhase;
  kind: StepKind;
  round: number;
  rounds: number;
  boss: string;
  gang: GangView[];
  loot: LootView[];
  step: StepView;
}

export interface AuditTv {
  /** Which part is being counted. */
  part: 'cash' | 'diamonds' | 'paintings' | 'pride';
  people: { id: string; out: boolean; count: number; change: number; total: number }[];
}

export interface OfferedLoot { kind: LootKind; count: number; note: string }

export interface HeistPhone {
  phase: HeistPhase | 'audit';
  kind?: StepKind;
  round: number;
  out: boolean;
  wounds: number;
  pile: Pile;
  ducks: number;
  total: number;
  shots: { real: number; empty: number };
  /** What this player loaded. */
  loaded?: 'real' | 'empty';
  target?: string;
  /** Who can be chosen now. */
  people?: string[];
  /** A ghost's choice of this step. */
  chosen?: string;
  /** Who aims at this player. */
  threats?: string[];
  nerve?: 'duck' | 'stay';
  /** For the boss. */
  order?: { who: string; to: string[] }[];
  boss: boolean;
  /** Set for whoever takes loot now. */
  offer?: OfferedLoot[];
  hit: boolean;
  step?: StepView;
}
