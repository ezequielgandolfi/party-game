import { pick } from '../../server/random.ts';
import { FIELD, FLAG, PLACES, type Flock, type PlaceId } from './view.ts';

export const TICK_MS = 100;
const DT = TICK_MS / 1000;
const SPEED = 145;
const SCARED_SPEED = 260;
/** How much of the wanted speed a sheep gains in one tick. */
const GRIP = 0.45;
const EDGE = 44;
const PERSONAL_SPACE = 62;
const DOG_SPEED = 430;
const DOG_FEAR = 190;
const SCARED_MS = 900;

const between = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (value: number, max: number) => Math.max(EDGE, Math.min(max - EDGE, value));

/** 0 stands still, and 1 to 8 go clockwise from the right. Phones and the game steer with the same eight directions. */
export type Direction = number;
const angleOf = (d: Direction) => ((d - 1) * Math.PI) / 4;
const directionTo = (dx: number, dy: number): Direction => ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8) + 1;

interface Point {
  x: number;
  y: number;
}

export interface Sheep extends Point {
  index: number;
  vx: number;
  vy: number;
  left: boolean;
  dir: Direction;
  graze: boolean;
  gone: boolean;
  innocent: boolean;
  aimed: boolean;
  bleatUntil: number;
  scaredUntil: number;
  /** What a sheep without a person does: walk somewhere, rest, and choose again. */
  goal?: Point & { graze: boolean; restMs: number; giveUpAt: number };
  thinkAt: number;
}

/** Moves the sheep and the dog. It doesn't know which sheep are people, only which ones to steer. */
export class Field {
  now = 0;
  sheep: Sheep[];
  private dog?: Point & { vx: number; middle: number };

  constructor(count: number) {
    this.sheep = Array.from({ length: count }, (_, index) => ({
      index, x: between(EDGE, FIELD.width - EDGE), y: between(EDGE, FIELD.height - EDGE), vx: 0, vy: 0, left: Math.random() < 0.5,
      dir: 0, graze: false, gone: false, innocent: false, aimed: false, bleatUntil: 0, scaredUntil: 0, thinkAt: between(0, 2500),
    }));
  }

  tick(steered: Set<Sheep>) {
    this.now += TICK_MS;
    this.moveDog();
    for (const s of this.sheep) {
      if (s.gone) continue;
      if (!steered.has(s)) this.think(s);
      this.move(s);
    }
    this.spread();
  }

  /** Makes a sheep go somewhere as if it was its own idea. */
  send(s: Sheep, to: Point, graze: boolean, restMs: number, spread = 70) {
    const goal = { x: clamp(to.x + between(-spread, spread), FIELD.width), y: clamp(to.y + between(-spread, spread), FIELD.height) };
    s.goal = { ...goal, graze, restMs, giveUpAt: this.now + 16_000 };
    s.graze = false;
    s.thinkAt = this.now;
  }

  private think(s: Sheep) {
    if (this.now < s.thinkAt) return;
    const { goal } = s;
    if (!goal) {
      s.graze = false;
      this.choose(s);
      return;
    }
    const [dx, dy] = [goal.x - s.x, goal.y - s.y];
    if (Math.hypot(dx, dy) < 40 || this.now > goal.giveUpAt) {
      s.dir = 0;
      s.graze = goal.graze;
      s.goal = undefined;
      s.thinkAt = this.now + goal.restMs;
      return;
    }
    s.dir = directionTo(dx, dy);
    // People correct their course now and then, and sometimes stop to look at the TV.
    if (Math.random() < 0.07) {
      s.dir = 0;
      s.thinkAt = this.now + between(300, 1400);
    } else s.thinkAt = this.now + Math.min(between(250, 1000), (Math.hypot(dx, dy) / SPEED) * 1000);
  }

  private choose(s: Sheep) {
    const luck = Math.random();
    if (luck < 0.55) {
      const id = pick(Object.keys(PLACES) as PlaceId[]);
      this.send(s, PLACES[id], Math.random() < 0.6, between(1500, 5500));
    } else if (luck < 0.9) this.send(s, s, Math.random() < 0.5, between(800, 5000), 320);
    else this.send(s, { x: between(0, FIELD.width), y: between(0, FIELD.height) }, false, between(300, 2000), 0);
  }

  private move(s: Sheep) {
    const scared = this.now < s.scaredUntil;
    if (this.dog && Math.hypot(this.dog.x - s.x, this.dog.y - s.y) < DOG_FEAR) s.scaredUntil = this.now + SCARED_MS;
    const speed = scared ? SCARED_SPEED : s.dir && !s.graze ? SPEED : 0;
    const angle = scared && this.dog ? Math.atan2(s.y - this.dog.y, s.x - this.dog.x) : angleOf(s.dir);
    s.vx += (Math.cos(angle) * speed - s.vx) * GRIP;
    s.vy += (Math.sin(angle) * speed - s.vy) * GRIP;
    s.x = clamp(s.x + s.vx * DT, FIELD.width);
    s.y = clamp(s.y + s.vy * DT, FIELD.height);
    if (Math.abs(s.vx) > 12) s.left = s.vx < 0;
  }

  /** Sheep make a little room for each other, so none hides behind another. */
  private spread() {
    const here = this.sheep.filter((s) => !s.gone);
    here.forEach((a, i) => {
      for (const b of here.slice(i + 1)) {
        const [dx, dy] = [b.x - a.x || 0.5, b.y - a.y];
        const distance = Math.hypot(dx, dy);
        if (distance >= PERSONAL_SPACE) continue;
        const push = Math.min(4, (PERSONAL_SPACE - distance) / 4) / distance;
        a.x = clamp(a.x - dx * push, FIELD.width);
        a.y = clamp(a.y - dy * push, FIELD.height);
        b.x = clamp(b.x + dx * push, FIELD.width);
        b.y = clamp(b.y + dy * push, FIELD.height);
      }
    });
  }

  releaseDog() {
    const fromLeft = Math.random() < 0.5;
    const middle = between(170, FIELD.height - 170);
    this.dog = { x: fromLeft ? -90 : FIELD.width + 90, y: middle, middle, vx: fromLeft ? DOG_SPEED : -DOG_SPEED };
  }

  private moveDog() {
    const { dog } = this;
    if (!dog) return;
    dog.x += dog.vx * DT;
    dog.y = dog.middle + Math.sin(dog.x / 190) * 130;
    if (dog.x < -100 || dog.x > FIELD.width + 100) this.dog = undefined;
  }

  isStill = (s: Sheep) => !s.dir && Math.hypot(s.vx, s.vy) < 25;

  flock(): Flock {
    const out = this.sheep.flatMap((s) => [
      Math.round(s.x), Math.round(s.y),
      (s.graze && !s.dir ? FLAG.graze : 0) | (Math.hypot(s.vx, s.vy) > 25 ? FLAG.walk : 0) | (s.left ? FLAG.left : 0) |
        (this.now < s.bleatUntil ? FLAG.bleat : 0) | (s.gone ? FLAG.gone : 0) | (s.innocent ? FLAG.innocent : 0) | (s.aimed ? FLAG.aimed : 0),
    ]);
    return this.dog ? [...out, Math.round(this.dog.x), Math.round(this.dog.y), Math.sign(this.dog.vx)] : out;
  }
}
