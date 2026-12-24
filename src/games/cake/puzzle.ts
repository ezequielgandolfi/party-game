import { pick, shuffle } from '../../server/random.ts';
import { KINDS, SUSPECTS } from './view.ts';

/** Somebody: kind 0 is the suspect in that place of the line, the others are "whoever had value `value` of `KINDS[kind - 1]`". */
export interface Who {
  kind: number;
  value: number;
}
interface Pair<T extends string> {
  type: T;
  a: Who;
  b: Who;
}
export type Clue =
  | Pair<'same'> | Pair<'other'> | Pair<'next'> | Pair<'left'>
  | { type: 'end'; a: Who }
  | { type: 'or'; a: Who; b: Who; c: Who };

export interface Puzzle {
  suspects: number[];
  values: number[][];
  /** `solution[kind][suspect]` is a value, without the kind 0. */
  solution: number[][];
  clues: Clue[];
  evidence: { kind: number; value: number };
  culprit: number;
  /** The facts in the order in which the clues prove them. */
  proof: { kind: number; suspect: number; value: number }[];
}

/** `could[kind][value]` is a bit for each suspect who could still be that one. */
type Could = number[][];

const single = (bits: number) => bits !== 0 && (bits & (bits - 1)) === 0;
const has = (bits: number, i: number) => (bits >> i) & 1;

export const blank = (count: number, kinds: number): Could =>
  Array.from({ length: kinds + 1 }, (_, k) => Array.from({ length: count }, (_, v) => (k ? (1 << count) - 1 : 1 << v)));

/** Applies one clue once, with a rule that a person can follow without trying anything out. */
function apply(clue: Clue, could: Could, count: number) {
  const of = (w: Who) => could[w.kind][w.value];
  const keep = (w: Who, bits: number) => void (could[w.kind][w.value] &= bits);
  const all = (1 << count) - 1;
  const { a } = clue;
  if (clue.type === 'end') return keep(a, 1 | (1 << (count - 1)));
  const { b } = clue;
  if (clue.type === 'same') {
    keep(a, of(b));
    keep(b, of(a));
  } else if (clue.type === 'other') {
    if (single(of(a))) keep(b, all & ~of(a));
    if (single(of(b))) keep(a, all & ~of(b));
  } else if (clue.type === 'next') {
    keep(a, (of(b) << 1) | (of(b) >> 1));
    keep(b, (of(a) << 1) | (of(a) >> 1));
  } else if (clue.type === 'left') {
    const last = 31 - Math.clz32(of(b));
    keep(a, (1 << last) - 1);
    const first = of(a) & -of(a);
    keep(b, all & ~((first << 1) - 1));
  } else {
    keep(a, of(b) | of(clue.c));
    if (single(of(a))) could[b.kind].forEach((_, v) => v !== b.value && v !== clue.c.value && keep({ kind: b.kind, value: v }, all & ~of(a)));
  }
}

function eliminate(could: Could, count: number) {
  for (const row of could.slice(1)) {
    row.forEach((bits, v) => single(bits) && row.forEach((_, o) => o !== v && (row[o] &= ~bits)));
    for (let s = 0; s < count; s++) {
      const left = row.flatMap((bits, v) => (has(bits, s) ? [v] : []));
      if (left.length === 1) row[left[0]] = 1 << s;
    }
  }
}

const isSolved = (could: Could) => could.every((row) => row.every(single));

/** Follows the clues until they prove nothing more. `onStep` runs after every clue. */
export function deduce(clues: Clue[], count: number, kinds: number, could = blank(count, kinds), onStep?: () => void) {
  for (let before = ''; before !== JSON.stringify(could);) {
    before = JSON.stringify(could);
    for (const clue of clues) {
      apply(clue, could, count);
      eliminate(could, count);
      onStep?.();
    }
  }
  return could;
}

export function isTrue(clue: Clue, solution: number[][]) {
  const at = (w: Who) => (w.kind ? solution[w.kind - 1].indexOf(w.value) : w.value);
  const a = at(clue.a);
  const count = solution[0].length;
  switch (clue.type) {
    case 'end': return a === 0 || a === count - 1;
    case 'same': return a === at(clue.b);
    case 'other': return a !== at(clue.b);
    case 'next': return Math.abs(a - at(clue.b)) === 1;
    case 'left': return a < at(clue.b);
    case 'or': return a === at(clue.b) || a === at(clue.c);
  }
}

function truths(count: number, kinds: number, solution: number[][], hard: boolean): Clue[] {
  const people: Who[] = Array.from({ length: (kinds + 1) * count }, (_, i) => ({ kind: Math.floor(i / count), value: i % count }));
  const found: Clue[] = [];
  for (const a of people) {
    if (a.kind) found.push({ type: 'end', a });
    for (const b of people) {
      if (a.kind === b.kind) {
        if (a.kind) found.push({ type: 'left', a, b }, { type: 'next', a, b });
        continue;
      }
      if (a.kind < b.kind) found.push({ type: 'same', a, b }, { type: 'other', a, b });
      if (b.kind) found.push({ type: 'next', a, b }, { type: 'left', a, b });
      if (b.kind) for (let c = b.value + 1; c < count; c++) found.push({ type: 'or', a, b, c: { kind: b.kind, value: c } });
    }
  }
  return found.filter((c) => isTrue(c, solution) && !(hard && c.type === 'same' && !c.a.kind));
}

/** Clues that prove everything, with none that could be left out, or nothing if this pick of clues gets stuck. */
function chooseClues(pool: Clue[], count: number, kinds: number) {
  const types = shuffle([...new Set(pool.map((c) => c.type))]);
  const byType = new Map(types.map((t) => [t, shuffle(pool.filter((c) => c.type === t))]));
  const clues: Clue[] = [];
  const could = blank(count, kinds);
  while (!isSolved(could)) {
    if ([...byType.values()].every((list) => !list.length)) return undefined;
    const clue = byType.get(pick(types))!.pop();
    if (!clue) continue;
    const before = JSON.stringify(could);
    deduce([...clues, clue], count, kinds, could);
    if (before !== JSON.stringify(could) || Math.random() < 0.1) clues.push(clue);
  }
  for (const clue of [...clues]) {
    const without = clues.filter((c) => c !== clue);
    if (isSolved(deduce(without, count, kinds))) clues.splice(0, clues.length, ...without);
  }
  return clues;
}

export function newPuzzle(count: number, kinds: number, used: number[] = []): Puzzle {
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  const fresh = shuffle(range(SUSPECTS.length).filter((s) => !used.includes(s)));
  const suspects = [...fresh, ...shuffle(used)].slice(0, count);
  const values = range(kinds).map((k) => shuffle(range(KINDS[k].names.length)).slice(0, count));
  for (;;) {
    const solution = range(kinds).map(() => shuffle(range(count)));
    const culprit = pick(range(count));
    const kind = pick(range(kinds));
    const evidence = { kind, value: solution[kind][culprit] };
    const pool = truths(count, kinds, solution, count > 4).filter((c) =>
      !(c.type === 'same' && ((!c.a.kind && c.a.value === culprit && c.b.kind === kind + 1) || (!c.b.kind && c.b.value === culprit && c.a.kind === kind + 1))));
    const clues = chooseClues(pool, count, kinds);
    if (!clues || clues.length > count + kinds + 2 || clues.filter((c) => c.type === 'same' && !c.a.kind).length > count - 2) continue;

    const proof: Puzzle['proof'] = [];
    const could = blank(count, kinds);
    deduce(clues, count, kinds, could, () => could.slice(1).forEach((row, k) => row.forEach((bits, value) => {
      if (single(bits) && !proof.some((p) => p.kind === k && p.value === value)) proof.push({ kind: k, suspect: 31 - Math.clz32(bits), value });
    })));
    return { suspects, values, solution, clues: shuffle(clues), evidence, culprit, proof };
  }
}

export function clueText(clue: Clue, { suspects, values }: Pick<Puzzle, 'suspects' | 'values'>) {
  const name = (w: Who) => KINDS[w.kind - 1].names[values[w.kind - 1][w.value]];
  const who = (w: Who) => (w.kind ? `whoever ${KINDS[w.kind - 1].yes(name(w))}` : SUSPECTS[suspects[w.value]]);
  const { a } = clue;
  const subject = who(a).replace(/^w/, 'W');
  if (clue.type === 'end') return `${subject} is at one end of the line.`;
  const { b } = clue;
  if (clue.type === 'same') return `${subject} ${KINDS[b.kind - 1].yes(name(b))}.`;
  if (clue.type === 'other') return `${subject} ${KINDS[b.kind - 1].no(name(b))}.`;
  if (clue.type === 'next') return `${subject} is right next to ${who(b)}.`;
  if (clue.type === 'left') return `${subject} is further left than ${who(b)}.`;
  return `${subject} ${KINDS[b.kind - 1].yes(name(b))} or ${KINDS[b.kind - 1].or(name(clue.c))}.`;
}
