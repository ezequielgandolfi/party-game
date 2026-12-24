import type { Herd, Point } from './herd.ts';
import { fences, FIELD, type Level } from './levels.ts';

const CELL = 41;
const COLS = Math.ceil(FIELD.width / CELL);
const ROWS = Math.ceil(FIELD.height / CELL);

/** For each part of the field, the way to the gate around everything. */
export function waysHome(level: Level) {
  const walls = [...level.hedges, ...fences(level.pen)];
  const blocked = (c: number, r: number) => {
    const [x, y] = [(c + 0.5) * CELL, (r + 0.5) * CELL];
    return walls.some(([x1, y1, x2, y2]) => {
      const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
      return Math.hypot(x - x1 - (x2 - x1) * t, y - y1 - (y2 - y1) * t) < 44;
    }) || level.ponds.some(([px, py, r2]) => Math.hypot(x - px, y - py) < r2 + 40);
  };
  const { x, y, w, h } = level.pen;
  const start = [Math.floor((x + w / 2) / CELL), Math.floor((y + h / 2) / CELL)];
  const steps = new Map<number, number>([[start[1] * COLS + start[0], 0]]);
  const next = new Map<number, number>();
  for (const at of steps.keys()) {
    const [c, r] = [at % COLS, Math.floor(at / COLS)];
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const [nc, nr] = [c + dc, r + dr];
      const id = nr * COLS + nc;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || steps.has(id) || blocked(nc, nr)) continue;
      steps.set(id, steps.get(at)! + 1);
      next.set(id, at);
    }
  }
  /** A point some way ahead on the route. */
  return (from: Point, ahead = 5): Point => {
    let at = Math.floor(from.y / CELL) * COLS + Math.floor(from.x / CELL);
    if (!steps.has(at)) {
      const near = [...steps.keys()].map((id) => ({ id, d: Math.hypot((id % COLS + 0.5) * CELL - from.x, (Math.floor(id / COLS) + 0.5) * CELL - from.y) }));
      at = near.reduce((a, b) => (b.d < a.d ? b : a)).id;
    }
    for (let i = 0; i < ahead && next.has(at); i++) at = next.get(at)!;
    return { x: (at % COLS + 0.5) * CELL, y: (Math.floor(at / COLS) + 0.5) * CELL };
  };
}

/** Where a sensible person would send this dog: behind whoever is furthest from the others, or behind all of them. */
export function advise({ sheep, dogs }: Herd, dog: number, way: ReturnType<typeof waysHome>): Point {
  const out = sheep.filter((s) => !s.home);
  if (!out.length) return dogs[dog];
  // Each dog looks after the sheep that are nearer to it than to the other dogs, or after all of them.
  const mine = out.filter((s) => dogs.every((d) => Math.hypot(d.x - s.x, d.y - s.y) >= Math.hypot(dogs[dog].x - s.x, dogs[dog].y - s.y) - 1));
  const group = mine.length ? mine : out;
  const middle = { x: group.reduce((sum, s) => sum + s.x, 0) / group.length, y: group.reduce((sum, s) => sum + s.y, 0) / group.length };
  const away = (s: Point) => Math.hypot(s.x - middle.x, s.y - middle.y);
  const stray = group.reduce((a, b) => (away(b) > away(a) ? b : a));
  const lost = away(stray) > 70 + 28 * Math.sqrt(group.length);
  const [target, aim, room] = lost ? [stray, middle, 90] : [middle, way(middle), 80 + 26 * Math.sqrt(group.length)];
  const length = Math.hypot(aim.x - target.x, aim.y - target.y) || 1;
  const side = (dog - (dogs.length - 1) / 2) * (mine.length ? 0 : 70);
  const [ux, uy] = [(aim.x - target.x) / length, (aim.y - target.y) / length];
  const spot = { x: target.x - ux * room - uy * side, y: target.y - uy * room + ux * side };
  // Around the sheep, not through them.
  const me = dogs[dog];
  const ahead = (me.x - target.x) * ux + (me.y - target.y) * uy;
  if (ahead > -room * 0.4) {
    const turn = Math.sign((me.x - target.x) * -uy + (me.y - target.y) * ux) || 1;
    const wide = room + 170;
    const across = (me.x - target.x) * -uy + (me.y - target.y) * ux;
    if (Math.abs(across) < wide - 40) return { x: me.x - uy * turn * 200, y: me.y + ux * turn * 200 };
    return { x: target.x - ux * room - uy * turn * wide, y: target.y - uy * room + ux * turn * wide };
  }
  return spot;
}
