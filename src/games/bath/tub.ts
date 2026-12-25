import { pick } from '../../server/random.ts';
import { SIZE, TOYS, type Layout, type Place } from './view.ts';

export const squaresOf = (toy: number, { x, y, across }: Place) =>
  Array.from({ length: TOYS[toy].length }, (_, i) => (across ? y * SIZE + x + i : (y + i) * SIZE + x));

const inside = (toy: number, { x, y, across }: Place) =>
  x >= 0 && y >= 0 && x + (across ? TOYS[toy].length : 1) <= SIZE && y + (across ? 1 : TOYS[toy].length) <= SIZE;

/** Toys may touch, but never overlap. */
export function fits(layout: Layout) {
  if (!layout.every((place, toy) => inside(toy, place))) return false;
  const squares = layout.flatMap((place, toy) => squaresOf(toy, place));
  return new Set(squares).size === squares.length;
}

export function randomLayout(): Layout {
  const any = () => Math.floor(Math.random() * SIZE);
  for (;;) {
    const layout = TOYS.map(() => ({ x: any(), y: any(), across: Math.random() < 0.5 }));
    if (fits(layout)) return layout;
  }
}

/** What somebody sent, or nothing if it isn't a layout. */
export function readLayout(value: unknown): Layout | undefined {
  if (!Array.isArray(value) || value.length !== TOYS.length) return;
  const layout = value.map((p): Place => ({ x: p?.x, y: p?.y, across: p?.across === true }));
  return layout.every((p) => Number.isInteger(p.x) && Number.isInteger(p.y)) && fits(layout) ? layout : undefined;
}

export const nextTo = (square: number) => {
  const [x, y] = [square % SIZE, Math.floor(square / SIZE)];
  return [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < SIZE && b < SIZE).map(([a, b]) => b * SIZE + a);
};

export const bigSplash = (square: number) => [square, ...nextTo(square)];

/** A sensible square to aim at: next to a hit whose toy still floats, or any other one. */
export function guessSquare(free: number[], hits: number[]) {
  const near = hits.flatMap(nextTo).filter((s) => free.includes(s));
  return pick(near.length ? near : free);
}
