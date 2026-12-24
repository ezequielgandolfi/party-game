import type { Kind } from '../spot/rooms.ts';

export const ROOMS = 3;
export const FIND_POINTS = 5;
export const LOCK_POINTS = 20;
export const OUT_POINTS = 100;
export const MINUTE_POINTS = 10;
export const WRONG_POINTS = 10;
export const HINT_POINTS = 20;

/** The furniture that can hide something. */
export const FURNITURE: Partial<Record<Kind, string>> = {
  fridge: 'fridge', stove: 'oven', washer: 'washer', basket: 'basket', piano: 'piano', bath: 'bathtub', toilet: 'toilet', basin: 'sink', bookcase: 'bookcase', chest: 'chest', suitcase: 'suitcase',
  bin: 'bin', barrel: 'barrel', desk: 'desk', vending: 'snack bar', dresser: 'dresser', boiler: 'boiler', armour: 'armour', wardrobe: 'wardrobe', sofa: 'sofa', armchair: 'armchair', bed: 'bed',
  plant: 'plant', moose: 'moose', statue: 'statue', gramophone: 'gramophone',
};

export const ITEMS = {
  redKey: 'Red key', blueKey: 'Blue key', greenKey: 'Green key', oil: 'Bottle of oil', cheese: 'Cheese', glove: 'Oven glove', hammer: 'Hammer', umbrella: 'Umbrella', coin: 'Coin',
  torch: 'Empty torch', battery: 'Battery', light: 'Torch with light', stick: 'Stick', magnet: 'Magnet', rod: 'Magnet on a stick', brush: 'Dry brush', soap: 'Soap', scrub: 'Soapy brush', rope: 'Rope', hook: 'Hook', grapple: 'Hook on a rope',
};
export type ItemId = keyof typeof ITEMS;
export const RECIPES: [a: ItemId, b: ItemId, makes: ItemId][] = [['torch', 'battery', 'light'], ['stick', 'magnet', 'rod'], ['brush', 'soap', 'scrub'], ['rope', 'hook', 'grapple']];

/** What a lock that needs a thing looks like. */
export const TROUBLES: Partial<Record<ItemId, string>> = {
  redKey: 'It has a red lock.', blueKey: 'It has a blue lock.', greenKey: 'It has a green lock.', oil: 'It is so rusty that nothing moves.', cheese: 'An angry mouse sits in front of it. It looks hungry.', glove: 'It is far too hot to touch.',
  hammer: 'Somebody put a thick layer of plaster on it.', umbrella: 'It is raining in there. Nobody knows why.', coin: 'There is a small slot. It says: pay first.', light: 'It is completely dark inside.', rod: 'Something made of iron fell deep down behind it.',
  scrub: 'It is so dirty that the handle has disappeared.', grapple: 'The handle is up near the ceiling.',
};

/** The things on the shelf of the TV, which some codes count. */
export const SHELF = ['duck', 'cup', 'hat', 'candle', 'shoe', 'ball', 'bird', 'flower'] as const;
export const PLURALS: Record<(typeof SHELF)[number], string> = { duck: 'ducks', cup: 'cups', hat: 'hats', candle: 'candles', shoe: 'shoes', ball: 'balls', bird: 'birds', flower: 'flowers' };
export const FLAGS = [{ name: 'red', color: '#e2452f' }, { name: 'blue', color: '#4a90e8' }, { name: 'green', color: '#43b05c' }, { name: 'yellow', color: '#ffc63a' }];

export interface Scenery {
  clock: { hour: number; minute: number };
  /** Indexes of `FLAGS`, from left to right. */
  flags: number[];
  /** Indexes of `SHELF`. */
  shelf: number[];
}

export interface SpotTv {
  id: number;
  kind: Kind;
  name: string;
  color: string;
  owner: string;
  state: 'closed' | 'locked' | 'code' | 'open';
}

interface Common {
  stage: 'search' | 'out' | 'late';
  round: number;
  bag: ItemId[];
}

export interface LockedTv extends Common, Scenery {
  name: string;
  wall: string;
  spots: SpotTv[];
  scores: { id: string; score: number }[];
  /** The last thing that somebody did. */
  event?: { n: number; id: string; text: string; spot?: number; good: boolean };
  points: number;
}

export interface SpotPhone extends SpotTv {
  /** What is wrong with it, if it needs a thing. */
  trouble?: string;
  /** What was in there. */
  found?: { items: ItemId[]; notes: string[]; joke?: string };
}

export interface LockedPhone extends Common {
  spots: SpotPhone[];
  /** How many numbers the door needs. */
  digits: number;
  codes: Record<number, number>;
  score: number;
  hint?: string;
  alone: boolean;
}

/** The id of the door, next to those of the furniture. */
export const DOOR = -1;
