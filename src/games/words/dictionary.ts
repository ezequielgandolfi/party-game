import { WORD_LIST } from './list.ts';
import { SIZE } from './view.ts';

/** Rarer words than this make Norbert suspicious, and virtual players don't know them. */
const COMMON = 40;
/** What a child knows. */
const SIMPLE = 20;
/** Longer words hardly ever fit, so virtual players don't look for them. */
const LONGEST_BOT_WORD = 8;

/** Magnets have no accents, so "café" is spelled CAFE. */
const spelled = (word: string) => word.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

let known: Map<string, number> | undefined;
/** Every word that magnets can spell, with how rare it is. Loaded when the first game needs it. */
function words() {
  if (known) return known;
  known = new Map();
  for (const [level, list] of Object.entries(WORD_LIST)) {
    for (const word of list.trim().split(/\s+/).map(spelled)) {
      if (/^[a-z]{2,}$/.test(word) && !known.has(word)) known.set(word, Number(level));
    }
  }
  return known;
}

export const isWord = (word: string) => words().has(word);
export const isRare = (word: string) => words().get(word)! > 60;

/** Words as a tree: `next` has 26 numbers per node, and 0 means that no word goes on like that. */
export interface Tree {
  next: Int32Array;
  ends: Uint8Array;
}

const trees = new Map<number, Tree>();
/** The words up to this level and length. */
function treeOf(rarest: number, longest: number): Tree {
  const made = trees.get(rarest);
  if (made) return made;
  const chosen = [...words()].filter(([word, level]) => level <= rarest && word.length <= longest).map(([word]) => word);
  const most = chosen.reduce((sum, word) => sum + word.length, 1);
  const next = new Int32Array(most * 26);
  const ends = new Uint8Array(most);
  let nodes = 1;
  for (const word of chosen) {
    let node = 0;
    for (let i = 0; i < word.length; i++) {
      const at = node * 26 + word.charCodeAt(i) - 97;
      node = next[at] ||= nodes++;
    }
    ends[node] = 1;
  }
  const tree = { next: next.slice(0, nodes * 26), ends: ends.slice(0, nodes) };
  trees.set(rarest, tree);
  return tree;
}
export const simpleWords = () => treeOf(SIMPLE, LONGEST_BOT_WORD);
export const commonWords = () => treeOf(COMMON, LONGEST_BOT_WORD);
export const allWords = () => treeOf(Infinity, SIZE);

/** Fine to play, but a hint is what the game itself says, and children play too. */
const NOT_HINTED = new Set(('hell sex sexy sexes arse arses ass asses bastard bastards crap damn damned rape raped rapes rapist anal anus bitch bitches bum bums cock cocks '
  + 'erect horny nude nudes penis prick pricks semen slut sluts tit tits vagina whore whores boob boobs dick dicks dyke dykes fag fags fuck fucks fucked nigger niggers piss pissed '
  + 'porn shit shits turd turds').split(' '));
export const isPolite = (word: string) => !NOT_HINTED.has(word);
