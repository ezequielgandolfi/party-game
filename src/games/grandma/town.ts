export type Mode = 'foot' | 'bus' | 'tram';
export type District = 'old' | 'park' | 'market' | 'hill' | 'harbour';

export interface Stop {
  n: number;
  x: number;
  y: number;
  district: District;
}

export interface Link {
  a: number;
  b: number;
  mode: Mode;
}

export interface Hop {
  to: number;
  mode: Mode;
}

export const WIDTH = 1290;
export const HEIGHT = 730;

export const DISTRICTS: Record<District, string> = {
  old: 'Old Town', park: 'The Park', market: 'The Market', hill: 'The Hill', harbour: 'The Harbour',
};

const place = (district: District, spots: [x: number, y: number][]) => spots.map(([x, y]) => ({ district, x, y }));

/** From left to right and from top to bottom, more or less, so that a number is easy to find. */
export const STOPS: Stop[] = [
  ...place('old', [[86, 92], [250, 66], [412, 92], [562, 70]]),
  ...place('market', [[742, 82], [896, 62]]),
  ...place('hill', [[1050, 92], [1206, 74]]),
  ...place('old', [[70, 232], [232, 216], [392, 236], [548, 214]]),
  ...place('market', [[722, 232], [880, 206]]),
  ...place('hill', [[1036, 240], [1198, 222]]),
  ...place('park', [[98, 374], [258, 360], [566, 364]]),
  ...place('market', [[728, 380], [884, 352]]),
  ...place('hill', [[1044, 386], [1212, 368]]),
  ...place('park', [[74, 514], [246, 506], [404, 524], [556, 508]]),
  ...place('harbour', [[718, 526], [872, 500], [1206, 512]]),
  ...place('park', [[338, 658], [520, 656]]),
  ...place('harbour', [[700, 666], [856, 648], [1020, 630]]),
].map((s, i) => ({ n: i + 1, ...s }));

export const HOME = 10;

const links = (mode: Mode, text: string): Link[] => text.split(' ').map((pair) => {
  const [a, b] = pair.split('-').map(Number);
  return { a, b, mode };
});

export const LINKS: Link[] = [
  ...links('foot', '1-2 2-3 3-4 5-6 7-8 1-9 3-11 4-12 5-13 6-14 7-15 8-16 9-10 10-11 11-12 13-14 14-15 15-16 2-10 9-17 '
    + '10-18 12-19 13-20 14-21 15-22 16-23 17-18 11-18 17-24 18-25 20-21 21-22 22-23 24-25 25-26 26-27 19-27 '
    + '20-28 21-29 23-30 28-29 25-31 26-31 27-32 31-32 28-33 29-34 33-34 34-35 29-35 30-35 12-13 27-28 4-5 6-7'),
  ...links('bus', '9-2 2-12 12-5 5-14 14-8 8-23 17-26 26-33 33-29 29-22 22-16 24-31 31-19 19-13 13-6 6-15 15-30 30-34 24-10'),
  ...links('tram', '1-4 25-3 3-20 20-35 35-23 8-5 25-32 32-20 4-7 7-21'),
];

const hops = new Map(STOPS.map((s): [number, Hop[]] => [s.n, []]));
for (const { a, b, mode } of LINKS) {
  hops.get(a)!.push({ to: b, mode });
  hops.get(b)!.push({ to: a, mode });
}

export const hopsFrom = (stop: number) => hops.get(stop)!;
export const stopAt = (n: number) => STOPS[n - 1];

function walkFrom(start: number, uses: (mode: Mode) => boolean) {
  const far = new Map([[start, 0]]);
  for (const at of far.keys()) {
    for (const { to, mode } of hopsFrom(at)) if (uses(mode) && !far.has(to)) far.set(to, far.get(at)! + 1);
  }
  return far;
}
const all = new Map(STOPS.map((s) => [s.n, walkFrom(s.n, () => true)]));
const onFoot = new Map(STOPS.map((s) => [s.n, walkFrom(s.n, (mode) => mode === 'foot')]));

/** Moves between two stops, with every kind of transport. */
export const distance = (a: number, b: number) => all.get(a)!.get(b)!;
export const steps = (a: number, b: number) => onFoot.get(a)!.get(b)!;
