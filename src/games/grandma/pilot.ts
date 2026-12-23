import { pick, shuffle } from '../../server/random.ts';
import { escapes, rides, runs, whereabouts, type Gadget, type Move, type Streets, type Trick } from './chase.ts';
import { distance, hopsFrom, STOPS, steps, stopAt, type District, type Hop } from './town.ts';

/** Picks by weight, so that nobody can predict the virtual players. */
function lean<T>(items: { item: T; score: number }[], heat: number): T {
  const best = Math.max(...items.map((i) => i.score));
  const weights = items.map((i) => Math.exp((i.score - best) / heat));
  let left = Math.random() * weights.reduce((a, b) => a + b, 0);
  return items[weights.findIndex((w) => (left -= w) <= 0)]?.item ?? items[0].item;
}

export interface Flight {
  at: number;
  known: number[];
  family: number[];
  streets: Streets;
  tricks: Record<Trick, number>;
  shown: boolean;
  left: number;
}

/** The chance that somebody of the family ends there in this turn. */
const danger = (n: number, family: number[]) => 1 - family.reduce((safe, at) => {
  const ways = hopsFrom(at).filter((hop) => hop.to === n).length + (at === n ? 1 : 0);
  return safe * (1 - Math.min(0.75, (2.2 * ways) / (hopsFrom(at).length + 1)));
}, 1);

const comfort = (n: number, { family }: Flight) =>
  -5 * danger(n, family) + 0.35 * Math.min(...family.map((at) => distance(at, n))) + 0.08 * hopsFrom(n).length;

export function flee(f: Flight): { path: Hop[]; trick?: Trick } {
  const options = escapes(f.at, f.streets);
  const crowd = (hop: Hop, ticket: Hop['mode'] | 'black') => Math.log(whereabouts(f.known, { tickets: [ticket], streets: f.streets }).length + 1);
  const one = lean(options.map((hop) => ({ item: hop, score: comfort(hop.to, f) + 0.55 * crowd(hop, hop.mode) })), 0.45);
  const fear = danger(one.to, f.family);
  const chance = Math.min(1, 2.5 / f.left);
  if (f.tricks.double && (fear > 0.4 || (f.known.length <= 3 && Math.random() < chance))) {
    const pairs = options.flatMap((a) => escapes(a.to, f.streets).filter((b) => b.to !== f.at).map((b) => [a, b]));
    return { path: lean(pairs.map((p) => ({ item: p, score: comfort(p[1].to, f) })), 0.4), trick: 'double' };
  }
  if (f.shown && f.tricks.disguise && Math.random() < 0.6) return { path: [one], trick: 'disguise' };
  if (f.tricks.black && f.known.length <= 6 && Math.random() < chance) return { path: [one], trick: 'black' };
  return { path: [one] };
}

export interface Hunt {
  at: number;
  known: number[];
  /** Where the others go. */
  taken: number[];
  streets: Streets;
  gadgets: Gadget[];
  left: number;
}

/** How likely it is that she will be on each stop after her next move. */
function forecast({ known, streets }: Hunt) {
  const odds = new Map<number, number>();
  for (const from of known) {
    const ways = escapes(from, streets);
    for (const { to } of ways) odds.set(to, (odds.get(to) ?? 0) + 1 / ways.length / known.length);
  }
  return odds;
}

export function hunt(h: Hunt): { move: Move; gadget?: Gadget; district?: District } {
  const odds = forecast(h);
  const value = (n: number) => {
    let score = h.taken.includes(n) ? 0 : 3 * (odds.get(n) ?? 0);
    for (const [to, p] of odds) score += p * 0.55 ** distance(n, to) * (h.taken.some((t) => distance(t, to) < distance(n, to)) ? 0.45 : 1);
    return score;
  };
  const ways: Move[] = [{ from: h.at, to: h.at, by: 'wait' }, ...hopsFrom(h.at).map(({ to, mode }): Move => ({ from: h.at, to, by: mode }))];
  const move = lean(ways.map((item) => ({ item, score: value(item.to) })), 0.07);
  const usual = value(move.to);
  if (Math.random() > Math.min(1, 3 / h.left)) return { move };
  for (const gadget of shuffle(h.gadgets)) {
    if (gadget === 'bike') {
      const best = rides(h.at).sort((a, b) => value(b) - value(a))[0];
      if (value(best) > usual * 1.25) return { move: { from: h.at, to: best, by: 'bike' }, gadget };
    }
    if (gadget === 'neighbour' && h.known.length >= 4) {
      const district = stopAt(pick(h.known)).district;
      return { move, gadget, district };
    }
    if (gadget === 'strike' && h.known.length <= 5) return { move, gadget };
    if ((gadget === 'block' || gadget === 'biscuits') && h.known.some((n) => distance(n, h.at) <= 2)) return { move, gadget };
  }
  return { move };
}

/** Where the dog should go. Without an order he follows her smell. */
export function lead(dog: number, h: Hunt) {
  const odds = forecast(h);
  const score = (n: number) => (h.taken.includes(n) ? 0 : 3 * (odds.get(n) ?? 0))
    + [...odds].reduce((sum, [to, p]) => sum + p * 0.55 ** steps(n, to), 0);
  return lean(runs(dog).map((n) => ({ item: n, score: score(n) })), 0.07);
}

export const sniff = (dog: number, smell: number) => pick(runs(dog).filter((n) => steps(n, smell) === Math.max(0, steps(dog, smell) - 2)));

/** The family starts far from her and from each other. */
export function startsFor(home: number, count: number) {
  const starts: number[] = [];
  const near = (n: number, all: number[]) => Math.min(...all.map((s) => distance(s, n)));
  while (starts.length < count) {
    const free = shuffle(STOPS.map((s) => s.n).filter((n) => distance(n, home) >= 2 && !starts.includes(n)));
    starts.push(free.sort((a, b) => near(b, [home, ...starts]) - near(a, [home, ...starts]))[0]);
  }
  return starts;
}
