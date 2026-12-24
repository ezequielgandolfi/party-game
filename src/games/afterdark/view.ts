export const WIDTH = 6;
export const HEIGHT = 5;
export const FLOORS = 3;
/** Shared by all, so more thieves need more of them. */
export const heartsFor = (thieves: number) => 2 + thieves;
/** How far somebody can go in one round. One room is silent, two make noise. */
export const RUN = 2;
export const SWITCH_POINTS = 20;
export const PAINTING_POINTS = 100;
export const CARRY_POINTS = 30;
export const ROUND_POINTS = 10;

export const GADGETS = {
  box: { name: 'Cardboard box', text: 'Stay where you are. Nobody can see you this round.' },
  duck: { name: 'Squeaky duck', text: 'Throw it into any room. The nearest guard goes there.' },
  skates: { name: 'Roller skates', text: 'Go up to 3 rooms without a sound.' },
  drill: { name: 'Silent drill', text: 'Go straight through a wall.' },
};
export type Gadget = keyof typeof GADGETS;

export interface GuardView {
  at: number;
  /** Where he goes next, and shines his torch now. */
  next: number;
  route: number[];
  /** A noise that he goes to look at. */
  goal?: number;
}

export interface ThiefView {
  id: string;
  at: number;
  /** `to` is missing for the box. */
  plan?: { to: number; gadget?: Gadget; loud: boolean };
  ready: boolean;
  gadgets: Gadget[];
  score: number;
}

export interface MuseumView {
  stage: 'plan' | 'act' | 'out' | 'late' | 'caught';
  floor: number;
  /** For each room, the open sides: 1 up, 2 right, 4 down, 8 left. */
  doors: number[];
  lift: number;
  switches: { room: number; off: boolean }[];
  painting: { room: number; by?: string };
  guards: GuardView[];
  /** The rooms that the guards see at any moment of this round, if nobody makes noise. */
  danger: number[];
  thieves: ThiefView[];
  hearts: number;
  roundsLeft: number;
  alarm: boolean;
}

export interface MuseumTv extends MuseumView {
  /** What happens in this round, for the animation. */
  act?: {
    thieves: { id: string; path: number[] }[];
    guards: number[][];
    /** The rooms with light, before the guards walk and after each of their steps. */
    lights: number[][];
    /** `step` 0 is before the guards walk. */
    seen: { id: string; room: number; step: number }[];
    noises: number[];
  };
}

export interface MuseumPhone extends MuseumView {
  me: string;
  /** Where this player can go, and how many rooms away it is. */
  reach: Record<number, number>;
  drill: number[];
  skates: number[];
}

export const STEP_MS = 650;
export const WALK_MS = 1000;
