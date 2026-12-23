import type { ScorePhone, ScoresTv } from '../common/view.ts';

export const SLOTS = 5;
/** How many carriages a bandit can run on the roof. */
export const RUN = 3;
export const PIE_BONUS = 1000;
export const HORSES = 500;

export type Card = 'walk' | 'climb' | 'grab' | 'punch' | 'pie' | 'sheriff' | 'messy';
/** 1 is towards the locomotive, on the right. */
export type Way = 1 | -1;
export const needsWay = (card: Card) => card === 'walk' || card === 'sheriff';

export interface HandCard { id: string; card: Card }
export interface Planned extends HandCard { way?: Way }

export type Slot = 'open' | 'tunnel';
export type LootKind = 'purse' | 'jewel' | 'box';
export type TrainPhase = 'plan' | 'swap' | 'play' | 'event' | 'bonus';

export type EventId = 'brake' | 'cow' | 'angry' | 'grannies' | 'bridge' | 'lucky' | 'rich' | 'horses';
export const EVENTS: Record<EventId, { name: string; text: string }> = {
  brake: { name: 'Sudden brake', text: 'Everybody on the roof slides one carriage forward.' },
  cow: { name: 'Cow on the rails', text: 'Everybody drops their smallest loot.' },
  angry: { name: 'Angry sheriff', text: 'A pie for everybody up to one carriage away from him.' },
  grannies: { name: 'Grandmothers fight back', text: 'Everybody inside the train gets a pie.' },
  bridge: { name: 'Low bridge', text: 'Everybody on the roof has to go inside.' },
  lucky: { name: 'Nobody is looking', text: 'If you are alone in your place, you take the best loot there.' },
  rich: { name: 'Rich passengers', text: 'New loot arrives in every carriage.' },
  horses: { name: 'The horses are waiting', text: `$${HORSES} for everybody in or on carriage 1. Then it is over.` },
};

export type StepKind =
  | 'ready' | 'slot' | 'walk' | 'bump' | 'choose' | 'climb' | 'grab' | 'grabNothing' | 'punch' | 'punchNothing'
  | 'pie' | 'pieMiss' | 'sheriff' | 'wipe' | 'caught' | 'event' | 'after' | 'bonus';

/** One thing that happens on the train. The rest of the view is already as it is afterwards. */
export interface StepView {
  /** Different for every step. */
  n: number;
  kind: StepKind;
  /** Who does it. */
  id?: string;
  card?: Planned;
  /** Who it happens to. */
  ids?: string[];
  loot?: { kind: LootKind; value: number };
  /** The carriage where it ends. */
  car?: number;
  roof?: boolean;
  way?: Way;
  /** The sheriff could not go the way that was planned. */
  turned?: boolean;
  slot?: number;
  tunnel?: boolean;
  event?: EventId;
  hits?: number;
}

export interface BanditView {
  id: string;
  car: number;
  roof: boolean;
  money: number;
  mess: number;
  pies: number;
  ready: boolean;
  /** Empty while planning. Cards in a tunnel stay hidden until they are played. */
  plan: (Planned | 'hidden')[];
}

export interface LootView { id: number; kind: LootKind; value: number; car: number; roof: boolean }

export interface TrainTv extends ScoresTv {
  phase: TrainPhase;
  kind?: StepKind;
  round: number;
  rounds: number;
  event: EventId;
  slots: Slot[];
  /** Without the locomotive, which has this number as its place. */
  cars: number;
  sheriff: number;
  /** In the order of play. */
  bandits: BanditView[];
  loot: LootView[];
  step?: StepView;
  /** The card that is being played. */
  now?: { id: string; slot: number };
}

export interface TrainPhone extends ScorePhone {
  phase: TrainPhase;
  kind?: StepKind;
  round: number;
  event: EventId;
  slots: Slot[];
  cars: number;
  sheriff: number;
  car: number;
  roof: boolean;
  mess: number;
  pies: number;
  /** In the order of play, from 1. */
  turn: number;
  hand: HandCard[];
  /** What this player sent. */
  plan?: Planned[];
  /** The time was up, so Norbert finished the plan. */
  late: boolean;
  /** May still swap a card in a tunnel. */
  maySwap: boolean;
  /** Has to choose how far to run, up to this many carriages. */
  reach?: { most: number; way: Way };
  step?: StepView;
  slot?: number;
}

export const placeName = (car: number, cars: number) => (car >= cars ? 'the locomotive' : `carriage ${car + 1}`);
export const dollars = (n: number) => `$${n}`;
