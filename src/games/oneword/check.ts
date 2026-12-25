import { normalize } from '../../server/text.ts';
import { sameAnswer } from '../brain/match.ts';

const keyOf = (text: string) => normalize(text).replace(/ /g, '');

/** "swimmer", "swimming" and "swims" are all about "swim". */
const stem = (word: string) => word.replace(/(ings?|ers?|ed|es|s|y|ly)$/, '').replace(/([^aeiou])\1$/, '$1');

/** Why a clue isn't allowed, if there is a reason. */
export function problemWith(clue: string, secret: string, earlier: string[]): string | undefined {
  const [key, word] = [keyOf(clue), keyOf(secret)];
  if (/[\s\-_/+.,]/.test(clue.trim())) return 'Only one word.';
  if (!key) return 'That is not a word.';
  if (key.includes(word) || (key.length > 2 && word.includes(key)) || stem(key) === stem(word) || sameAnswer(key, word)) return 'That is too close to the secret word.';
  if (earlier.some((c) => keyOf(c) === key)) return 'You already had that clue.';
  return undefined;
}
