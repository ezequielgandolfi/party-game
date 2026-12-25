import { normalize } from '../../server/text.ts';
import { answerKey, sameAnswer } from '../brain/match.ts';

type Option = { text: string; also: string[] };

const FILLER = new Set('my your his her their our of to in on at for and or it its they them with some very is are be i you up go get'.split(' '));
const NOT = /\b(no|not|never|cant|cannot|dont|wont|without|un\w+)\b/;

function stem(word: string) {
  let s = word;
  if (s.length > 3 && !s.endsWith('ss')) s = s.endsWith('ies') ? `${s.slice(0, -3)}y` : s.replace(/(?<=ch|sh|x|ss|o)es$|s$/, '');
  for (const end of ['ing', 'ed']) {
    const rest = s.slice(0, -end.length);
    if (s.endsWith(end) && rest.length > 2 && /[aeiouy]/.test(rest)) return rest.replace(/([^aeiouls])\1$/, '$1').replace(/e$/, '');
  }
  return s.length > 3 ? s.replace(/e$/, '') : s;
}

function stems(text: string) {
  const words = normalize(text.replace(/[-/&]/g, ' ')).split(' ').filter(Boolean);
  const useful = words.filter((w) => !FILLER.has(w));
  return (useful.length ? useful : words).map(stem);
}

const size = (words: string[]) => words.join('').length;
const sameWord = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 6 && sameAnswer(a, b));
const within = (some: string[], all: string[]) => some.every((w) => all.some((o) => sameWord(w, o)));
const ways = ({ text, also }: Option) => [...new Set([text, ...text.split('/'), ...also].map((t) => t.trim()).filter(Boolean))];

/** Which option a player means, or -1. It goes from the same text to one that only shares the important words. */
export function findMatch(guess: string, options: Option[]): number {
  const all = options.flatMap((option, i) => ways(option).map((text) => ({ i, text })));
  const same = all.find((w) => answerKey(w.text) === answerKey(guess)) ?? all.find((w) => sameAnswer(w.text, guess));
  if (same) return same.i;

  const words = stems(guess);
  if (!size(words)) return -1;
  const close = all
    .filter((w) => NOT.test(normalize(w.text)) === NOT.test(normalize(guess)))
    .map((w) => ({ i: w.i, words: stems(w.text) }));
  // "a big old dog" for "dog", but not for something that is mostly about other things.
  const inside = close.filter((w) => within(w.words, words) && 2 * size(w.words) >= size(words)).sort((a, b) => size(b.words) - size(a.words));
  if (inside.length) return inside[0].i;
  // "ferris" for "ferris wheel", unless it could be two of them.
  const part = new Set(close.filter((w) => within(words, w.words) && 2 * size(words) >= size(w.words)).map((w) => w.i));
  return part.size === 1 ? [...part][0] : -1;
}
