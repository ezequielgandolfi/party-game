/** Drawings are lines on a square of this size, so they look the same on every screen. */
export const PAPER = 600;
export const COLORS = [
  '#1d1a2f', '#e0402a', '#f0a800', '#2f9e63', '#2f7fd6', '#a0622d', '#e0559a', '#7b4fc4', '#12a5a5', '#7d8794', '#ffffff', '#ffcfa3',
];
/** The usual choice of colours. */
export const BASIC = [0, 1, 2, 3, 4, 5];
/** Ten colours that look different from each other on paper, such as one per player. */
export const INKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
export const WIDTHS = [7, 22];
/** Keeps one line well below the largest message that the server accepts. */
export const MAX_POINTS = 500;
const MAX_STROKES = 400;

export interface Stroke {
  c: number;
  w: number;
  /** x, y, x, y... */
  p: number[];
}

/** The next points of a line that somebody is still drawing. Without points it was given up. */
export interface Ink extends Stroke {
  /** How many points of this line were sent before. */
  from: number;
}

const isIndex = (value: unknown, size: number) => Number.isInteger(value) && (value as number) >= 0 && (value as number) < size;

export function isStroke(value: any): value is Stroke {
  return value && isIndex(value.c, COLORS.length) && isIndex(value.w, WIDTHS.length) && Array.isArray(value.p) &&
    value.p.length >= 2 && value.p.length <= MAX_POINTS * 2 && value.p.length % 2 === 0 &&
    value.p.every((n: unknown) => isIndex(n, PAPER + 1));
}

/**
 * Applies what a phone sends: `at` is how many of the strokes to keep, and `add` is a new one after them. Repeating a
 * message changes nothing, so phones can send them again after losing the connection.
 */
export function editDrawing(strokes: Stroke[], value: unknown) {
  const { at, add } = (value ?? {}) as { at?: unknown; add?: unknown };
  if (!isIndex(at, strokes.length + 1)) return;
  strokes.length = at as number;
  if (isStroke(add) && strokes.length < MAX_STROKES) strokes.push({ c: add.c, w: add.w, p: add.p });
}

export function readInk(value: any): Ink | undefined {
  if (!isIndex(value?.from, MAX_POINTS)) return undefined;
  const { from, c, w, p } = value;
  if (from === 0 && Array.isArray(p) && !p.length) return { from, c: 0, w: 0, p: [] };
  return isStroke(value) ? { from, c, w, p } : undefined;
}
