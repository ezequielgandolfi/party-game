import type { ScorePhone, ScoresTv } from '../common/view.ts';

/** 0 is the Red Line, above on the TV, and 1 is the Blue Line, below. */
export type Side = 0 | 1;
export const LINES = ['Red Line', 'Blue Line'] as const;
export const other = (side: Side): Side => (side ? 0 : 1);

export interface Card {
  id: string;
  text: string;
  /** What it looks like, for `figure` in `src/client/lib/trolley.ts`. */
  look: string;
}

export interface Detail {
  id: string;
  text: string;
  nice: boolean;
}

/** In this order. The cards appear in `board`, and the details in `pin`. */
export type TrolleyStage = 'cast' | 'board' | 'detail' | 'pin' | 'talk' | 'free' | 'lever' | 'go' | 'crash' | 'result';

export interface FigureView extends Card {
  terrible: boolean;
  by: string;
  detail?: { text: string; by: string };
}

export interface ResultView {
  /** Who guessed what the driver would do. */
  guessed: string[];
  guessers: number;
  driverPoints: number;
}

export interface TrolleyTv extends ScoresTv {
  stage: TrolleyStage;
  number: number;
  of: number;
  driver: string;
  mood?: string;
  teams: [string[], string[]];
  tracks: [FigureView[], FigureView[]];
  /** Cards on each track once all of them are there. */
  places: number;
  done: string[];
  /** The card or detail that just appeared. */
  newest?: string;
  speaker?: Side;
  objections: string[];
  /** From -1, the Red Line, to 1, the Blue Line. */
  lever: number;
  hit?: Side;
  /** The one that Norbert mourns. */
  victim?: string;
  result?: ResultView;
}

/** What this player has to do now in `cast` and `detail`. */
export type Task = 'mood' | 'good' | 'terrible' | 'detail';

export interface TargetView extends Card {
  side: Side;
  taken: boolean;
}

export interface TrolleyPhone extends ScorePhone {
  stage: TrolleyStage;
  driver: string;
  /** None for the driver. */
  side?: Side;
  mood?: string;
  task?: Task;
  /** How many tasks this player still has in this stage, with this one, out of how many. */
  left: number;
  tasks: number;
  hand: { id: string; text: string; look?: string }[];
  targets: TargetView[];
  speaker?: Side;
  mayStop: boolean;
  enough: boolean;
  objected: boolean;
  guess?: Side;
  hit?: Side;
  points?: number;
  /** Why this player got points. */
  why?: string;
}

/** What `ctx.stream` sends to the TV. */
export interface TrolleyStream {
  lever?: number;
  bell?: boolean;
  wave?: Side;
}
