import type { Look } from '../desk/guests.ts';
import type { Brew, Day, Effect, Ingredient } from './brew.ts';

/** Marks in the notebook of the player: 1 is "no", 2 is "yes". */
export type Notes = Partial<Record<Ingredient, Partial<Record<Effect, 1 | 2>>>>;

export interface PotionsTv {
  /** `delivery` at the start of a day, `order` while the player thinks, `result` after a mix. */
  stage: 'delivery' | 'order' | 'result';
  day: number;
  /** What was delivered until now. */
  days: Pick<Day, 'ingredients' | 'effects'>[];
  /** The number of this customer today, from 1. */
  number: number;
  look: Look;
  says: string;
  wants: Effect[];
  /** Tries that went wrong. */
  tries: number;
  price: number;
  /** The oldest first. After a mix, the last one is the result. */
  log: Brew[];
  /** After a mix: paid and happy, gone without paying, or still waiting. */
  outcome?: 'served' | 'left' | 'again';
  score: number;
}
export interface PotionsPhone extends PotionsTv {
  notes: Notes;
}
