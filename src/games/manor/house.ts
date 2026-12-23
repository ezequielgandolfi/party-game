/** What people find when they search a room. */
export type Find = 'luck' | 'weapon' | 'trick';

/** Four rooms on each of three floors, from the top left to the bottom right. */
export const ROOMS: { name: string; the: string; find: Find }[] = [
  { name: 'Observatory', the: 'the Observatory', find: 'trick' },
  { name: 'Bedroom', the: 'the Bedroom', find: 'luck' },
  { name: 'Bathroom', the: 'the Bathroom', find: 'weapon' },
  { name: 'Trophy Room', the: 'the Trophy Room', find: 'weapon' },
  { name: 'Library', the: 'the Library', find: 'trick' },
  { name: 'Gallery', the: 'the Gallery', find: 'luck' },
  { name: 'Ballroom', the: 'the Ballroom', find: 'luck' },
  { name: 'Dining Room', the: 'the Dining Room', find: 'weapon' },
  { name: 'Cellar', the: 'the Cellar', find: 'luck' },
  { name: 'Laboratory', the: 'the Laboratory', find: 'weapon' },
  { name: 'Kitchen', the: 'the Kitchen', find: 'weapon' },
  { name: 'Conservatory', the: 'the Conservatory', find: 'luck' },
];
export const COLUMNS = 4;
export const STEPS = 2;

/** The walk of the count, which goes around for ever. */
export const ROUTE = [0, 1, 2, 3, 7, 11, 10, 6, 5, 9, 8, 4];
export const afterCount = (room: number) => ROUTE[(ROUTE.indexOf(room) + 1) % ROUTE.length];

type Pair = readonly [number, number];
/** People can see through these. Each room has at most one, so it is clear at a glance who sees whom. */
export const ARCHES: Pair[] = [[1, 2], [4, 5], [6, 7], [9, 10]];
export const DOORS: Pair[] = [[0, 1], [2, 3], [5, 6], [8, 9], [10, 11]];
/** The upper room first. */
export const LADDERS: Pair[] = [[0, 4], [3, 7], [4, 8], [5, 9], [6, 10], [7, 11]];

const joins = (pairs: Pair[], room: number) => pairs.flatMap(([a, b]) => (a === room ? [b] : b === room ? [a] : []));
export const nextTo = (room: number) => joins([...ARCHES, ...DOORS, ...LADDERS], room);
export const across = (room: number): number | undefined => joins(ARCHES, room)[0];
export const canSee = (from: number, to: number, dark = false) => from === to || (!dark && across(from) === to);

/** The rooms on the shortest way, both ends included. */
export function wayTo(from: number, to: number): number[] {
  const ways = [[from]];
  const seen = new Set([from]);
  for (const way of ways) {
    const here = way[way.length - 1];
    if (here === to) return way;
    for (const next of nextTo(here)) {
      if (seen.has(next)) continue;
      seen.add(next);
      ways.push([...way, next]);
    }
  }
  return [from, to];
}
export const inReach = (from: number, steps = STEPS) => ROOMS.map((_, room) => room).filter((room) => wayTo(from, room).length <= steps + 1);
