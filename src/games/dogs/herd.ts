import { fences, FIELD, gateOf, type Level, type Segment } from './levels.ts';

export const TICK_MS = 100;
const DT = TICK_MS / 1000;
const EDGE = 34;
const SHEEP_SIZE = 25;
const DOG_SPEED = 340;
const SWIM_SPEED = 150;
/** How near a dog has to be before a sheep runs, and how fast it runs then. */
export const FEAR = 235;
const BAD_FEAR = 170;
const RUN = { least: 70, most: 225 };
const GRIP = 0.4;
const SPACE = 58;
const FAMILY = 330;
export const BARK = { reach: 360, ms: 700, rest: 5000 };
/** How far into the pen a sheep has to be. */
const INSIDE = 38;

export interface Point {
  x: number;
  y: number;
}

export interface Woolly extends Point {
  vx: number;
  vy: number;
  bad: boolean;
  home: boolean;
  scared: boolean;
  left: boolean;
  /** What it does when nobody is near. */
  goal?: Point;
  thinkAt: number;
}

export interface Dog extends Point {
  goal: Point;
  left: boolean;
  runs: boolean;
  swims: boolean;
  barkUntil: number;
  barkAgain: number;
  /** How many sheep it brought home. */
  brought: number;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);
const inField = (p: Point) => ({ x: Math.max(EDGE, Math.min(FIELD.width - EDGE, p.x)), y: Math.max(EDGE, Math.min(FIELD.height - EDGE, p.y)) });
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function nearestOn([x1, y1, x2, y2]: Segment, p: Point): Point {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const t = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / (dx * dx + dy * dy)));
  return { x: x1 + dx * t, y: y1 + dy * t };
}

/** The sheep and the dogs of one meadow. */
export class Herd {
  now = 0;
  sheep: Woolly[];
  dogs: Dog[];
  private walls: Segment[];

  constructor(readonly level: Level, dogs: number, count: number) {
    this.walls = [...level.hedges, ...fences(level.pen)];
    this.sheep = Array.from({ length: count }, (_, i) => {
      const [x, y] = level.starts[i % level.starts.length];
      return { ...inField({ x: x + between(-130, 130), y: y + between(-110, 110) }), vx: 0, vy: 0, bad: i < level.bad, home: false, scared: false, left: Math.random() < 0.5, thinkAt: between(0, 3000) };
    });
    const gate = gateOf(level.pen);
    this.dogs = Array.from({ length: dogs }, (_, i) => {
      const side = (i - (dogs - 1) / 2) * 125;
      const at = inField({ x: gate.x + gate.out.x * 90 + gate.out.y * side, y: gate.y + gate.out.y * 90 + gate.out.x * side });
      return { ...at, goal: at, left: gate.out.x < 0, runs: false, swims: false, barkUntil: 0, barkAgain: 0, brought: 0 };
    });
  }

  send(dog: number, to: Point) {
    this.dogs[dog].goal = inField(to);
  }

  bark(dog: number) {
    const d = this.dogs[dog];
    if (this.now < d.barkAgain) return false;
    d.barkUntil = this.now + BARK.ms;
    d.barkAgain = this.now + BARK.rest;
    return true;
  }

  /** Returns how many sheep got home. */
  tick() {
    this.now += TICK_MS;
    for (const d of this.dogs) this.run(d);
    for (const s of this.sheep) if (!s.home) this.move(s);
    this.spread();
    let arrived = 0;
    for (const s of this.sheep) {
      if (s.home) this.stroll(s);
      else if (this.inPen(s)) {
        s.home = true;
        s.scared = false;
        arrived++;
        [...this.dogs].sort((a, b) => far(a, s) - far(b, s))[0].brought++;
      }
    }
    return arrived;
  }

  get home() {
    return this.sheep.filter((s) => s.home).length;
  }

  private inPen(p: Point, margin = INSIDE) {
    const { x, y, w, h } = this.level.pen;
    return p.x > x + margin && p.x < x + w - margin && p.y > y + margin && p.y < y + h - margin;
  }

  /** Dogs jump over hedges and fences, and swim through ponds. */
  private run(d: Dog) {
    const distance = far(d, d.goal);
    d.swims = this.level.ponds.some(([x, y, r]) => Math.hypot(d.x - x, d.y - y) < r);
    const reach = (d.swims ? SWIM_SPEED : DOG_SPEED) * DT;
    d.runs = distance > 6;
    if (!d.runs) return;
    if (Math.abs(d.goal.x - d.x) > 12) d.left = d.goal.x < d.x;
    const part = Math.min(1, reach / distance);
    d.x += (d.goal.x - d.x) * part;
    d.y += (d.goal.y - d.y) * part;
  }

  private move(s: Woolly) {
    let [x, y, scare] = [0, 0, 0];
    for (const d of this.dogs) {
      const distance = Math.max(1, far(s, d));
      const loud = this.now < d.barkUntil;
      const reach = loud ? BARK.reach : s.bad ? BAD_FEAR : FEAR;
      if (distance > reach) continue;
      const force = loud ? 1 : 1 - distance / reach;
      x += ((s.x - d.x) / distance) * (0.25 + force);
      y += ((s.y - d.y) / distance) * (0.25 + force);
      scare = Math.max(scare, force);
    }
    s.scared = scare > 0;
    let speed = 0;
    if (s.scared) {
      const length = Math.hypot(x, y) || 1;
      [x, y] = [x / length, y / length];
      const family = s.bad ? [] : this.sheep.filter((o) => o !== s && !o.home && !o.bad && far(o, s) < FAMILY);
      if (family.length) {
        const [cx, cy] = [family.reduce((sum, o) => sum + o.x, 0) / family.length - s.x, family.reduce((sum, o) => sum + o.y, 0) / family.length - s.y];
        const pull = Math.min(1, Math.hypot(cx, cy) / 120) * 0.55 / (Math.hypot(cx, cy) || 1);
        x += cx * pull + (family.reduce((sum, o) => sum + o.vx, 0) / family.length / RUN.most) * 0.3;
        y += cy * pull + (family.reduce((sum, o) => sum + o.vy, 0) / family.length / RUN.most) * 0.3;
      }
      speed = RUN.least + (RUN.most - RUN.least) * Math.min(1, scare * 1.7);
      if (s.bad) speed *= 1.1;
      s.goal = undefined;
      s.thinkAt = this.now + between(300, 1500);
    } else {
      this.think(s);
      if (s.goal) {
        [x, y] = [s.goal.x - s.x, s.goal.y - s.y];
        speed = Math.hypot(x, y) < 15 ? 0 : s.bad ? 60 : 32;
      }
    }
    [x, y] = this.around(s, x, y);
    const length = Math.hypot(x, y) || 1;
    s.vx += ((x / length) * speed - s.vx) * GRIP;
    s.vy += ((y / length) * speed - s.vy) * GRIP;
    s.x += s.vx * DT;
    s.y += s.vy * DT;
    this.collide(s);
    if (Math.abs(s.vx) > 14) s.left = s.vx < 0;
  }

  /** A sheep at the edge of the field runs along it instead of standing in a corner. */
  private around(s: Woolly, x: number, y: number): [number, number] {
    const room = 70;
    if (s.x < room && x < 0) [x, y] = [0.25, y + Math.sign(y || FIELD.height / 2 - s.y) * 0.6];
    if (s.x > FIELD.width - room && x > 0) [x, y] = [-0.25, y + Math.sign(y || FIELD.height / 2 - s.y) * 0.6];
    if (s.y < room && y < 0) [x, y] = [x + Math.sign(x || FIELD.width / 2 - s.x) * 0.6, 0.25];
    if (s.y > FIELD.height - room && y > 0) [x, y] = [x + Math.sign(x || FIELD.width / 2 - s.x) * 0.6, -0.25];
    return [x, y];
  }

  /** Grazes, and now and then walks a bit. The bad ones walk further, and away from everybody. */
  private think(s: Woolly) {
    if (this.now < s.thinkAt) return;
    const reach = s.bad ? 260 : 60;
    s.goal = Math.random() < (s.bad ? 0.75 : 0.4) ? inField({ x: s.x + between(-reach, reach), y: s.y + between(-reach, reach) }) : undefined;
    s.thinkAt = this.now + between(1500, 4500);
  }

  private stroll(s: Woolly) {
    const { x, y, w, h } = this.level.pen;
    if (this.now >= s.thinkAt) {
      s.goal = { x: between(x + 50, x + w - 50), y: between(y + 50, y + h - 50) };
      s.thinkAt = this.now + between(2500, 9000);
    }
    const goal = s.goal ?? s;
    const distance = far(goal, s);
    const speed = distance < 8 ? 0 : 45;
    s.vx = distance ? ((goal.x - s.x) / distance) * speed : 0;
    s.vy = distance ? ((goal.y - s.y) / distance) * speed : 0;
    s.x += s.vx * DT;
    s.y += s.vy * DT;
    if (Math.abs(s.vx) > 14) s.left = s.vx < 0;
  }

  private collide(s: Woolly) {
    const push = (from: Point, room: number) => {
      const distance = far(s, from) || 1;
      if (distance >= room) return;
      const [nx, ny] = [(s.x - from.x) / distance, (s.y - from.y) / distance];
      s.x = from.x + nx * room;
      s.y = from.y + ny * room;
      const into = Math.min(0, s.vx * nx + s.vy * ny);
      s.vx -= into * nx;
      s.vy -= into * ny;
    };
    for (const wall of this.walls) push(nearestOn(wall, s), SHEEP_SIZE + 9);
    for (const [x, y, r] of this.level.ponds) push({ x, y }, r + SHEEP_SIZE - 6);
    Object.assign(s, inField(s));
  }

  private spread() {
    const { sheep } = this;
    for (let i = 0; i < sheep.length; i++) {
      for (let j = i + 1; j < sheep.length; j++) {
        const [a, b] = [sheep[i], sheep[j]];
        const distance = far(a, b) || 1;
        if (distance >= SPACE || a.home !== b.home) continue;
        const push = Math.min(5, (SPACE - distance) / 3) / distance;
        const [dx, dy] = [(b.x - a.x) * push, (b.y - a.y) * push];
        a.x -= dx;
        a.y -= dy;
        b.x += dx;
        b.y += dy;
        if (a.home) continue;
        this.collide(a);
        this.collide(b);
      }
    }
  }
}
