import { pick, shuffle } from '../../server/random.ts';
import { THINGS, WORDS } from './words.ts';

const ALL = new Set([...WORDS[3], ...WORDS[4]]);

/** The letters that make another word at this place. */
export function lettersFor(word: string, at: number) {
  return [...'abcdefghijklmnopqrstuvwxyz'].filter((l) => l !== word[at] && ALL.has(word.slice(0, at) + l + word.slice(at + 1)));
}

const neighbors = new Map<string, string[]>();
export function nextTo(word: string) {
  let next = neighbors.get(word);
  if (!next) neighbors.set(word, next = [...word].flatMap((_, at) => lettersFor(word, at).map((l) => word.slice(0, at) + l + word.slice(at + 1))));
  return next;
}

/** How far every word that can be reached is from this one. */
function distances(from: string) {
  const far = new Map([[from, 0]]);
  const queue = [from];
  for (const word of queue) {
    for (const next of nextTo(word)) {
      if (far.has(next)) continue;
      far.set(next, far.get(word)! + 1);
      queue.push(next);
    }
  }
  return far;
}

/** A shortest way, without the first word. */
export function solve(from: string, to: string): string[] | undefined {
  const far = distances(to);
  if (!far.has(from)) return undefined;
  const route: string[] = [];
  for (let word = from; word !== to; route.push(word)) word = pick(nextTo(word).filter((w) => far.get(w) === far.get(word)! - 1));
  return route;
}

/** How many different shortest ways there are. */
function waysTo(to: string, far: Map<string, number>): number {
  if (!far.get(to)) return 1;
  return nextTo(to).filter((w) => far.get(w) === far.get(to)! - 1).reduce((sum, w) => sum + waysTo(w, far), 0);
}

export const reaches = (from: string, to: string, route: string[]) =>
  route.length > 0 && route[route.length - 1] === to && route.every((word, i) => nextTo(i ? route[i - 1] : from).includes(word));

/** Two things, `steps` letters apart, with more than one shortest way between them. `starts` has the ones to try first. */
export function newPair(steps: number, starts: string[]): { from: string; to: string } {
  for (const from of starts) {
    const far = distances(from);
    const to = shuffle(THINGS[from.length].filter((w) => far.get(w) === steps)).find((w) => waysTo(w, far) > 1);
    if (to) return { from, to };
  }
  throw new Error(`No pair is ${steps} letters apart`);
}
