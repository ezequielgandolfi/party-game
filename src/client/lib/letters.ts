import { h } from './dom.ts';

/** The tiles of a word. The letters that differ from `before` stand out. */
export const tiles = (word: string, before = word) =>
  h('div.letters-word', { 'aria-label': word }, ...[...word].map((l, i) => h(`i${l === before[i] ? '' : '.letters-new'}`, {}, l.toUpperCase())));
