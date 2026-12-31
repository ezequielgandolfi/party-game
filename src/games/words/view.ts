import type { ScorePhone, ScoresTv } from '../common/view.ts';

export const SIZE = 13;
export const CELLS = SIZE * SIZE;
export const RACK = 7;
/** A worn magnet that can be any letter, for no points. */
export const WILD = '?';

export const VALUES: Record<string, number> = {
  a: 1, b: 4, c: 3, d: 2, e: 1, f: 5, g: 3, h: 3, i: 1, j: 9, k: 5, l: 2, m: 3, n: 1, o: 1, p: 3, q: 9, r: 1, s: 1, t: 1,
  u: 2, v: 6, w: 5, x: 7, y: 4, z: 7, [WILD]: 0,
};

/** jam and honey add points, once. coffee and ketchup multiply the words that go over them. */
export type Stain = 'jam' | 'honey' | 'coffee' | 'ketchup';
export const STAINS: Record<Stain, { name: string; plus?: number; times?: number }> = {
  jam: { name: 'Jam', plus: 3 },
  honey: { name: 'Honey', plus: 6 },
  coffee: { name: 'Coffee', times: 2 },
  ketchup: { name: 'Ketchup', times: 3 },
};
/** For many new magnets in one turn, by how many. */
export const MANY: Record<number, number> = { 5: 5, 6: 12, 7: 25, 8: 30 };

/** turns: one player after the other. together: everybody at once, and only the best word stays. */
export type Mode = 'turns' | 'together';

export type TrickId =
  | 'pass' | 'stir' | 'pity' | 'cloth' | 'leftovers' | 'rent'
  | 'happy' | 'vowels' | 'burning' | 'cat' | 'critic' | 'opposite';
/** `lasts` means that it counts for one turn of everybody, which is one round when all play together. */
export const TRICKS: Record<TrickId, { name: string; text: string; lasts?: boolean }> = {
  pass: { name: 'Pass It On', text: 'Everybody gives all their magnets to the next player' },
  stir: { name: 'The Big Stir', text: 'All your magnets are mixed together and dealt again' },
  pity: { name: 'Pity', text: 'Whoever is last gets a wild magnet' },
  cloth: { name: 'Wet Cloth', text: 'All the stains have moved' },
  leftovers: { name: 'Leftovers', text: 'Everybody gets one more magnet' },
  rent: { name: 'Fridge Rent', text: 'The first pays 10 points to the last' },
  happy: { name: 'Happy Hour', text: 'Every turn counts double', lasts: true },
  vowels: { name: 'Vowel Sale', text: 'Each vowel that you play gives 3 more points', lasts: true },
  burning: { name: 'Something Is Burning', text: 'You only have half the time', lasts: true },
  cat: { name: 'Cat on the Fridge', text: 'Nobody can play where the cat sits', lasts: true },
  critic: { name: 'The Critic', text: 'A word with 5 letters or more gives 10 more points', lasts: true },
  opposite: { name: 'Opposite Day', text: 'Common letters are worth 5, and rare ones only 1', lasts: true },
};
export const RENT = 10;
export const VOWEL_POINTS = 3;
export const CRITIC_POINTS = 10;
export const CRITIC_LETTERS = 5;

export const valueOf = (letter: string, trick?: TrickId) =>
  letter === WILD ? 0 : trick === 'opposite' ? Math.max(1, 6 - VALUES[letter]) : VALUES[letter];

export interface Tile {
  id: number;
  letter: string;
}

/** A magnet on its way to the fridge. `letter` says what a wild one stands for. */
export interface Placed {
  id: number;
  cell: number;
  letter: string;
}

export interface WordView {
  word: string;
  points: number;
}

/** What a phone would play, seen by the server. */
export interface Preview {
  words: WordView[];
  points: number;
  /** Why it can't be played, as a sentence. */
  problem?: string;
}

export interface FridgeView {
  /** One character per cell: a letter, or a dot. Wild magnets are in capitals. */
  letters: string;
  /** One character per cell: the first letter of the stain, or a dot. */
  stains: string;
  /** The cells below the cat. */
  cat: number[];
}

export type What = 'play' | 'swap' | 'pass';

export interface Last {
  /** Counts up with every turn, or with every round when all play together. */
  n: number;
  /** Empty if nobody played in a round. */
  by: string;
  what: What | 'nobody';
  words: WordView[];
  points: number;
  cells: number[];
}

/** What somebody did in a round where all play together. */
export interface Result {
  by: string;
  what: What;
  words: WordView[];
  points: number;
  laid: { cell: number; letter: string; wild: boolean }[];
}

/**
 * think: somebody's turn, or everybody's. reveal: the words that don't stay, one by one. shown: what the player did, or
 * the word that stays. trick: a surprise, before the next turn.
 */
export type Stage = 'think' | 'reveal' | 'shown' | 'trick';

export interface WordsSetup {
  tricks: boolean;
  timer: boolean;
}

export interface WordsView {
  mode: Mode;
  stage: Stage;
  fridge: FridgeView;
  /** Whose turn it is, unless all play together. */
  who?: string;
  round: number;
  rounds: number;
  last?: Last;
  /** What is already known of this round, when all play together. The last one is the newest. */
  results?: Result[];
  /** What still counts, and for how many turns. */
  active?: { id: TrickId; turns: number };
  /** The surprise of this moment. `n` counts up, and `to` is who gets something. */
  trick?: { id: TrickId; n: number; from?: string; to?: string };
}

export interface WordsTv extends WordsView {
  /** In the order of the turns. */
  seats: { id: string; score: number; done: boolean }[];
}

export interface WordsPhone extends WordsView {
  rack: Tile[];
  score: number;
  mine: boolean;
  /** What this player has decided, while the others still think. */
  done?: What;
  /** How many turns until this player's. */
  wait: number;
  /** The magnets that are laid on the board, with the number that the phone gave to this attempt. */
  draft: { n: number; placed: Placed[]; preview?: Preview };
}

export interface BestWord extends WordView {
  by: string;
}
export interface WordsFinalTv extends ScoresTv {
  best?: BestWord;
}
export interface WordsFinalPhone extends ScorePhone {
  best?: BestWord;
}
