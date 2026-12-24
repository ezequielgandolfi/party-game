export type Point = [x: number, y: number];

export const WIDTH = 560;
export const HEIGHT = 480;
/** No piece may be smaller than this part of the cake, so a thumb can still choose it. */
const MIN_PART = 0.04;

export const areaOf = (p: Point[]) => Math.abs(p.reduce((sum, [x, y], i) => {
  const [nx, ny] = p[(i + 1) % p.length];
  return sum + x * ny - nx * y;
}, 0)) / 2;

export function centreOf(p: Point[]): Point {
  let [x, y, twice] = [0, 0, 0];
  p.forEach(([ax, ay], i) => {
    const [bx, by] = p[(i + 1) % p.length];
    const cross = ax * by - bx * ay;
    x += (ax + bx) * cross;
    y += (ay + by) * cross;
    twice += cross;
  });
  return [x / (3 * twice), y / (3 * twice)];
}

const sideOf = ([ax, ay]: Point, [bx, by]: Point, [x, y]: Point) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);

/** Every piece is convex, because the cakes are and the cuts are straight. */
export function isInside(poly: Point[], at: Point) {
  let [plus, minus] = [false, false];
  for (let i = 0; i < poly.length; i++) {
    const side = sideOf(poly[i], poly[(i + 1) % poly.length], at);
    plus ||= side > 0.01;
    minus ||= side < -0.01;
    if (plus && minus) return false;
  }
  return true;
}

/** Both sides of a line through `a` and `b`, and where it crosses the piece. */
export function split(poly: Point[], a: Point, b: Point): { sides: [Point[], Point[]]; chord: Point[] } {
  const sides: [Point[], Point[]] = [[], []];
  const chord: Point[] = [];
  poly.forEach((from, i) => {
    const to = poly[(i + 1) % poly.length];
    const s = sideOf(a, b, from);
    const t = sideOf(a, b, to);
    if (s >= 0) sides[0].push(from);
    if (s <= 0) sides[1].push(from);
    if ((s > 0 && t < 0) || (s < 0 && t > 0)) {
      const k = s / (s - t);
      const cross: Point = [from[0] + k * (to[0] - from[0]), from[1] + k * (to[1] - from[1])];
      sides[0].push(cross);
      sides[1].push(cross);
      chord.push(cross);
    } else if (s === 0) chord.push(from);
  });
  return { sides, chord };
}

/** A swipe cuts only the piece under its middle, from edge to edge, so every cut makes exactly one more piece. */
export function cutAt(pieces: Point[][], a: Point, b: Point) {
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 24) return undefined;
  const middle: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const index = pieces.findIndex((p) => isInside(p, middle));
  if (index < 0) return undefined;
  const { sides, chord } = split(pieces[index], a, b);
  const whole = pieces.reduce((sum, p) => sum + areaOf(p), 0);
  return { index, sides, chord, fine: sides.every((s) => areaOf(s) >= whole * MIN_PART) };
}

export function cut(pieces: Point[][], a: Point, b: Point): Point[][] | undefined {
  const found = cutAt(pieces, a, b);
  return found?.fine ? pieces.flatMap((p, i) => (i === found.index ? found.sides : [p])) : undefined;
}
