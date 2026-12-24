import { normalize } from '../../server/text.ts';
import type { Verdict } from './view.ts';

const SMALL = new Set(('in on at of with to and is are his her its their who that it for from into by while as has have very some this ' +
  'there up out off over under next like being one two').split(' '));

const stem = (word: string) => word.replace(/(ing|ed|es|s|e|y)$/, '') || word;
const wordsOf = (text: string) => [...new Set(normalize(text).split(' ').filter((w) => w && !SMALL.has(w)).map(stem))];
const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));

/** How much of a sentence is still there in another one, from 0 to 1. */
export function similar(first: string, last: string) {
  const [from, to] = [wordsOf(first), wordsOf(last)];
  if (!from.length) return normalize(first) === normalize(last) ? 1 : 0;
  return from.filter((a) => to.some((b) => same(a, b))).length / from.length;
}

export const verdictOf = (score: number): Verdict => (score >= 0.6 ? 'through' : score >= 0.2 ? 'crackle' : 'wrong');
