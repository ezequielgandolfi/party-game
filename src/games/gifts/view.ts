export const GIFTS = ['fish', 'cover', 'doll', 'sock', 'cake', 'clown', 'jumper', 'gnome'] as const;
export type Gift = (typeof GIFTS)[number];
export type Pile = Partial<Record<Gift, number>>;

/** This many of the same kind, and the game is over. */
export const LOSES = 4;

export const NAMES: Record<Gift, { one: string; many: string; label: string }> = {
  fish: { one: 'a singing fish', many: 'singing fish', label: 'Singing fish' },
  cover: { one: 'a toilet-roll cover', many: 'toilet-roll covers', label: 'Toilet-roll cover' },
  doll: { one: 'a haunted doll', many: 'haunted dolls', label: 'Haunted doll' },
  sock: { one: 'a single sock', many: 'single socks', label: 'Single sock' },
  cake: { one: 'a fruitcake from 1987', many: 'fruitcakes from 1987', label: 'Fruitcake, 1987' },
  clown: { one: 'a clown painting', many: 'clown paintings', label: 'Clown painting' },
  jumper: { one: 'a jumper with 3 arms', many: 'jumpers with 3 arms', label: '3-arm jumper' },
  gnome: { one: 'a grumpy gnome', many: 'grumpy gnomes', label: 'Grumpy gnome' },
};

export const countOf = (pile: Pile) => GIFTS.reduce((sum, g) => sum + (pile[g] ?? 0), 0);
export const worstOf = (pile: Pile) => Math.max(0, ...GIFTS.map((g) => pile[g] ?? 0));

/**
 * `peek`: the receiver saw it and has to pass it on. `unwrap`: the receiver judged. `open`: it's on the table.
 * `reveal`: who was right. `keep`: it joins somebody's shelf. `four` and `empty`: how somebody lost.
 */
export type GiftsPhase = 'turn' | 'judge' | 'peek' | 'unwrap' | 'open' | 'reveal' | 'keep' | 'four' | 'empty';

export interface GiftsSeat {
  id: string;
  hand: number;
  /** Face up in front of them. */
  kept: Pile;
}

export interface GiftsTv {
  phase: GiftsPhase;
  /** Which present of the game this is, from 1. */
  number: number;
  kinds: Gift[];
  seats: GiftsSeat[];
  giver: string;
  receiver?: string;
  claim?: Gift;
  /** Everybody who knows what it is. */
  seen: string[];
  /** Nobody is left to pass it on to. */
  last: boolean;
  /** What the receiver said about the claim. */
  verdict?: 'true' | 'lie';
  /** What it really is, once it's unwrapped. */
  present?: Gift;
  /** Who has to keep it. */
  keeper?: string;
}

export interface GiftsPhone extends GiftsTv {
  hand: Pile;
  /** What the wrapped present is, for those who have seen it. */
  secret?: Gift;
  /** Who this player can give it to now. */
  targets: string[];
}
