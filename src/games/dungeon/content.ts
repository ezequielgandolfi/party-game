export type MonsterId = 'sock' | 'bones' | 'troll' | 'count' | 'brick' | 'aunt' | 'boss' | 'dragon';

export interface Monster {
  id: MonsterId;
  name: string;
  strength: number;
  copies: number;
}

/** From the weakest to the strongest. */
export const MONSTERS: Monster[] = [
  { id: 'sock', name: 'Angry Sock', strength: 1, copies: 2 },
  { id: 'bones', name: 'Tony Bones', strength: 2, copies: 2 },
  { id: 'troll', name: 'Soggy Troll', strength: 3, copies: 2 },
  { id: 'count', name: 'Count Nibbles', strength: 4, copies: 2 },
  { id: 'brick', name: 'Big Brick', strength: 5, copies: 2 },
  { id: 'aunt', name: 'Aunt Mabel', strength: 6, copies: 1 },
  { id: 'boss', name: 'The Manager', strength: 7, copies: 1 },
  { id: 'dragon', name: 'Doris', strength: 9, copies: 1 },
];
export const monsterOf = (id: MonsterId) => MONSTERS.find((m) => m.id === id)!;

export interface Item {
  id: string;
  name: string;
  does: string;
  hp?: number;
  /** Monsters that it always beats. */
  beats?: MonsterId[];
  power?:
    /** Beats the monster that the player names before going in. */
    | 'name'
    /** Once, beats a monster that the player chooses when they see it. */
    | 'once'
    /** Once, changes a monster for one from the deck. */
    | 'swap'
    /** Once, back from the dead with the hero's own health. */
    | 'revive'
    /** What it beats becomes health. */
    | 'feed'
    /** Also beats whatever comes after the monster that it beats. */
    | 'next'
    /** Beats the first two monsters. */
    | 'sleep';
}

export interface Hero {
  id: string;
  name: string;
  joke: string;
  hp: number;
  items: Item[];
}

export const HEROES: Hero[] = [
  {
    id: 'knight', name: 'Sir Lancelittle', joke: 'Brave, noble, and very short.', hp: 3,
    items: [
      { id: 'pans', name: 'Saucepan Armour', does: '+5 health', hp: 5 },
      { id: 'lid', name: 'Dustbin Lid', does: '+3 health', hp: 3 },
      { id: 'candle', name: 'Birthday Candle', does: 'Beats 1, 2 and\u00a03', beats: ['sock', 'bones', 'troll'] },
      { id: 'teacup', name: 'Holy Teacup', does: 'Beats 2, 4 and\u00a06', beats: ['bones', 'count', 'aunt'] },
      { id: 'fork', name: 'Dragon Fork', does: 'Beats Doris, the\u00a09', beats: ['dragon'] },
      { id: 'pencil', name: 'Magic Pencil', does: 'Name a monster to beat it', power: 'name' },
    ],
  },
  {
    id: 'barbarian', name: 'Olga the Loud', joke: 'Has never used a door handle.', hp: 4,
    items: [
      { id: 'pyjamas', name: 'Bear Pyjamas', does: '+4 health', hp: 4 },
      { id: 'door', name: 'Stolen Door', does: '+3 health', hp: 3 },
      { id: 'sausage', name: 'Flaming Sausage', does: 'Beats 1, 2 and\u00a03', beats: ['sock', 'bones', 'troll'] },
      { id: 'anvil', name: 'Anvil on a Stick', does: 'Beats Big Brick, the\u00a05', beats: ['brick'] },
      { id: 'soup', name: 'Granny\'s Soup', does: 'Once: back from the dead', power: 'revive' },
      { id: 'axe', name: 'Very Loud Axe', does: 'Once: beats any monster', power: 'once' },
    ],
  },
  {
    id: 'wizard', name: 'Mildred the Wise', joke: 'Knows everything, except where her glasses are.', hp: 2,
    items: [
      { id: 'jelly', name: 'Wall of Jelly', does: '+6 health', hp: 6 },
      { id: 'hat', name: 'Woolly Hat', does: '+3 health', hp: 3 },
      { id: 'teapot', name: 'Moon Teapot', does: 'Beats 2, 4 and\u00a06', beats: ['bones', 'count', 'aunt'] },
      { id: 'contract', name: 'Small Print', does: 'Beats the 7 and the next one', beats: ['boss'], power: 'next' },
      { id: 'lullaby', name: 'Lullaby Harp', does: 'Beats the first 2 monsters', power: 'sleep' },
      { id: 'wand', name: 'Swap Wand', does: 'Once: swaps a monster', power: 'swap' },
    ],
  },
  {
    id: 'thief', name: 'Fingers McGee', joke: 'That is your watch, yes.', hp: 3,
    items: [
      { id: 'carpet', name: 'Rolled-up Carpet', does: '+5 health', hp: 5 },
      { id: 'pan', name: 'Frying Pan', does: '+3 health', hp: 3 },
      { id: 'coat', name: 'Invisible Coat', does: 'Beats 6, 7 and\u00a09', beats: ['aunt', 'boss', 'dragon'] },
      { id: 'lunchbox', name: 'Lunch Box', does: 'Eats 1 and 2 for health', beats: ['sock', 'bones'], power: 'feed' },
      { id: 'cheese', name: 'Strong Cheese', does: 'Once: back from the dead', power: 'revive' },
      { id: 'letter', name: 'Rude Letter', does: 'Name a monster to beat it', power: 'name' },
    ],
  },
  {
    id: 'chef', name: 'Chef Bernard', joke: 'The customer is always wrong.', hp: 4,
    items: [
      { id: 'lasagne', name: 'Lasagne Armour', does: '+4 health', hp: 4 },
      { id: 'apron', name: 'Thick Apron', does: '+3 health', hp: 3 },
      { id: 'garlic', name: 'Garlic Bread', does: 'Beats Count Nibbles, the\u00a04', beats: ['count'] },
      { id: 'gloves', name: 'Oven Gloves', does: 'Beats Doris, the\u00a09', beats: ['dragon'] },
      { id: 'whisk', name: 'Angry Whisk', does: 'Once: beats any monster', power: 'once' },
      { id: 'special', name: 'Dish of the Day', does: 'Once: swaps a monster', power: 'swap' },
    ],
  },
];
export const heroOf = (id: string) => HEROES.find((hero) => hero.id === id)!;
export const itemOf = (id: string) => HEROES.flatMap((hero) => hero.items).find((item) => item.id === id)!;
