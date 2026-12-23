/** The field in the pixels of the TV. Positions are the middle of each sheep. */
export const FIELD = { width: 1800, height: 690 };
export const PLACES = {
  flowers: { x: 220, y: 140, label: 'Red flowers' },
  hay: { x: 900, y: 130, label: 'Hay' },
  gate: { x: 1580, y: 130, label: 'Gate' },
  scarecrow: { x: 560, y: 350, label: 'Scarecrow' },
  tree: { x: 230, y: 560, label: 'Tree' },
  trough: { x: 960, y: 570, label: 'Trough' },
  pond: { x: 1480, y: 540, label: 'Pond' },
} as const;
export type PlaceId = keyof typeof PLACES;
export const PLACE_RADIUS = 130;

/** Bits of the third number of each sheep in the stream. */
export const FLAG = { graze: 1, walk: 2, left: 4, bleat: 8, gone: 16, innocent: 32, aimed: 64 };

/** The stream: x, y and flags of every sheep, and then x, y and direction of the dog if it's around. */
export type Flock = number[];

export interface CaughtView {
  sheep: number;
  player: string;
}

export interface SheepTv {
  round: number;
  rounds: number;
  sheep: number;
  jobsDone: number;
  jobs: number;
  /** Players caught in this round, the oldest first. */
  caught: CaughtView[];
  news?: string;
  bell: boolean;
  /** Only at the end of a round. */
  reveal?: { flock: Flock; players: CaughtView[] };
}

export interface JobView {
  text: string;
  done: boolean;
  /** While it's being done. */
  hold?: { endsIn: number; total: number };
}

export interface SheepPhone {
  /** Index of the own sheep. Missing for a moment after being caught. */
  sheep?: number;
  count: number;
  jobs: JobView[];
  tags: number;
  /** The sheep this player is pointing at. */
  aim?: number;
  /** Sheep that can't be tagged. */
  closed: number[];
  result?: string;
}
