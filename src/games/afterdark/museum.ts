import { pick, shuffle } from '../../server/random.ts';
import { HEIGHT, WIDTH } from './view.ts';

export const ROOMS = WIDTH * HEIGHT;
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export interface Guard {
  at: number;
  route: number[];
  goal?: number;
}
export interface Floor {
  doors: number[];
  lift: number;
  switches: number[];
  painting: number;
  guards: Guard[];
  /** A way to do it without noise or gadgets: for each thief, where to be after each round. */
  solution: number[][];
}

/** The room on that side, even behind a wall. */
export function beside(room: number, side: number) {
  const x = (room % WIDTH) + SIDES[side][0];
  const y = Math.floor(room / WIDTH) + SIDES[side][1];
  return x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT ? undefined : y * WIDTH + x;
}
export const neighbours = (doors: number[], room: number) => [0, 1, 2, 3].flatMap((side) => (doors[room] & (1 << side) ? [beside(room, side)!] : []));

/** The rooms after `from` on a shortest way to `to`. It avoids `bad` rooms if that takes no longer. */
export function wayTo(doors: number[], from: number, to: number, bad: Set<number> = new Set()): number[] {
  const back = new Map<number, number>([[from, from]]);
  let edge = [from];
  while (edge.length && !back.has(to)) {
    const next: number[] = [];
    for (const room of [...edge].sort((a, b) => Number(bad.has(a)) - Number(bad.has(b)))) {
      for (const n of neighbours(doors, room)) if (!back.has(n)) {
        back.set(n, room);
        next.push(n);
      }
    }
    edge = next;
  }
  const way: number[] = [];
  for (let room = to; room !== from; room = back.get(room)!) way.unshift(room);
  return way;
}
export const distance = (doors: number[], a: number, b: number) => wayTo(doors, a, b).length;

/** Where a guard goes next: to the noise he heard, back to his round, or along it. */
export function nextOf(doors: number[], { at, route, goal }: Guard): number {
  if (goal !== undefined && goal !== at) return wayTo(doors, at, goal)[0];
  const i = route.indexOf(at);
  if (i >= 0) return route[(i + 1) % route.length];
  const home = route.reduce((best, room) => (distance(doors, at, room) < distance(doors, at, best) ? room : best));
  return wayTo(doors, at, home)[0];
}
export function walkOn(doors: number[], guard: Guard): Guard {
  const at = nextOf(doors, guard);
  return { at, route: guard.route, goal: guard.goal === at || guard.goal === guard.at ? undefined : guard.goal };
}
/** Every guard sees his own room and the one he walks into next. Nobody is ever seen in the lift. */
export function litBy(doors: number[], lift: number, guards: Guard[]) {
  const lit = new Set(guards.flatMap((g) => [g.at, nextOf(doors, g)]));
  lit.delete(lift);
  return lit;
}

/** For each of the next rounds: what is lit when the thieves walk, and what is lit until its end. */
export function lightsAhead(doors: number[], lift: number, start: Guard[], speed: number, rounds: number) {
  let guards = start;
  return Array.from({ length: rounds }, () => {
    const first = litBy(doors, lift, guards);
    const all = new Set(first);
    for (let i = 0; i < speed; i++) {
      guards = guards.map((g) => walkOn(doors, g));
      litBy(doors, lift, guards).forEach((r) => all.add(r));
    }
    return all;
  });
}

interface Spot {
  room: number;
  mask: number;
  from?: Spot;
}
const trail = (spot: Spot | undefined): number[] => (spot?.from ? [...trail(spot.from), spot.room] : []);

/**
 * Sneaks from room to room, one per round, past the given lights. Collects all `goals` and ends in one of them, or in
 * `last` after them, but not before round `soonest`. It only stops in the room `avoid` at the very end. Returns where to be after each round, or nothing without a way.
 */
export function sneak(doors: number[], from: number, goals: number[], lights: Set<number>[], last?: number, { avoid = -1, soonest = 0 } = {}): number[] | undefined {
  const full = (1 << goals.length) - 1;
  let spots: Spot[] = [{ room: from, mask: 0 }];
  for (const [round, lit] of lights.entries()) {
    const seen = new Set<number>();
    const next: Spot[] = [];
    for (const spot of spots) {
      for (const room of [spot.room, ...neighbours(doors, spot.room)]) {
        if (lit.has(room)) continue;
        const at = goals.indexOf(room);
        const mask = spot.mask | (at >= 0 ? 1 << at : 0);
        const key = room * 256 + mask;
        if (seen.has(key)) continue;
        seen.add(key);
        const reached = { room, mask, from: spot };
        if (mask === full && round + 1 >= soonest && (last === undefined ? at >= 0 || !goals.length : room === last && spot.mask === full)) return trail(reached);
        if (room !== avoid) next.push(reached);
      }
    }
    spots = next;
  }
  return undefined;
}

const LONGEST = 40;
const MOST_ROUNDS = 24;

/**
 * The first thief takes the painting once all switches are off and the others are back in the lift, and then hurries
 * back past guards who hurry too. Tries every way to share the switches.
 */
export function solve({ doors, lift, switches, painting, guards }: Omit<Floor, 'solution'>, thieves: number, speed = 1) {
  const lights = lightsAhead(doors, lift, guards, speed, LONGEST);
  const all = (1 << switches.length) - 1;
  const inSet = (set: number) => switches.filter((_, i) => set & (1 << i));
  const rounds = Array.from({ length: all + 1 }, (_, set) => (set ? sneak(doors, lift, inSet(set), lights, lift, { avoid: painting }) : []));
  const share = (set: number, count: number): number[][] | undefined => {
    if (!count) return set ? undefined : [];
    let best: number[][] | undefined;
    for (let mine = set; ; mine = (mine - 1) & set) {
      const rest = rounds[mine] && share(set & ~mine, count - 1);
      const team = rest && [rounds[mine]!, ...rest];
      if (team && (!best || longest(team) < longest(best))) best = team;
      if (!mine) return best;
    }
  };
  let best: number[][] | undefined;
  for (let mine = 0; mine <= all; mine++) {
    const others = share(all & ~mine, thieves - 1);
    const there = others && sneak(doors, lift, inSet(mine), lights, painting, { avoid: painting, soonest: longest(others) + 1 });
    if (!there) continue;
    let now = guards;
    for (let i = 0; i < there.length * speed; i++) now = now.map((g) => walkOn(doors, g));
    const back = sneak(doors, painting, [lift], lightsAhead(doors, lift, now, speed + 1, LONGEST));
    const team = back && [[...there, ...back], ...others];
    if (team && (!best || longest(team) < longest(best))) best = team;
  }
  return best;
}
const longest = (team: number[][]) => Math.max(0, ...team.map((way) => way.length));

function newDoors() {
  const doors = Array(ROOMS).fill(0) as number[];
  const walls = shuffle(doors.flatMap((_, room) => [1, 2].flatMap((side) => (beside(room, side) === undefined ? [] : [{ room, side }]))));
  const group = doors.map((_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : root(group[i]));
  for (const { room, side } of walls) {
    const other = beside(room, side)!;
    const joins = root(room) !== root(other);
    if (!joins && Math.random() > 0.5) continue;
    group[root(room)] = root(other);
    doors[room] |= 1 << side;
    doors[other] |= 1 << (side + 2) % 4;
  }
  return doors;
}

/** A walk through different rooms that ends next to where it began. */
function newRoute(doors: number[], length: number, avoid: Set<number>): number[] | undefined {
  const walk = (route: number[]): number[] | undefined => {
    const around = shuffle(neighbours(doors, route[route.length - 1]));
    if (route.length === length) return around.includes(route[0]) ? route : undefined;
    for (const room of around) {
      const found = !avoid.has(room) && !route.includes(room) && walk([...route, room]);
      if (found) return found;
    }
    return undefined;
  };
  return shuffle(doors.map((_, i) => i).filter((r) => !avoid.has(r))).slice(0, 6).map((r) => walk([r])).find(Boolean);
}

export function newFloor(guardCount: number, switchCount: number, thieves: number): Floor {
  for (;;) {
    const doors = newDoors();
    const lift = (HEIGHT - 1) * WIDTH + Math.floor(Math.random() * WIDTH);
    const avoid = new Set([lift]);
    const guards: Guard[] = [];
    for (let i = 0; i < guardCount; i++) {
      const route = newRoute(doors, pick([4, 6, 8, 8, 12]), avoid);
      if (!route) break;
      // Routes may cross, but not share most of their rooms.
      route.filter((_, n) => n % 2).forEach((r) => avoid.add(r));
      guards.push({ at: route[0], route });
    }
    if (guards.length < guardCount) continue;
    const far = doors.map((_, i) => i).filter((r) => distance(doors, lift, r) > 1);
    const painting = pick(far.filter((r) => distance(doors, lift, r) > 4));
    if (painting === undefined) continue;
    const switches = shuffle(far.filter((r) => r !== painting)).slice(0, switchCount);
    const close = guards.flatMap((g) => g.route).flatMap((r) => [r, ...neighbours(doors, r)]);
    if ([painting, ...switches].filter((r) => close.includes(r)).length < switchCount) continue;
    const solution = solve({ doors, lift, switches, painting, guards }, thieves);
    if (solution && solution[0].length <= MOST_ROUNDS) return { doors, lift, switches, painting, guards, solution };
  }
}
