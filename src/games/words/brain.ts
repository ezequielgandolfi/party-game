import { pick } from '../../server/random.ts';
import { allWords, commonWords, isPolite, isWord, simpleWords, type Tree } from './dictionary.ts';
import type { Fridge, Laid } from './fridge.ts';
import { SIZE, WILD, type Tile, type TrickId } from './view.ts';

const A = 97;

/** Every way to play one of these words with these magnets. */
export function findMoves(fridge: Fridge, rack: Tile[], { next, ends }: Tree = commonWords()): Laid[][] {
  const moves: Laid[][] = [];
  const letterAt = (cell: number) => fridge.magnets[cell]?.letter;
  for (const down of [false, true]) {
    const along = down ? SIZE : 1;
    const across = down ? 1 : SIZE;
    for (let line = 0; line < SIZE; line++) {
      const cells = Array.from({ length: SIZE }, (_, i) => line * across + i * along);
      const touching = cells.map((cell) => fridge.free(cell) && fridge.touches(cell));
      if (!touching.some(Boolean)) continue;
      const fits = new Map<string, boolean>();
      /** Whether this letter also makes a word in the other direction, or none. */
      const crosses = (i: number, letter: string) => {
        const key = letter + i;
        let ok = fits.get(key);
        if (ok === undefined) {
          let before = '';
          let after = '';
          for (let n = line - 1; n >= 0 && letterAt(cells[i] - (line - n) * across); n--) before = letterAt(cells[i] - (line - n) * across)! + before;
          for (let n = line + 1; n < SIZE && letterAt(cells[i] + (n - line) * across); n++) after += letterAt(cells[i] + (n - line) * across)!;
          fits.set(key, ok = (!before && !after) || isWord(before + letter + after));
        }
        return ok;
      };
      const left = [...rack];
      const placed: Laid[] = [];
      const go = (i: number, node: number, touched: boolean) => {
        const here = i < SIZE ? letterAt(cells[i]) : undefined;
        if (here) {
          const to = next[node * 26 + here.charCodeAt(0) - A];
          if (to) go(i + 1, to, true);
          return;
        }
        if (ends[node] && placed.length && touched) moves.push([...placed]);
        if (i >= SIZE || !fridge.free(cells[i]) || (!touched && !touching.slice(i).some(Boolean))) return;
        const tried = new Set<string>();
        for (let t = 0; t < left.length; t++) {
          const tile = left[t];
          if (tried.has(tile.letter)) continue;
          tried.add(tile.letter);
          left.splice(t, 1);
          for (let l = tile.letter === WILD ? 0 : tile.letter.charCodeAt(0) - A; l < 26; l++) {
            const to = next[node * 26 + l];
            const letter = String.fromCharCode(A + l);
            if (to && crosses(i, letter)) {
              placed.push({ id: tile.id, cell: cells[i], letter, wild: tile.letter === WILD });
              go(i + 1, to, touched || touching[i]);
              placed.pop();
            }
            if (tile.letter !== WILD) break;
          }
          left.splice(t, 0, tile);
        }
      };
      for (let from = 0; from < SIZE - 1; from++) if (!from || !letterAt(cells[from - 1])) go(from, 0, false);
    }
  }
  return moves;
}

const judged = (fridge: Fridge, moves: Laid[][], trick?: TrickId) => moves.map((placed) => ({ placed, ...fridge.judge(placed, trick) }));

/** The most points that are possible, with any word. */
export function bestMove(fridge: Fridge, rack: Tile[], trick?: TrickId): Laid[] | undefined {
  return judged(fridge, findMoves(fridge, rack, allWords()), trick).reduce((best, m) => (best && best.points >= m.points ? best : m), undefined as { placed: Laid[]; points: number } | undefined)?.placed;
}

/** A simple word, usually with 3 or 4 letters, and not the best one if there is another. `known` are earlier hints. */
export function simpleMove(fridge: Fridge, rack: Tile[], known: string[] = [], trick?: TrickId) {
  for (const tree of [simpleWords(), commonWords()]) {
    const moves = judged(fridge, findMoves(fridge, rack, tree), trick).filter((m) => m.words.every((w) => isPolite(w.word)));
    if (!moves.length) continue;
    const most = Math.max(...moves.map((m) => m.points));
    const effort = ({ placed, words, points }: (typeof moves)[number]) => {
      const { length } = words[0].word;
      return (known.includes(words[0].word) ? 1000 : 0) + (points === most ? 100 : 0) + 10 * Math.max(3 - length, length - 4, 0)
        + (placed.length < 2 ? 8 : 0) + 6 * placed.filter((p) => p.wild).length + 2 * (words.length - 1);
    };
    const least = Math.min(...moves.map(effort));
    const { placed, words } = pick(moves.filter((m) => effort(m) === least));
    return { placed, word: words[0].word };
  }
  return undefined;
}
