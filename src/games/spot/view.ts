import type { Change, Room, Thing } from './rooms.ts';

export const FIX_POINTS = 100;
export const WRONG_POINTS = 25;
export const SURVIVE_POINTS = 200;
/** This many at the same time end the night. */
export const MOST_TROUBLES = 4;

export interface NoticeView {
  n: number;
  who: string;
  room: string;
  change: Change;
  right: boolean;
}

export interface SpotTv {
  stage: 'tour' | 'night';
  camera: number;
  /** Counts up whenever the picture has to flicker. */
  cut: number;
  room: Pick<Room, 'id' | 'name' | 'wall' | 'floor' | 'pattern'>;
  things: Thing[];
  rooms: string[];
  troubles: number;
  notice?: NoticeView;
  seats: { id: string; score: number; fixed: number }[];
}

export interface SpotPhone {
  rooms: string[];
  camera: number;
  /** The ms until this player may report again. */
  locked: number;
  /** The ms until the camera can be changed again. */
  busy: number;
  last?: { n: number; right: boolean; text: string };
  score: number;
}

export interface MorningTv {
  survived: boolean;
  fixed: number;
  missed: { room: string; text: string }[];
}
