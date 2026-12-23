import type { AccusationPhone, AccusationTv } from '../common/view.ts';

export type Weather = 'sun' | 'cloud' | 'rain';
/** Water that each person brings home. */
export const WATER: Record<Weather, number> = { sun: 1, cloud: 2, rain: 3 };
export const WEATHER_NAMES: Record<Weather, string> = { sun: 'Dry sun', cloud: 'Clouds', rain: 'Rain' };

/** Logs that a place on the raft costs. */
export const LOGS = 7;
export const MOST_LOGS = 6;
/** The chance of a snake for each extra log. */
export const SNAKES = [0.08, 0.12, 0.18, 0.26, 0.36];
/** Nobody can be sent away, and nobody can leave, before this day. */
export const FIRST_VOTE = 3;
export const HAND = 5;

export const POINTS = { escape: 40, cult: 30, brought: 1, hidden: 3, saviour: 5 };

export type Job = 'fish' | 'water' | 'wood' | 'wreck';
export type Deed = 'basket' | 'drift' | 'crab' | 'squall' | 'nut';
export type Goal = 'home' | 'cult';
/** Where somebody stands on the beach. */
export type Spot = Job | 'camp' | 'bed' | 'away';

export const DEEDS: Record<Deed, { name: string; text: string; kind: boolean }> = {
  basket: { name: 'Fruit basket', text: '+1 food, +1 water', kind: true },
  drift: { name: 'Driftwood', text: '+2 logs', kind: true },
  crab: { name: 'Greedy crab', text: '-1 food, -1 water', kind: false },
  squall: { name: 'Tiny storm', text: '-3 logs', kind: false },
  nut: { name: 'Falling coconut', text: '1 person cannot vote', kind: false },
};

export type ItemId =
  | 'bottle' | 'sardines' | 'coconut' | 'basket' | 'barrel' | 'door' | 'mattress' | 'axe' | 'rod' | 'umbrella' | 'boots' | 'torch'
  | 'map' | 'barometer' | 'radio' | 'megaphone' | 'whistle' | 'pan' | 'hat' | 'ring' | 'banana' | 'parrot' | 'coffee' | 'ukulele';

export interface Item {
  name: string;
  /** What it does, for its owner. */
  text: string;
  /** Copies in the wreck. */
  copies: number;
  /** `share`: for the player or for everybody. `player`: against somebody. */
  aim?: 'share' | 'player';
  food?: number;
  water?: number;
  useless?: boolean;
}

export const ITEMS: Record<ItemId, Item> = {
  bottle: { name: 'Bottle of water', text: '1 water. For everybody, or only for you when there is not enough.', copies: 4, aim: 'share', water: 1 },
  sardines: { name: 'Tin of sardines', text: '1 food. For everybody, or only for you when there is not enough.', copies: 4, aim: 'share', food: 1 },
  coconut: { name: 'Coconut', text: '1 food and 1 water. For everybody, or only for you when there is not enough.', copies: 3, aim: 'share', food: 1, water: 1 },
  basket: { name: 'Picnic basket', text: '3 food for everybody.', copies: 1, food: 3 },
  barrel: { name: 'Rain barrel', text: '3 water for everybody.', copies: 1, water: 3 },
  door: { name: 'Floating door', text: '3 logs for the raft. There was room for two on it.', copies: 2 },
  mattress: { name: 'Air mattress', text: '1 more place on the raft, right now.', copies: 1 },
  axe: { name: 'Axe', text: 'Every time you chop wood, you bring 1 extra log.', copies: 1 },
  rod: { name: 'Fishing rod', text: 'Every time you fish, you catch 1 extra fish.', copies: 1 },
  umbrella: { name: 'Broken umbrella', text: 'Every time you fetch water, you bring 1 extra. It is upside down.', copies: 1 },
  boots: { name: 'Rubber boots', text: 'Snakes cannot bite you any more.', copies: 1 },
  torch: { name: 'Torch', text: 'Look into the bag of another player. Only you see it.', copies: 2, aim: 'player' },
  map: { name: 'Map of the wreck', text: 'You find 2 new items at once.', copies: 1 },
  barometer: { name: 'Barometer', text: 'Your phone tells you the exact day of the storm. Share it, or lie.', copies: 2 },
  radio: { name: 'Old radio', text: 'Everybody hears the real weather of the next 2 days.', copies: 1 },
  megaphone: { name: 'Megaphone', text: 'Your vote counts double tonight.', copies: 2 },
  whistle: { name: 'Whistle', text: 'Send somebody off. They cannot vote tonight.', copies: 1, aim: 'player' },
  pan: { name: 'Frying pan', text: 'Bonk. Somebody has a headache and rests tomorrow.', copies: 1, aim: 'player' },
  hat: { name: 'Hat of the captain', text: 'Nobody can vote against you tonight.', copies: 2 },
  ring: { name: 'Duck swimming ring', text: 'You float behind the raft, so you never need a place on it.', copies: 1 },
  banana: { name: 'Banana', text: 'The monkey is your friend. It never steals from the camp again.', copies: 1 },
  parrot: { name: 'Honest parrot', text: 'It tells everybody how much is hidden in all the bags together.', copies: 1 },
  coffee: { name: 'Coffee machine', text: 'It needs electricity. It does nothing at all.', copies: 1, useless: true },
  ukulele: { name: 'Ukulele', text: 'You play a song. It has no effect, and it is not short.', copies: 1, useless: true },
};

export const fish = (n: number) => `${n} fish`;
export const logs = (n: number) => `${n} log${n === 1 ? '' : 's'}`;
export const places = (n: number) => `${n} place${n === 1 ? '' : 's'}`;

export type Stage = 'morning' | 'choose' | 'day' | 'talk' | 'short' | 'dinner' | 'exile' | 'sail' | 'truth';
export type Kind = 'go' | 'deed' | 'fish' | 'fishIn' | 'water' | 'waterIn' | 'wood' | 'snake' | 'wreck' | 'place';

/** What is missing for tonight. */
export interface Lack { food: number; water: number; place: number }
export interface Bag { food: number; water: number }

export interface PersonView {
  id: string;
  out: boolean;
  spot: Spot;
  ready: boolean;
  /** Logs that they carry home, during `wood`. */
  logs?: number;
  bitten: boolean;
  hat: boolean;
  loud: boolean;
  muted: boolean;
  ring: boolean;
  gear: ItemId[];
}

export interface ShowView { key: number; by?: string; item?: ItemId; target?: string; title: string; text: string }

export interface IslandTv {
  stage: Stage;
  kind?: Kind;
  deed?: Deed;
  title: string;
  sub: string;
  day: number;
  /** The days on which the storm may come. The same twice, once it is known. */
  storm: [from: number, to: number];
  weather: Weather;
  forecast?: { weather: Weather; sure: boolean };
  food: number;
  water: number;
  logs: number;
  places: number;
  people: PersonView[];
  lack?: Lack;
  /** How many want to leave tonight, if that is possible. */
  leave?: { yes: number; needed: number };
  show?: ShowView;
  exiled?: { ids: string[]; bag: Bag; items: ItemId[] };
  escaped?: string[];
  truth?: TruthView;
}

export interface TruthView {
  /** Rations that each player hid, the greediest first. */
  hid: { id: string; count: number }[];
  monkey: number;
  cult: { id: string; won: boolean }[];
}

export interface IslandVoteTv {
  why: 'food' | 'raft' | 'tie' | 'save';
  title: string;
  sub: string;
  board: AccusationTv;
  guilty: string[];
  lack?: Lack;
}

export interface JobView {
  job: Job;
  /** Fish, water or logs so far. */
  got: number;
  item?: ItemId;
  bitten: boolean;
  kept: boolean;
  done: boolean;
}

export interface OutcastView {
  goal?: Goal;
  /** Can still choose a goal. */
  open: boolean;
  deed?: Deed;
  /** An item that somebody has. */
  seen?: { id: string; item: ItemId };
  /** Messages for a bottle, until one is sent. */
  messages: string[];
}

export interface IslandPhone {
  stage: Stage;
  day: number;
  weather: Weather;
  food: number;
  water: number;
  places: number;
  people: string[];
  out: boolean;
  bag: Bag;
  items: ItemId[];
  /** Things that only this player knows. */
  notes: string[];
  resting: boolean;
  job?: JobView;
  /** Added by gear to each kind of work. */
  extra: Record<'fish' | 'water' | 'wood', number>;
  boots: boolean;
  ready: boolean;
  wantsLeave: boolean;
  canLeave: boolean;
  lastDay: boolean;
  lack?: Lack;
  /** Own rations put on the table tonight. */
  own: Bag;
  safe: boolean;
  outcast?: OutcastView;
  escaped?: boolean;
}

export interface IslandVotePhone { why: IslandVoteTv['why']; vote: AccusationPhone }
