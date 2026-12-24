import { HEIGHT, WIDTH } from './holes.ts';

/** The side of a tile. Everything else is measured in the same units. */
export const TILE = 10;
export const BALL = 1.7;
export const POST = 3.2;
export const CUP = 2.7;
/** Points of the path per second. */
export const RATE = 30;

const STEPS = 240;
const FASTEST = 150;
const LONGEST_S = 9;
/** Too fast, and the ball flies over the hole. */
const CUP_SPEED = 85;
const BOUNCE = 0.78;
const SLOPE = 75;
/** How much the ground slows the ball down: always, and in proportion to its speed. */
const GRIP: Record<string, [number, number]> = { s: [170, 1.5], i: [7, 0.12] };
const GRASS: [number, number] = [28, 0.35];
const PUSH: Record<string, [number, number]> = { '<': [-1, 0], '>': [1, 0], '^': [0, -1], v: [0, 1] };

export interface Point {
  x: number;
  y: number;
}
export type Knock = 'wall' | 'post' | 'mole' | 'splash' | 'cup';
export interface Shot {
  /** x and y of every moment, in tenths. */
  path: number[];
  knocks: { at: number; what: Knock }[];
  end: Point;
  result: 'rest' | 'splash' | 'cup';
}

export const tileAt = (map: string[], x: number, y: number) => map[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '#';
export const middle = (column: number, row: number): Point => ({ x: (column + 0.5) * TILE, y: (row + 0.5) * TILE });

export function findAll(map: string[], tile: string): Point[] {
  return map.flatMap((row, y) => [...row].flatMap((c, x) => (c === tile ? [middle(x, y)] : [])));
}

/** Which way the solid half of a diagonal corner is. */
export function cornerOf(map: string[], column: number, row: number): [number, number] {
  return [map[row][column - 1] === '#' ? -1 : 1, (map[row - 1]?.[column] ?? '#') === '#' ? -1 : 1];
}

/** Calculates a whole shot at once, so it doesn't matter how slow the network is. `power` goes from 0 to 1. */
export function shoot(map: string[], from: Point, angle: number, power: number): Shot {
  let { x, y } = from;
  const speed = FASTEST * Math.max(0.05, Math.min(1, power));
  let vx = Math.cos(angle) * speed;
  let vy = Math.sin(angle) * speed;
  const [cup] = findAll(map, 'O');
  const path: number[] = [];
  const knocks: Shot['knocks'] = [];
  const save = () => path.push(Math.round(x * 10), Math.round(y * 10));
  const knock = (what: Knock) => {
    const at = path.length / 2;
    if (knocks[knocks.length - 1]?.at !== at) knocks.push({ at, what });
  };
  /** Moves the ball out of something solid and bounces it off. `nx` and `ny` point away from it. */
  const bounce = (nx: number, ny: number, depth: number, force: number) => {
    x += nx * depth;
    y += ny * depth;
    const into = vx * nx + vy * ny;
    if (into >= 0) return false;
    vx -= (1 + force) * into * nx;
    vy -= (1 + force) * into * ny;
    return into < -6;
  };
  let insideMole = false;
  save();

  for (let step = 1; step <= LONGEST_S * STEPS; step++) {
    x += vx / STEPS;
    y += vy / STEPS;
    const column = Math.floor(x / TILE);
    const row = Math.floor(y / TILE);

    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = column - 1; c <= column + 1; c++) {
        const tile = map[r]?.[c] ?? '#';
        if (tile === '#') {
          const [dx, dy] = [x - Math.max(c * TILE, Math.min(x, (c + 1) * TILE)), y - Math.max(r * TILE, Math.min(y, (r + 1) * TILE))];
          const far = Math.hypot(dx, dy);
          if (far && far < BALL && bounce(dx / far, dy / far, BALL - far, BOUNCE)) knock('wall');
        } else if (tile === 'o') {
          const post = middle(c, r);
          const far = Math.hypot(x - post.x, y - post.y);
          if (far && far < BALL + POST && bounce((x - post.x) / far, (y - post.y) / far, BALL + POST - far, 1.15)) knock('post');
        } else if (tile === 'x') {
          const [sx, sy] = cornerOf(map, c, r);
          const centre = middle(c, r);
          const [nx, ny] = [-sx * Math.SQRT1_2, -sy * Math.SQRT1_2];
          const away = (x - centre.x) * nx + (y - centre.y) * ny;
          const along = Math.abs((x - centre.x) * ny - (y - centre.y) * nx);
          if (away < BALL && away > -TILE && along < TILE * Math.SQRT1_2 && bounce(nx, ny, BALL - away, BOUNCE)) knock('wall');
        }
      }
    }

    const ground = tileAt(map, x, y);
    const [least, drag] = GRIP[ground] ?? GRASS;
    const now = Math.hypot(vx, vy);
    const slower = Math.max(0, now - (least + drag * now) / STEPS);
    if (now) {
      vx *= slower / now;
      vy *= slower / now;
    }
    const push = PUSH[ground];
    if (push) {
      vx += (push[0] * SLOPE) / STEPS;
      vy += (push[1] * SLOPE) / STEPS;
    }

    if (Math.hypot(x - cup.x, y - cup.y) < CUP && slower < CUP_SPEED) {
      ({ x, y } = cup);
      save();
      knock('cup');
      return { path, knocks, end: cup, result: 'cup' };
    }
    if (ground === '~') {
      save();
      knock('splash');
      return { path, knocks, end: from, result: 'splash' };
    }
    if (ground === '1' || ground === '2') {
      const mole = middle(Math.floor(x / TILE), Math.floor(y / TILE));
      if (!insideMole && Math.hypot(x - mole.x, y - mole.y) < 3.4) {
        const other = findAll(map, ground).find((m) => m.x !== mole.x || m.y !== mole.y)!;
        x = other.x;
        y = other.y;
        insideMole = true;
        knock('mole');
      }
    } else insideMole = false;

    if (step % (STEPS / RATE) === 0) save();
    if (slower < 1.5 && !push) break;
  }
  save();
  return { path, knocks, end: { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }, result: 'rest' };
}

/** For every tile, how many tiles are left to the hole. Moles are shortcuts. */
export function distances(map: string[]) {
  const far = Array.from({ length: HEIGHT }, () => Array.from({ length: WIDTH }, () => Infinity));
  const [cup] = findAll(map, 'O');
  const queue: [number, number][] = [[Math.floor(cup.x / TILE), Math.floor(cup.y / TILE)]];
  far[queue[0][1]][queue[0][0]] = 0;
  for (const [c, r] of queue) {
    const next: [number, number][] = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]];
    if (/[12]/.test(map[r][c])) next.push(...findAll(map, map[r][c]).map((m): [number, number] => [Math.floor(m.x / TILE), Math.floor(m.y / TILE)]));
    for (const [nc, nr] of next) {
      if (!map[nr]?.[nc] || /[#~]/.test(map[nr][nc]) || far[nr][nc] < Infinity) continue;
      far[nr][nc] = far[r][c] + 1;
      queue.push([nc, nr]);
    }
  }
  return ({ x, y }: Point) => {
    const steps = far[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? Infinity;
    return steps * TILE + Math.hypot(x - cup.x, y - cup.y) / 10;
  };
}

/** A decent shot, found by trying some. More tries are better. */
export function findShot(map: string[], from: Point, tries: number, left = distances(map)) {
  let best = { angle: 0, power: 0.5, left: Infinity };
  const [cup] = findAll(map, 'O');
  for (let i = 0; i < tries; i++) {
    const straight = Math.atan2(cup.y - from.y, cup.x - from.x);
    const angle = i % 3 ? Math.random() * 2 * Math.PI : straight + (Math.random() - 0.5) * 0.3;
    const power = 0.12 + Math.random() * 0.88;
    const shot = shoot(map, from, angle, power);
    const score = shot.result === 'cup' ? -1 : shot.result === 'splash' ? 1e4 : left(shot.end);
    if (score < best.left) best = { angle, power, left: score };
  }
  return best;
}
