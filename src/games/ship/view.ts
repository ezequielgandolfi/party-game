import type { TimerView } from '../../shared/protocol.ts';
import type { Control } from './controls.ts';

export type Twist = 'none' | 'flip' | 'wobble';

export interface ShipCommon {
  sector: number;
  sectors: number;
  hull: number;
  maxHull: number;
  twist: Twist;
  meteor?: TimerView;
}

export interface ShipTv extends ShipCommon {
  progress: number;
  goal: number;
  /** Changes on every hit, so the TV knows when to shake. */
  hits: number;
  shields: string[];
  stars: number;
}

export interface ShipPhone extends ShipCommon {
  controls: Control[];
  order?: { id: number; text: string; timer: TimerView };
  taps: number;
  tapsNeeded: number;
  lastResult?: { id: number; ok: boolean };
}
