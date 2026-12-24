import type { Effect, Item, SettingId } from './scenes.ts';

export const START_HEARTS = 3;
export const MOST_HEARTS = 5;
/** For whoever voted for something that ended well, and against something that did not. */
export const GOOD_POINTS = 50;
export const WARNED_POINTS = 20;
export const ALIVE_POINTS = 100;
export const COIN_POINTS = 10;

export interface OptionView {
  label: string;
  /** The item that this one uses up. */
  needs?: Item;
}

export interface AdventureStep {
  stage: 'opening' | 'vote' | 'outcome' | 'end';
  step: number;
  steps: number;
  options: OptionView[];
  chosen?: number;
}

export interface AdventureTv extends AdventureStep {
  setting: SettingId;
  title: string;
  hearts: number;
  coins: number;
  items: Item[];
  text: string;
  art: string[];
  party: string[];
  voted: string[];
  /** Who voted for each option, once that is no secret any more. */
  votes?: string[][];
  effect?: Effect;
  alive: boolean;
}

export interface AdventurePhone extends AdventureStep {
  vote?: number;
  gained: number;
}
