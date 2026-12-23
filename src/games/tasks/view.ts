import type { ScorePhone, ScoresTv } from '../common/view.ts';

export interface PhotoView {
  /** Part of its address: `/photo/<room>/<id>`. */
  id: string;
  /** Filled in once the medals are out. */
  author?: string;
  gold: number;
  silver: number;
  points: number;
  best: boolean;
}

export interface TasksTv extends ScoresTv {
  round: number;
  rounds: number;
  multiplier: number;
  task: string;
  done: string[];
  photos: PhotoView[];
  /** The one on show in the gallery. */
  showing: number;
  late: boolean;
}

export interface TasksPhone extends ScorePhone {
  task: string;
  photo?: string;
  finished: boolean;
  late: boolean;
  others: string[];
  /** How many medals this player can give. */
  medals: number;
  given?: string[];
  points: number;
}
