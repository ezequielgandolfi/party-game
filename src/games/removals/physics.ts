import { extent, SOLIDS, type PieceId, type Point, type Poly } from './pieces.ts';

/** Centimetres, with the middle of the platform at 0,0 and y going down. The angle is in radians. */
export interface Pose {
  id: PieceId;
  x: number;
  y: number;
  a: number;
}

const HZ = 120;
const DT = 1 / HZ;
/** How many positions per second a path has. */
export const RATE = 20;
const EVERY = HZ / RATE;
const GRAVITY = 900;
const TOP_SPEED = 700;
const FRICTION = 0.62;
const ROUNDS = 14;
/** How deep things may touch, how fast they are pushed apart, and never faster than this. */
const SLOP = 0.4;
const PUSH = 0.18;
const PUSH_SPEED = 45;
const STILL = { speed: 1.5, spin: 0.02, steps: 30 };
const LONGEST = 7 * HZ;
/** After this long, whatever still rocks or rolls gets tired. */
const TIRED = 2.5 * HZ;
/** What moved less than this did not move. Without it, a pile would creep a bit with each piece. */
const TREMBLE = { far: 0.8, turn: 0.012 };
/** Below this, a piece is gone. */
export const ABYSS = 330;
export const DROP_GAP = 45;

interface Body {
  pose: Pose;
  vx: number;
  vy: number;
  spin: number;
  im: number;
  ii: number;
  parts: Poly[];
  world: Poly[];
  normals: Poly[];
  /** Around each part: left, top, right and bottom. */
  boxes: number[][];
  reach: number;
  gone: boolean;
}

interface Contact {
  a: Body;
  b: Body;
  key: string;
  nx: number;
  ny: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  depth: number;
  massN: number;
  massT: number;
  bias: number;
  pn: number;
  pt: number;
}

export interface Path {
  /** Which piece, and its x, y and angle for each frame. */
  moves: { piece: number; at: number[] }[];
  frames: number;
  /** When something hit the platform or another piece, in frames, and how hard, from 0 to 1. */
  knocks: { at: number; hard: number }[];
}

export interface Outcome {
  path: Path;
  end: Pose[];
  /** The indexes of the pieces that fell off. */
  lost: number[];
}

function place(body: Body) {
  const { x, y, a } = body.pose;
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  body.world = body.parts.map((p) => p.map((v) => ({ x: x + v.x * cos - v.y * sin, y: y + v.x * sin + v.y * cos })));
  body.boxes = body.world.map((p) => {
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const v of p) {
      left = Math.min(left, v.x);
      top = Math.min(top, v.y);
      right = Math.max(right, v.x);
      bottom = Math.max(bottom, v.y);
    }
    return [left, top, right, bottom];
  });
  body.normals = body.world.map((p) => p.map((v, i) => {
    const w = p[(i + 1) % p.length];
    const length = Math.hypot(w.x - v.x, w.y - v.y);
    return { x: (w.y - v.y) / length, y: (v.x - w.x) / length };
  }));
}

function bodyOf(pose: Pose): Body {
  const { parts, mass, inertia } = SOLIDS[pose.id];
  const body: Body = {
    pose: { ...pose }, vx: 0, vy: 0, spin: 0, im: 1 / mass, ii: 1 / inertia, parts, world: [], normals: [], boxes: [], gone: false,
    reach: Math.max(...parts.flat().map((v) => Math.hypot(v.x, v.y))),
  };
  place(body);
  return body;
}

function platform(width: number): Body {
  const [w, h] = [width / 2, 24];
  const body: Body = {
    pose: { id: 'safe', x: 0, y: 0, a: 0 }, vx: 0, vy: 0, spin: 0, im: 0, ii: 0, world: [], normals: [], boxes: [], gone: false, reach: w + 30,
    parts: [[{ x: -w, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: -w, y: h }]],
  };
  place(body);
  return body;
}

/** The side of `a` that is the furthest from `b`. */
function widestGap(a: Poly, normals: Poly, b: Poly) {
  let [best, side] = [-Infinity, 0];
  for (let i = 0; i < a.length; i++) {
    let gap = Infinity;
    for (const v of b) gap = Math.min(gap, normals[i].x * (v.x - a[i].x) + normals[i].y * (v.y - a[i].y));
    if (gap > best) [best, side] = [gap, i];
    if (best > 0) break;
  }
  return { gap: best, side };
}

function clip(from: Point, to: Point, nx: number, ny: number, limit: number): [Point, Point] | undefined {
  const [d1, d2] = [from.x * nx + from.y * ny - limit, to.x * nx + to.y * ny - limit];
  if (d1 > 0 && d2 > 0) return undefined;
  const between = () => ({ x: from.x + ((to.x - from.x) * d1) / (d1 - d2), y: from.y + ((to.y - from.y) * d1) / (d1 - d2) });
  return [d1 > 0 ? between() : from, d2 > 0 ? between() : to];
}

/** Where two convex shapes touch, and the direction out of the first. */
function touch(a: Poly, na: Poly, b: Poly, nb: Poly) {
  const one = widestGap(a, na, b);
  if (one.gap > 0) return undefined;
  const two = widestGap(b, nb, a);
  if (two.gap > 0) return undefined;
  const flipped = two.gap > one.gap * 0.95 + 0.05;
  const [ref, normals, other, others, { side }] = flipped ? [b, nb, a, na, two] : [a, na, b, nb, one];
  const n = normals[side];
  let [facing, least] = [0, Infinity];
  others.forEach((o, i) => {
    const dot = o.x * n.x + o.y * n.y;
    if (dot < least) [facing, least] = [i, dot];
  });
  const [v, w] = [ref[side], ref[(side + 1) % ref.length]];
  const [tx, ty] = [-n.y, n.x];
  let edge = clip(other[facing], other[(facing + 1) % other.length], -tx, -ty, -(v.x * tx + v.y * ty));
  edge = edge && clip(edge[0], edge[1], tx, ty, w.x * tx + w.y * ty);
  if (!edge) return undefined;
  const points = edge.map((p) => ({ ...p, depth: -(n.x * (p.x - v.x) + n.y * (p.y - v.y)) })).filter((p) => p.depth >= 0);
  return { points, nx: flipped ? -n.x : n.x, ny: flipped ? -n.y : n.y, key: `${flipped}${side}.${facing}` };
}

/** With `sleeping`, only the last body can touch anything. */
function contactsOf(bodies: Body[], before: Map<string, Contact>, sleeping: boolean) {
  const found: Contact[] = [];
  for (let i = 0; i < bodies.length; i++) {
    for (let j = sleeping ? bodies.length - 1 : i + 1; j < bodies.length && j > i; j++) {
      const [a, b] = [bodies[i], bodies[j]];
      if (a.gone || b.gone || Math.hypot(a.pose.x - b.pose.x, a.pose.y - b.pose.y) > a.reach + b.reach) continue;
      for (let p = 0; p < a.world.length; p++) {
        for (let q = 0; q < b.world.length; q++) {
          const [one, two] = [a.boxes[p], b.boxes[q]];
          if (one[0] > two[2] || two[0] > one[2] || one[1] > two[3] || two[1] > one[3]) continue;
          const hit = touch(a.world[p], a.normals[p], b.world[q], b.normals[q]);
          hit?.points.forEach((point, k) => {
            const { nx, ny } = hit;
            const [ax, ay, bx, by] = [point.x - a.pose.x, point.y - a.pose.y, point.x - b.pose.x, point.y - b.pose.y];
            const masses = a.im + b.im;
            const key = `${i}.${p}.${j}.${q}.${hit.key}.${k}`;
            const old = before.get(key);
            found.push({
              a, b, key, nx, ny, ax, ay, bx, by, depth: point.depth,
              massN: 1 / (masses + a.ii * (ax * ny - ay * nx) ** 2 + b.ii * (bx * ny - by * nx) ** 2),
              massT: 1 / (masses + a.ii * (ax * nx + ay * ny) ** 2 + b.ii * (bx * nx + by * ny) ** 2),
              bias: Math.min(PUSH_SPEED, (PUSH / DT) * Math.max(0, point.depth - SLOP)), pn: old?.pn ?? 0, pt: old?.pt ?? 0,
            });
          });
        }
      }
    }
  }
  return found;
}

function impulse({ a, b, ax, ay, bx, by }: Contact, x: number, y: number) {
  a.vx -= x * a.im;
  a.vy -= y * a.im;
  a.spin -= (ax * y - ay * x) * a.ii;
  b.vx += x * b.im;
  b.vy += y * b.im;
  b.spin += (bx * y - by * x) * b.ii;
}

const speedAlong = ({ a, b, ax, ay, bx, by }: Contact, x: number, y: number) =>
  (b.vx - b.spin * by - a.vx + a.spin * ay) * x + (b.vy + b.spin * bx - a.vy - a.spin * ax) * y;

/** Written out, because everything else together takes less time than this. */
function solve(contacts: Contact[]) {
  for (const c of contacts) impulse(c, c.pn * c.nx - c.pt * c.ny, c.pn * c.ny + c.pt * c.nx);
  for (let round = 0; round < ROUNDS; round++) {
    for (let i = 0; i < contacts.length; i++) {
      const c = contacts[i];
      const { a, b, nx, ny, ax, ay, bx, by } = c;
      let vx = b.vx - b.spin * by - a.vx + a.spin * ay;
      let vy = b.vy + b.spin * bx - a.vy - a.spin * ax;
      const pn = Math.max(0, c.pn + c.massN * (c.bias - vx * nx - vy * ny));
      const push = pn - c.pn;
      c.pn = pn;
      const [turnA, turnB] = [(ax * ny - ay * nx) * a.ii, (bx * ny - by * nx) * b.ii];
      vx += push * (nx * (a.im + b.im) - by * turnB - ay * turnA);
      vy += push * (ny * (a.im + b.im) + bx * turnB + ax * turnA);
      const most = FRICTION * pn;
      const pt = Math.max(-most, Math.min(most, c.pt - c.massT * (vy * nx - vx * ny)));
      const slide = pt - c.pt;
      c.pt = pt;
      const [x, y] = [push * nx - slide * ny, push * ny + slide * nx];
      a.vx -= x * a.im;
      a.vy -= y * a.im;
      a.spin -= (ax * y - ay * x) * a.ii;
      b.vx += x * b.im;
      b.vy += y * b.im;
      b.spin += (bx * y - by * x) * b.ii;
    }
  }
}

interface Shake {
  seconds: number;
  /** Pushes all pieces, as [sideways, down], at a time in seconds. */
  push(t: number): [number, number];
}

/** Lets everything move until it's still. With `sleeping`, only the last piece moves until it touches another one. */
export function settle(poses: Pose[], width: number, sway?: Shake, sleeping = false): Outcome {
  const floor = platform(width);
  const pieces = poses.map(bodyOf);
  const bodies = [floor, ...pieces];
  const tracks: number[][] = poses.map(() => []);
  const knocks: Path['knocks'] = [];
  const least = (sway?.seconds ?? 0) * HZ;
  let before = new Map<string, Contact>();
  let still = 0;
  const record = () => pieces.forEach(({ pose }, i) => tracks[i].push(Math.round(pose.x * 10) / 10, Math.round(pose.y * 10) / 10, Math.round(pose.a * 1000) / 1000));
  record();

  for (let n = 1; n <= LONGEST + least; n++) {
    const [sideways, down] = n <= least ? sway!.push(n * DT) : [0, 0];
    const tired = n > least + TIRED;
    const awake = sleeping ? pieces.slice(-1) : pieces;
    for (const b of awake) {
      if (b.gone) continue;
      b.vx = (b.vx + sideways * DT) * (tired ? 0.998 : 0.9995);
      b.vy = Math.min(TOP_SPEED, (b.vy + (GRAVITY + down) * DT) * 0.9995);
      b.spin *= tired ? 0.975 : 0.987;
    }
    const contacts = contactsOf(bodies, before, sleeping);
    if (contacts.some((c) => c.a !== floor)) sleeping = false;
    let hardest = 0;
    for (const c of contacts) {
      if (!c.pn) hardest = Math.max(hardest, -speedAlong(c, c.nx, c.ny));
    }
    if (hardest > 90 && (!knocks.length || n / EVERY - knocks[knocks.length - 1].at > 2)) {
      knocks.push({ at: Math.round(n / EVERY), hard: Math.min(1, Math.round(hardest / 50) / 10) });
    }
    solve(contacts);
    before = new Map(contacts.map((c) => [c.key, c]));
    let moving = false;
    for (const b of awake) {
      if (b.gone) continue;
      b.pose.x += b.vx * DT;
      b.pose.y += b.vy * DT;
      b.pose.a += b.spin * DT;
      if (b.pose.y > ABYSS) b.gone = true;
      if (Math.hypot(b.vx, b.vy) > STILL.speed || Math.abs(b.spin) > STILL.spin) moving = true;
      place(b);
    }
    if (n % EVERY === 0) record();
    still = moving || n <= least ? 0 : still + 1;
    if (still > STILL.steps) break;
  }
  record();

  const end = pieces.map(({ pose }, i) => {
    const start = poses[i];
    const trembled = Math.hypot(pose.x - start.x, pose.y - start.y) < TREMBLE.far && Math.abs(pose.a - start.a) < TREMBLE.turn;
    return trembled ? start : pose;
  });
  const frames = tracks[0]?.length / 3 || 0;
  const moves = tracks.flatMap((at, piece) => {
    const moved = at.some((v, i) => Math.abs(v - at[i % 3]) > (i % 3 === 2 ? TREMBLE.turn : TREMBLE.far));
    if (!moved) return [];
    const { x, y, a } = end[piece];
    if (!pieces[piece].gone) at.splice(-3, 3, x, y, a);
    return [{ piece, at }];
  });
  return { path: { moves, frames, knocks }, end, lost: pieces.flatMap((b, i) => (b.gone ? [i] : [])) };
}

/** The highest point of the pile, in cm over the platform. */
export const heightOf = (poses: Pose[]) => Math.round(Math.max(0, ...poses.map((p) => -(p.y + extent(p.id, p.a).top))));

export const quarter = (turn: number) => (turn * Math.PI) / 2;
export const mostAside = (width: number) => width / 2 + 60;

/** Lets a piece go over the pile. */
export function drop(pile: Pose[], width: number, id: PieceId, x: number, turn: number): Outcome {
  const a = quarter(turn);
  const y = -heightOf(pile) - DROP_GAP - extent(id, a).bottom;
  return settle([...pile, { id, x: Math.max(-mostAside(width), Math.min(mostAside(width), x)), y, a }], width, undefined, true);
}

/** The lift starts, and stops, and Norbert drives. */
export const ride = (pile: Pose[], width: number, rough: number): Outcome => settle(pile, width, {
  seconds: 3.2,
  push(t) {
    const jolt = (at: number, long: number) => (t > at && t < at + long ? Math.sin(((t - at) / long) * Math.PI) : 0);
    return [rough * GRAVITY * (jolt(0.3, 0.35) - jolt(0.65, 0.35) - jolt(1.5, 0.4) + jolt(1.9, 0.4) + jolt(2.6, 0.3) - jolt(2.9, 0.3)), GRAVITY * (0.3 * jolt(0.1, 0.5) - 0.3 * jolt(2.6, 0.5))];
  },
});

const without = (poses: Pose[], lost: number[]) => poses.filter((_, i) => !lost.includes(i));
export const left = ({ end, lost }: Outcome) => without(end, lost);

/** Tries a few ways, and takes the one that keeps the most and gets the highest. */
export function findDrop(pile: Pose[], width: number, id: PieceId, tries: number) {
  let best: { outcome: Outcome; worth: number } | undefined;
  for (let i = 0; i < tries; i++) {
    const turn = Math.floor(Math.random() * 4);
    const x = i ? (Math.random() - 0.5) * width * 0.6 : 0;
    const outcome = drop(pile, width, id, x, turn);
    const kept = left(outcome);
    const middle = kept.reduce((sum, p) => sum + Math.abs(p.x), 0) / (kept.length || 1);
    const worth = heightOf(kept) - 150 * outcome.lost.length - middle;
    if (!best || worth > best.worth) best = { outcome, worth };
  }
  return best!.outcome;
}
