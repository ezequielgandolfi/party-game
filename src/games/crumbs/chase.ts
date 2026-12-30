import { pick } from '../../server/random.ts';
import {
  back, BEDS, DIRS, exits, FIND, gap, indexOf, isOpen, newMaze, PORCH, same, spotOf, START, step, stepsTo, type Maze,
} from './maze.ts';
import { CATS, COLS, FINDS, MOODS, POINTS, ROWS, type FindId, type Frame, type Spot } from './view.ts';

export const TICK_MS = 50;
/** All speeds are in places per second. */
export const HERO_SPEED = 5.4;
const FLUFF_SPEED = 13;
const BASKET_SPEED = 3;
/** How near a cat has to be to catch you. */
const TOUCH = 0.55;
/** A turn still counts this far behind a corner, because the picture on the TV is always a little late. */
const LATE = 0.45;
/** Everything stops for a moment after a cat was sucked up. */
const GULP_MS = 450;
const BRAVE_MS = 2000;
const FIND_MS = 10_000;
const NEW_FIND_AT = [0.3, 0.7];
/** When each cat gets up. The first one never sleeps. */
const NAPS = [0, 4000, 12_000, 22_000];
/** The cats go to their own corners, then hunt, then go to their corners again, and so on. */
const SHIFTS = [6000, 20_000, 6000, 20_000, 4000, 25_000, 3000];
const CORNERS: Spot[] = [{ x: COLS - 2, y: 1 }, { x: 1, y: 1 }, { x: COLS - 2, y: ROWS - 2 }, { x: 1, y: ROWS - 2 }];

/** How a room gets harder. */
export const paceOf = (number: number) => ({
  cats: Math.min(5.6, 3 + (number - 1) * 0.25),
  scared: 2.4,
  turbo: Math.max(2500, 8000 - (number - 1) * 600),
  naps: Math.max(0.25, 1 - (number - 1) * 0.12),
});

interface Mover {
  /** The last place it reached. */
  spot: Spot;
  dir: number;
  /** How far it is on the way to the next place, from 0 to 1. */
  way: number;
}

interface Cat extends Mover {
  state: 'asleep' | 'leaving' | 'out' | 'fluff' | 'entering';
  scared: boolean;
  wakesAt: number;
  /** Where it is while it doesn't follow the corridors. */
  free: Spot;
}

export type Event =
  | { type: 'crumb' | 'battery' | 'caught' | 'clean' | 'appears' }
  | { type: 'cat'; count: number; points: number }
  | { type: 'find'; id: FindId; points: number };

const whereIs = ({ spot, dir, way }: Mover): Spot => ({ x: spot.x + DIRS[dir].x * way, y: spot.y + DIRS[dir].y * way });

/** One room: the vacuum cleaner, the cats and the crumbs. */
export class Chase {
  readonly crumbs = new Set<number>();
  readonly batteries = new Set<number>();
  hero!: Mover;
  cats!: Cat[];
  find?: FindId;
  score = 0;
  private pace: ReturnType<typeof paceOf>;
  private wanted?: number;
  private now = 0;
  private hunting = 0;
  private turboUntil = 0;
  private gulpUntil = 0;
  private findUntil = 0;
  private findsLeft = [...NEW_FIND_AT];
  private eaten = 0;
  private readonly total: number;
  private readonly wayHome: Map<number, number>;
  private ate?: number;
  private won?: Frame['won'];

  constructor(readonly number: number, readonly maze: Maze = newMaze()) {
    this.pace = paceOf(number);
    this.wayHome = stepsTo(maze, PORCH);
    for (const spot of maze.batteries) this.batteries.add(indexOf(spot));
    for (let i = 0; i < maze.walls.length; i++) {
      const spot = spotOf(i);
      const bare = same(spot, START) || spot.x === 0 || spot.x === COLS - 1 || this.batteries.has(i);
      if (isOpen(maze, spot) && !bare) this.crumbs.add(i);
    }
    this.total = this.crumbs.size;
    this.place();
  }

  /** Puts everybody back where they start. The crumbs stay as they are. */
  place() {
    this.hero = { spot: START, dir: 1, way: 0 };
    this.wanted = undefined;
    this.turboUntil = this.gulpUntil = this.eaten = this.hunting = 0;
    this.find = this.ate = this.won = undefined;
    this.cats = CATS.map((_, i): Cat => ({
      spot: PORCH, dir: 1, way: 0, scared: false, state: i ? 'asleep' : 'out', free: i ? BEDS[i - 1] : PORCH, wakesAt: this.now + NAPS[i] * this.pace.naps,
    }));
  }

  steer(dir: number) {
    this.wanted = dir;
  }

  get turbo() {
    return this.now < this.turboUntil;
  }

  private get resting() {
    let left = this.hunting;
    return SHIFTS.findIndex((ms) => (left -= ms) < 0) % 2 === 0;
  }

  tick(): Event[] {
    const events: Event[] = [];
    this.ate = this.won = undefined;
    this.now += TICK_MS;
    if (this.now < this.gulpUntil) return events;
    if (!this.turbo) {
      this.hunting += TICK_MS;
      this.cats.forEach((cat) => (cat.scared = false));
    }
    if (this.find && this.now > this.findUntil) this.find = undefined;
    this.moveHero(events);
    // Before and after the cats move, so nobody passes through anybody.
    if (this.meet(events)) return events;
    this.cats.forEach((cat, i) => this.moveCat(cat, i));
    if (this.meet(events)) return events;
    if (!this.crumbs.size && !this.batteries.size) events.push({ type: 'clean' });
    return events;
  }

  private canGo = (spot: Spot, dir: number) => isOpen(this.maze, step(spot, dir));

  private moveHero(events: Event[]) {
    const { hero, wanted } = this;
    if (wanted !== undefined && wanted !== hero.dir && hero.way > 0) {
      if (wanted === back(hero.dir)) {
        Object.assign(hero, { spot: step(hero.spot, hero.dir), dir: wanted, way: 1 - hero.way });
      } else if (hero.way < LATE && this.canGo(hero.spot, wanted)) Object.assign(hero, { dir: wanted, way: 0 });
    }
    let left = (HERO_SPEED * TICK_MS) / 1000;
    while (left > 0) {
      if (!hero.way) {
        if (this.wanted !== undefined && this.canGo(hero.spot, this.wanted)) hero.dir = this.wanted;
        if (!this.canGo(hero.spot, hero.dir)) return;
      }
      const move = Math.min(left, 1 - hero.way);
      left -= move;
      hero.way += move;
      if (hero.way > 0.999) {
        hero.spot = step(hero.spot, hero.dir);
        hero.way = 0;
        this.clean(events);
      }
    }
  }

  private clean(events: Event[]) {
    const { spot } = this.hero;
    const index = indexOf(spot);
    if (this.crumbs.delete(index)) {
      this.ate = index;
      this.score += POINTS.crumb;
      events.push({ type: 'crumb' });
      if (this.findsLeft.length && this.crumbs.size <= this.total * (1 - this.findsLeft[0])) {
        this.findsLeft.shift();
        this.drop();
        events.push({ type: 'appears' });
      }
    } else if (this.batteries.delete(index)) {
      this.ate = index;
      this.score += POINTS.battery;
      events.push(this.charge());
    }
    if (this.find && same(spot, FIND)) {
      const { id, points } = FINDS.find((f) => f.id === this.find)!;
      this.score += points;
      this.won = { at: spot, points };
      this.find = undefined;
      events.push({ type: 'find', id, points });
    }
  }

  /** What a battery does. */
  charge(): Event {
    this.eaten = 0;
    this.turboUntil = this.now + this.pace.turbo;
    for (const cat of this.cats) {
      if (cat.state === 'fluff' || cat.state === 'entering') continue;
      cat.scared = true;
      if (cat.state === 'out' && cat.way) Object.assign(cat, { spot: step(cat.spot, cat.dir), dir: back(cat.dir), way: 1 - cat.way });
    }
    return { type: 'battery' };
  }

  /** Somebody lost something here. */
  drop() {
    this.find = FINDS[Math.min(this.number, FINDS.length) - 1].id;
    this.findUntil = this.now + FIND_MS;
  }

  /** Whether the vacuum cleaner was caught. */
  private meet(events: Event[]) {
    const here = whereIs(this.hero);
    for (const cat of this.cats) {
      if (cat.state !== 'out' || gap(here, whereIs(cat)) > TOUCH) continue;
      if (!cat.scared) {
        events.push({ type: 'caught' });
        return true;
      }
      const points = POINTS.cats[Math.min(this.eaten++, POINTS.cats.length - 1)];
      this.score += points;
      this.won = { at: here, points };
      this.gulpUntil = this.now + GULP_MS;
      // The time stands still, also for the battery.
      this.turboUntil += GULP_MS;
      Object.assign(cat, { state: 'fluff', scared: false });
      events.push({ type: 'cat', count: this.eaten, points });
    }
    return false;
  }

  private moveCat(cat: Cat, i: number) {
    const seconds = TICK_MS / 1000;
    if (cat.state === 'asleep') {
      if (this.now >= cat.wakesAt) cat.state = 'leaving';
    } else if (cat.state === 'leaving') {
      const middle = cat.free.x === PORCH.x;
      if (this.glide(cat, middle ? PORCH : { x: PORCH.x, y: cat.free.y }, BASKET_SPEED * seconds) && middle) {
        Object.assign(cat, { state: 'out', spot: PORCH, dir: pick([1, 3]), way: 0 });
      }
    } else if (cat.state === 'entering') {
      if (this.glide(cat, BEDS[0], FLUFF_SPEED * seconds)) Object.assign(cat, { state: 'leaving', scared: false });
    } else this.walk(cat, i, seconds);
  }

  private glide(cat: Cat, to: Spot, far: number) {
    const all = gap(cat.free, to);
    if (all <= far) {
      cat.free = to;
      return true;
    }
    cat.free = { x: cat.free.x + ((to.x - cat.free.x) * far) / all, y: cat.free.y + ((to.y - cat.free.y) * far) / all };
    return false;
  }

  private walk(cat: Cat, i: number, seconds: number) {
    const inTunnel = this.maze.tunnels.includes(cat.spot.y) && (cat.spot.x < 2 || cat.spot.x > COLS - 3);
    const speed = cat.state === 'fluff' ? FLUFF_SPEED : cat.scared ? this.pace.scared : this.pace.cats * (inTunnel ? 0.6 : 1);
    let left = speed * seconds;
    while (left > 0) {
      if (!cat.way) {
        if (cat.state === 'fluff' && same(cat.spot, PORCH)) {
          Object.assign(cat, { state: 'entering', free: PORCH });
          return;
        }
        cat.dir = this.choose(cat, i);
      }
      const move = Math.min(left, 1 - cat.way);
      left -= move;
      cat.way += move;
      if (cat.way > 0.999) Object.assign(cat, { spot: step(cat.spot, cat.dir), way: 0 });
    }
  }

  private choose(cat: Cat, i: number) {
    const home = (dir: number) => this.wayHome.get(indexOf(step(cat.spot, dir)))!;
    if (cat.state === 'fluff') return exits(this.maze, cat.spot).reduce((best, dir) => (home(dir) < home(best) ? dir : best));
    const ways = exits(this.maze, cat.spot).filter((dir) => dir !== back(cat.dir));
    if (cat.scared) return pick(ways);
    const goal = this.resting ? CORNERS[i] : this.goalOf(i);
    return ways.reduce((best, dir) => (gap(step(cat.spot, dir), goal) < gap(step(cat.spot, best), goal) ? dir : best));
  }

  /** Every cat hunts in its own way. */
  private goalOf(i: number): Spot {
    const { spot, dir } = this.hero;
    const ahead = (n: number) => ({ x: spot.x + DIRS[dir].x * n, y: spot.y + DIRS[dir].y * n });
    if (i === 1) return ahead(4);
    if (i === 2) {
      const [middle, ginger] = [ahead(2), this.cats[0].spot];
      return { x: 2 * middle.x - ginger.x, y: 2 * middle.y - ginger.y };
    }
    return i === 3 && gap(this.cats[3].spot, spot) < 7 ? CORNERS[3] : spot;
  }

  frame(): Frame {
    const brave = this.turboUntil - this.now < BRAVE_MS;
    const place = (at: Spot, dir: number) => [Math.round(at.x * 100), Math.round(at.y * 100), dir];
    return {
      at: [
        ...place(whereIs(this.hero), this.hero.dir),
        ...this.cats.flatMap((cat) => {
          const mood: (typeof MOODS)[number] = cat.state === 'fluff' || cat.state === 'entering' ? 'fluff' : !cat.scared ? 'hunts' : brave ? 'brave' : 'scared';
          return [...place(cat.state === 'out' || cat.state === 'fluff' ? whereIs(cat) : cat.free, cat.dir), MOODS.indexOf(mood)];
        }),
      ],
      score: this.score, turbo: this.turbo, ...(this.ate !== undefined && { ate: this.ate }), ...(this.won && { won: this.won }),
    };
  }
}

/** For virtual players: the first step towards the nearest crumb around the cats, or away from a cat that is near. */
export function advise({ maze, hero, cats, crumbs, batteries }: Chase): number | undefined {
  const danger = cats.filter((c) => c.state === 'out' && !c.scared).map((c) => c.spot);
  const nearest = (spot: Spot) => Math.min(99, ...danger.map((d) => gap(d, spot)));
  const ahead = hero.way ? step(hero.spot, hero.dir) : hero.spot;
  const turn = back(hero.dir);
  if (nearest(ahead) < 4) {
    if (hero.way && nearest(ahead) < nearest(hero.spot)) return turn;
    const ways = exits(maze, ahead).filter((dir) => !hero.way || dir !== turn);
    return ways.reduce((best, dir) => (nearest(step(ahead, dir)) > nearest(step(ahead, best)) ? dir : best));
  }
  // Between two places it looks from both, the nearer one first. Otherwise it would turn around again and again.
  let edge: { spot: Spot; first?: number }[] = [{ spot: ahead }];
  if (hero.way) edge.splice(hero.way < 0.5 ? 0 : 1, 0, { spot: hero.spot, first: turn });
  const seen = new Set(edge.map(({ spot }) => indexOf(spot)));
  while (edge.length) {
    const next: typeof edge = [];
    for (const { spot, first } of edge) {
      if (crumbs.has(indexOf(spot)) || batteries.has(indexOf(spot))) return first ?? hero.dir;
      for (const dir of exits(maze, spot)) {
        const to = step(spot, dir);
        if (seen.has(indexOf(to)) || nearest(to) < 3) continue;
        seen.add(indexOf(to));
        next.push({ spot: to, first: first ?? dir });
      }
    }
    edge = next;
  }
  return pick(exits(maze, ahead));
}
