import { pick, shuffle } from '../../server/random.ts';
import {
  besideTable, cellsOf, distances, playStep, startsOf, STEPS, type Bot, type CardKind, type Place,
} from './world.ts';
import type { HandCard } from './view.ts';

const STRAIGHT: CardKind[] = ['f1', 'f1', 'f2', 'f2', 'f2', 'f3'];
const TURNS: CardKind[] = ['left', 'left', 'right', 'right', 'around'];
const FUN: CardKind[] = ['turbo', 'dance', 'horn', 'horn'];
const REST: CardKind[] = [...STRAIGHT, ...STRAIGHT, ...TURNS, ...TURNS, ...FUN, 'b1', 'b1', 'b1'];

const HAND = 8;

/** Every hand can go somewhere: it always has two ways forward and both turns. */
export function dealHand(round: number): HandCard[] {
  const kinds: CardKind[] = ['left', 'right', ...shuffle(STRAIGHT).slice(0, 2), ...shuffle(REST).slice(0, HAND - 4)];
  const order = [...STRAIGHT, 'turbo', 'b1', 'left', 'right', 'around', 'dance', 'horn'];
  return kinds.sort((a, b) => order.indexOf(a) - order.indexOf(b)).map((kind, i) => ({ id: `${round}-${i}`, kind }));
}

/** Spaces from the closest place next to each table, table 1 first, and from the kitchen last. */
export const roadsOf = (place: Place) =>
  [...Array.from({ length: 6 }, (_, i) => besideTable(place, i + 1)), cellsOf(place, 'm')].map((goals) => distances(place, goals));

/** Where everybody starts and the first orders, all of them about as far away. */
export function fairStart(place: Place, count: number) {
  const starts = startsOf(place).slice(0, count);
  const roads = roadsOf(place);
  let best = { spread: Infinity, starts, tables: [] as number[] };
  for (let i = 0; i < 300; i++) {
    const tables = shuffle([1, 2, 3, 4, 5, 6]).slice(0, count);
    const far = tables.map((t, seat) => roads[t - 1][starts[seat][1]][starts[seat][0]]);
    const spread = Math.max(...far) - Math.min(...far);
    if (Math.min(...far) > 1 && spread < best.spread) best = { spread, starts, tables };
  }
  return best;
}

/** A good plan, found by trying some at random. */
export function pilot(place: Place, roads: number[][][], me: Bot, others: Bot[], hand: HandCard[], tries = 60): string[] {
  let best: HandCard[] = [];
  let most = -Infinity;
  for (let i = 0; i < tries; i++) {
    const plan = shuffle(hand).slice(0, STEPS);
    const bot = { ...me };
    const bots = [bot, ...others.map((o) => ({ ...o }))];
    let value = 0;
    plan.forEach(({ kind }, step) => {
      const beats = playStep(place, bots, new Map([[bot.id, kind]]), () => pick([1, 2, 3, 4, 5, 6]));
      for (const m of beats.flatMap((b) => b.moves)) if (m.id === bot.id && m.served) value += m.served.points * (12 - step);
    });
    const goal = roads[bot.soup ? bot.table! - 1 : 6];
    value += bot.down ? -25 : bot.soup * 5 - 2 * Math.min(20, goal[bot.y][bot.x]);
    if (value > most) [best, most] = [plan, value];
  }
  return best.map((c) => c.id);
}
