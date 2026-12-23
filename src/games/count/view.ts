export type CountStage = 'play' | 'oops' | 'focus' | 'paused';

export interface CountCommon {
  level: number;
  levels: number;
  lives: number;
  focus: number;
  stage: CountStage;
  /** Names of players who lost their connection while holding cards. */
  away: string[];
  won: boolean;
}

export interface CountTv extends CountCommon {
  /** The last card on the pile, and who played it. */
  top?: { card: number; by?: string };
  hands: { id: string; cards: number }[];
  /** Cards that just left without being played in time. */
  gone: { id: string; card: number }[];
  /** Who wants to focus. */
  raised: string[];
  ready: string[];
  reward?: 'life' | 'focus';
}

export interface CountPhone extends CountCommon {
  /** The lowest first. */
  cards: number[];
  top?: number;
  ready: boolean;
  raised: boolean;
  /** How many others want to focus. */
  othersRaised: number;
}
