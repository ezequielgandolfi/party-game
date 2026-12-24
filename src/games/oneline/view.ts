import type { Stroke } from '../../shared/drawing.ts';
import type { AccusationPhone, AccusationTv, ScorePhone, ScoresTv } from '../common/view.ts';

export const POINTS = { escaped: 1000, guessed: 750, artist: 500, vote: 250, early: 100 };

export interface Line extends Stroke {
  by: string;
}

/** How long one line takes when the whole drawing is shown again. */
export const lineMs = (lines: number) => (lines > 14 ? 480 : 700);
export const replayMs = (lines: number) => 900 + lines * lineMs(lines);

/** Up to this many players, there is room for the drawing next to the votes. */
export const VOTERS_WITH_PICTURE = 6;

export type Stage = 'suspense' | 'innocent' | 'fraud' | 'choosing' | 'said' | 'right' | 'wrong' | 'replay' | 'done';

export interface OnelineTv extends Partial<ScoresTv> {
  round: number;
  rounds: number;
  subject: string;
  /** In the order in which they draw. */
  order: string[];
  lap: number;
  laps: number;
  /** Only while they draw. */
  artist?: string;
  next?: string;
  talking: boolean;
  lines: Line[];
  /** A line that was not finished yet when this was sent. */
  ink?: Stroke;
  ready: string[];
  vote?: AccusationTv;
  accused: string[];
  stage?: Stage;
  /** Only once everybody may know. */
  fraud?: string;
  caught?: boolean;
  guess?: string;
  word?: string;
}

/** What the secret card says. The fraud has no word. */
export interface CardView {
  word?: string;
  first: boolean;
}

export interface OnelinePhone extends Partial<ScorePhone> {
  subject: string;
  card?: CardView;
  turn: number;
  /** Everybody who plays, with their ink. */
  artists: { id: string; ink: number }[];
  artist?: string;
  next?: string;
  lines: Stroke[];
  mark?: string;
  ready: boolean;
  vote?: AccusationPhone;
  /** Only for the fraud, after being caught. */
  options?: string[];
  guess?: string;
  result?: { word: string; fraud: string; notes: string[] };
}
