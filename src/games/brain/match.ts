import { normalize } from '../../server/text.ts';

const FILLER = /\b(my|your|some|his|her|their|our|of)\b/g;

const singular = (word: string) => {
  if (word.length < 4 || word.endsWith('ss')) return word;
  if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  return word.replace(/(?<=ch|sh|x|ss|o)es$|s$/, '');
};

export const answerKey = (text: string) => {
  const plain = normalize(text);
  const words = plain.replace(FILLER, '').split(' ').filter(Boolean).map(singular);
  return words.join('') || plain || text.trim().toLowerCase();
};

/** Letters to add, remove, change or swap to turn one word into the other. */
function typos(a: string, b: string) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** Short words must be equal, because one letter often makes a different one, as in "boat" and "goat". */
export function sameAnswer(a: string, b: string) {
  const [x, y] = [answerKey(a), answerKey(b)];
  if (x === y) return true;
  const length = Math.min(x.length, y.length);
  if (length < 6 || x[0] !== y[0] || /\d/.test(x + y)) return false;
  return typos(x, y) <= (length < 9 ? 1 : 2);
}
