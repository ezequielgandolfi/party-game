import { shuffle } from '../../server/random.ts';

export interface Field {
  width: number;
  height: number;
  geese: Set<number>;
  /** An open place without neighbours, to begin with. */
  start: number;
}

export function around({ width, height }: Pick<Field, 'width' | 'height'>, cell: number) {
  const [x, y] = [cell % width, Math.floor(cell / width)];
  const cells: number[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const [cx, cy] = [x + dx, y + dy];
      if ((dx || dy) && cx >= 0 && cy >= 0 && cx < width && cy < height) cells.push(cy * width + cx);
    }
  }
  return cells;
}
export const countOf = (field: Field, cell: number) => around(field, cell).filter((c) => field.geese.has(c)).length;

/** Opens a place without a goose, and everything around it while there are no geese nearby. Returns the new ones. */
export function open(field: Field, opened: Set<number>, cell: number) {
  const fresh: number[] = [];
  const queue = [cell];
  for (const c of queue) {
    if (opened.has(c) || field.geese.has(c)) continue;
    opened.add(c);
    fresh.push(c);
    if (!countOf(field, c)) queue.push(...around(field, c));
  }
  return fresh;
}

/** What can be known for sure from the open places. */
export function deduce(field: Field, opened: Set<number>, known: Set<number>) {
  const rules = [...opened].flatMap((c) => {
    const hidden = around(field, c).filter((n) => !opened.has(n) && !known.has(n));
    return hidden.length ? [{ hidden, geese: countOf(field, c) - around(field, c).filter((n) => known.has(n)).length }] : [];
  });
  const safe = new Set<number>();
  const geese = new Set<number>();
  const learn = (hidden: number[], count: number) => {
    if (count === 0) hidden.forEach((c) => safe.add(c));
    else if (count === hidden.length) hidden.forEach((c) => geese.add(c));
  };
  for (const a of rules) {
    learn(a.hidden, a.geese);
    for (const b of rules) if (a !== b && a.hidden.every((c) => b.hidden.includes(c))) learn(b.hidden.filter((c) => !a.hidden.includes(c)), b.geese - a.geese);
  }
  return { safe, geese };
}

/** Whether nobody ever has to guess. */
export function isFair(field: Field) {
  const opened = new Set<number>();
  const known = new Set<number>();
  open(field, opened, field.start);
  while (opened.size + field.geese.size < field.width * field.height) {
    const { safe, geese } = deduce(field, opened, known);
    if (!safe.size && !geese.size) return false;
    geese.forEach((c) => known.add(c));
    safe.forEach((c) => open(field, opened, c));
  }
  return true;
}

export function newField(width: number, height: number, count: number): Field {
  const cells = Array.from({ length: width * height }, (_, i) => i);
  for (;;) {
    const [start] = shuffle(cells);
    const near = [start, ...around({ width, height }, start)];
    const field = { width, height, start, geese: new Set(shuffle(cells.filter((c) => !near.includes(c))).slice(0, count)) };
    if (isFair(field)) return field;
  }
}
