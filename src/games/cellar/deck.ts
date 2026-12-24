import { shuffle } from '../../server/random.ts';

export type CardKind = 'monster' | 'weapon' | 'potion';
export interface CellarCard {
  id: number;
  kind: CardKind;
  value: number;
  name: string;
}

/** Two for every strength, from 2 to 14. */
const MONSTERS = [
  ['Dust Bunny', 'Fluff'], ['Sock Moth', 'Damp Moth'], ['Shy Spider', 'Rude Spider'], ['Angry Sock', 'Lost Sock'], ['Wet Rat', 'Rat in a Hat'],
  ['Haunted Mop', 'Mop Without a Bucket'], ['Jam With Teeth', 'Old Soup'], ['Bin Goblin', 'Drain Goblin'], ['Boiler Ghost', 'Ghost of a Plumber'],
  ['Damp Knight', 'Rusty Knight'], ['Cheese That Moved', 'Cheese With Plans'], ['Grandfather Croc', 'Drain Crocodile'], ['Thing Behind the Boiler', 'Thing Under the Stairs'],
];
const WEAPONS = ['Wet Spoon', 'Rolled Newspaper', 'Slipper', 'Umbrella', 'Frying Pan', 'Garden Rake', 'Cricket Bat', 'Sacred Plunger', 'Vacuum Cleaner'];
const POTIONS = ['Old Biscuit', 'Warm Milk', 'Cold Tea', 'Plaster', 'Sandwich', 'Hot Tea', 'Chocolate', 'Whole Cake', 'Grandmother\'s Soup'];

const list = (kind: CardKind, names: string[]) => names.map((name, i) => ({ kind, value: i + 2, name }));

export const CARDS: CellarCard[] = [
  ...list('monster', MONSTERS.map(([name]) => name)), ...list('monster', MONSTERS.map(([, name]) => name)), ...list('weapon', WEAPONS), ...list('potion', POTIONS),
].map((card, id) => ({ id, ...card }));

/** What is special about a cellar. */
export interface Mood {
  id: string;
  name: string;
  text: string;
  health?: number;
  /** The strength of a weapon to start with. */
  armed?: number;
  /** How many potions work in each room. */
  potions?: number;
  /** Running away twice in a row is allowed. */
  coward?: boolean;
}

export const MOODS: Mood[] = [
  { id: 'plain', name: 'An ordinary cellar', text: 'Nothing special. It only wants to eat you.' },
  { id: 'armed', name: 'The umbrella stand', text: 'You start with an umbrella of 5.', armed: 5 },
  { id: 'lunch', name: 'After a good lunch', text: 'You start with 25 hearts.', health: 25 },
  { id: 'thirsty', name: 'The pantry', text: 'You can eat or drink twice in every room.', potions: 2 },
  { id: 'coward', name: 'The open door', text: 'You can run away as often as you like.', coward: true },
  { id: 'hungry', name: 'Before breakfast', text: 'You start with 16 hearts, but also a frying pan of 6.', health: 16, armed: 6 },
];

export const HEALTH = 20;
export const ROOM = 4;
export const POINTS = { out: 50, heart: 5 };

export interface Weapon {
  name: string;
  value: number;
  /** The strength of the last monster it hit. It only works on weaker ones now. */
  last?: number;
}

/** One player's way through a cellar. */
export interface Dive {
  mood: Mood;
  deck: number[];
  room: number[];
  health: number;
  most: number;
  weapon?: Weapon;
  eaten: number;
  /** Whether something in this room has been dealt with. */
  begun: boolean;
  /** Ran away from the room before this one. */
  ran: boolean;
  /** The strength of all monsters that are gone. */
  beaten: number;
  /** How many cards are gone. */
  depth: number;
  state: 'in' | 'dead' | 'out';
}

export type How = 'weapon' | 'hands' | 'take' | 'eat';
export interface Option {
  how: How;
  /** How the hearts change. */
  hearts: number;
}

function refill(dive: Dive) {
  if (dive.room.length > 1 || !dive.deck.length) return;
  dive.room.push(...dive.deck.splice(0, ROOM - dive.room.length));
  dive.eaten = 0;
  dive.begun = false;
}

export const newDeck = () => shuffle(CARDS.map((c) => c.id));

export function enter(order: number[], mood: Mood): Dive {
  const health = mood.health ?? HEALTH;
  const dive: Dive = {
    mood, deck: [...order], room: [], health, most: health, eaten: 0, begun: false, ran: false, beaten: 0, depth: 0, state: 'in',
    weapon: mood.armed ? { name: WEAPONS[mood.armed - 2], value: mood.armed } : undefined,
  };
  refill(dive);
  return dive;
}

/** What a player can do with a card of the room. */
export function optionsFor({ weapon, health, most, eaten, mood }: Pick<Dive, 'weapon' | 'health' | 'most' | 'eaten' | 'mood'>, id: number): Option[] {
  const { kind, value } = CARDS[id];
  if (kind === 'weapon') return [{ how: 'take', hearts: 0 }];
  if (kind === 'potion') return [{ how: 'eat', hearts: eaten >= (mood.potions ?? 1) ? 0 : Math.min(value, most - health) }];
  const hands: Option = { how: 'hands', hearts: -value };
  if (!weapon || (weapon.last !== undefined && value >= weapon.last)) return [hands];
  return [{ how: 'weapon', hearts: Math.min(0, weapon.value - value) }, hands];
}

export const canRun = ({ deck, begun, ran, mood }: Pick<Dive, 'deck' | 'begun' | 'ran' | 'mood'>) => deck.length > 0 && !begun && (!ran || Boolean(mood.coward));

/** Returns what happened, or nothing if it isn't possible. */
export function playCard(dive: Dive, id: number, how: How): Option | undefined {
  const option = dive.state === 'in' && dive.room.includes(id) ? optionsFor(dive, id).find((o) => o.how === how) : undefined;
  if (!option) return undefined;
  const { name, value, kind } = CARDS[id];
  dive.health = Math.max(0, dive.health + option.hearts);
  if (!dive.health) {
    dive.state = 'dead';
    return option;
  }
  if (kind === 'weapon') dive.weapon = { name, value };
  if (kind === 'potion') dive.eaten++;
  if (kind === 'monster') dive.beaten += value;
  if (how === 'weapon') dive.weapon = { ...dive.weapon!, last: value };
  dive.room = dive.room.filter((c) => c !== id);
  dive.begun = true;
  dive.depth++;
  if (dive.room.length <= 1) dive.ran = false;
  refill(dive);
  if (!dive.room.length) dive.state = 'out';
  return option;
}

/** Puts the whole room at the bottom of the deck, so it will be back. */
export function runAway(dive: Dive) {
  if (dive.state !== 'in' || !canRun(dive)) return false;
  dive.deck.push(...shuffle(dive.room.splice(0)));
  refill(dive);
  dive.ran = true;
  return true;
}

export const pointsOf = ({ beaten, state, health }: Dive) => beaten + (state === 'out' ? POINTS.out + health * POINTS.heart : 0);
