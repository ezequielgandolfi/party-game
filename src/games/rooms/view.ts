export const MONSTERS = ['ghost', 'mummy', 'spider', 'skeleton', 'pumpkin'] as const;
export type MonsterId = (typeof MONSTERS)[number];

export interface RoomView {
  /** Treasure that was found here. */
  value?: number;
  /** What nobody could split, still on the floor. */
  left: number;
  monster?: MonsterId;
}

/** After the choices: who left with how much, and who lost it all. */
export interface ExplorerView {
  id: string;
  inside: boolean;
  carried: number;
  /** What was brought home from this house. */
  saved?: number;
  /** Everything brought home so far. */
  total: number;
  fate?: 'leaves' | 'stays' | 'scared';
}

export type RoomsPhase = 'open' | 'choose' | 'leave' | 'scared';

export interface RoomsTv {
  phase: RoomsPhase;
  house: number;
  houses: number;
  name: string;
  rooms: RoomView[];
  floor: number;
  explorers: ExplorerView[];
  done: string[];
}

export interface RoomsPhone {
  phase: RoomsPhase;
  inside: boolean;
  carried: number;
  floor: number;
  saved?: number;
  lost?: number;
  choice?: 'leave' | 'stay';
  met: MonsterId[];
  /** For juniors: how likely the next door is to end it. */
  danger?: 'none' | 'low' | 'medium' | 'high';
}
