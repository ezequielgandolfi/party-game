export type SpaceType = 'start' | 'coins' | 'lose' | 'trap' | 'shop' | 'duel' | 'event' | 'wheel' | 'warp';
export type BoardId = 'ship' | 'market' | 'volcano';

export interface Space {
  type: SpaceType;
  x: number;
  y: number;
  /** Where a piece can go from here. The first is the default. */
  next: number[];
}

/** What an event of a board does. `n` counts double in the last rounds. */
export type Effect =
  | { do: 'gain'; n: number }
  | { do: 'everybody'; n: number }
  | { do: 'collect'; n: number }
  | { do: 'share'; n: number }
  | { do: 'item' }
  | { do: 'trophy' }
  | { do: 'back'; n: number }
  | { do: 'throw' }
  | { do: 'near'; n: number };

export interface BoardEvent {
  id: string;
  title: string;
  text: string;
  effect: Effect;
}

export interface Board {
  id: BoardId;
  name: string;
  spaces: Space[];
  /** What the two ways of each fork are called, by the space where they split. */
  forks: Record<number, [string, string]>;
  events: BoardEvent[];
}

const LETTERS: Record<string, SpaceType> = {
  S: 'start', c: 'coins', l: 'lose', t: 'trap', s: 'shop', d: 'duel', e: 'event', w: 'wheel', p: 'warp',
};

type Point = [x: number, y: number];

/** The boards are drawn on the whole screen, and then made a bit lower so that the texts fit above them. */
export const LOWER = { top: 62, scale: 0.93 };
const lower = (y: number) => Math.round(LOWER.top + y * LOWER.scale);

/** Points on a line or a smooth curve through `points`, all equally far apart. */
function spread(points: Point[], count: number, { smooth, closed }: { smooth: boolean; closed: boolean }): Point[] {
  const at = (i: number) => (closed ? points[(i + points.length) % points.length] : points[Math.min(points.length - 1, Math.max(0, i))]);
  const dense: Point[] = [];
  for (let i = 0; i < (closed ? points.length : points.length - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < 60; s++) {
      const t = s / 60;
      const mix = (k: 0 | 1) => (smooth
        ? 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
        : b[k] + (c[k] - b[k]) * t);
      dense.push([mix(0), mix(1)]);
    }
  }
  dense.push(closed ? dense[0] : points[points.length - 1]);
  const far = [0];
  for (let i = 1; i < dense.length; i++) far.push(far[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const step = far[far.length - 1] / (closed ? count : count - 1);
  return Array.from({ length: count }, (_, i) => dense[Math.max(0, far.findIndex((f) => f >= i * step - 0.01))]);
}

interface Branch {
  from: number;
  to: number;
  types: string;
  via: Point[];
  names: [string, string];
}

function build(main: string, points: Point[], smooth: boolean, branches: Branch[]): Pick<Board, 'spaces' | 'forks'> {
  const spaces: Space[] = spread(points, main.length, { smooth, closed: true })
    .map(([x, y], i) => ({ type: LETTERS[main[i]], x: Math.round(x), y: Math.round(y), next: [(i + 1) % main.length] }));
  const forks: Board['forks'] = {};
  for (const { from, to, types, via, names } of branches) {
    const ends = [from, to].map((i): Point => [spaces[i].x, spaces[i].y]);
    const line = spread([ends[0], ...via, ends[1]], types.length + 2, { smooth, closed: false }).slice(1, -1);
    const first = spaces.length;
    spaces[from].next.push(first);
    forks[from] = names;
    line.forEach(([x, y], i) => spaces.push({ type: LETTERS[types[i]], x: Math.round(x), y: Math.round(y), next: [i === line.length - 1 ? to : first + i + 1] }));
  }
  return { spaces: spaces.map((s) => ({ ...s, y: lower(s.y) })), forks };
}

export const BOARDS: Board[] = [
  {
    id: 'ship',
    name: "Norbert's Spaceship",
    ...build(
      'Sccesclctdspccltsdcecstc',
      [[120, 520], [190, 320], [430, 225], [760, 205], [1090, 225], [1330, 335], [1410, 520], [1330, 705], [1090, 800], [760, 815], [430, 800], [190, 715]], true,
      [{ from: 5, to: 16, types: 'lcpwtc', via: [[560, 400], [760, 510], [950, 620]], names: ['Along the corridor', 'Through the reactor'] }],
    ),
    events: [
      { id: 'float', title: 'The gravity is off', text: 'All the others float 3 spaces back.', effect: { do: 'back', n: 3 } },
      { id: 'airlock', title: 'Wrong button', text: 'That was the airlock. You land somewhere else.', effect: { do: 'throw' } },
      { id: 'captain', title: 'You found the hat of the captain', text: 'Everybody pays you 2 coins.', effect: { do: 'collect', n: 2 } },
      { id: 'meteor', title: 'A meteor of pure gold', text: 'Everybody gets 3 coins.', effect: { do: 'everybody', n: 3 } },
    ],
  },
  {
    id: 'market',
    name: 'The Haunted Supermarket',
    ...build(
      'Scsclecdspctceswcldcstcc',
      [[130, 800], [130, 225], [1410, 225], [1410, 500], [1215, 500], [1215, 800]], false,
      [
        { from: 6, to: 21, types: 'ctwl', via: [[538, 335], [538, 690]], names: ['Past the cheese', 'The frozen aisle'] },
        { from: 9, to: 18, types: 'cepc', via: [[1007, 335], [1007, 690]], names: ['Around the tills', 'The dark aisle'] },
      ],
    ),
    events: [
      { id: 'cashier', title: 'The ghost at the till', text: 'It moves coins from the richest to the poorest.', effect: { do: 'share', n: 5 } },
      { id: 'sample', title: 'Free samples', text: 'You get a free item. Nobody knows how old it is.', effect: { do: 'item' } },
      { id: 'trolley', title: 'A trolley with a mind of its own', text: 'It drives you almost to the trophy.', effect: { do: 'near', n: 3 } },
      { id: 'shelf', title: 'Somebody moved the shelves', text: 'The trophy is in another place now.', effect: { do: 'trophy' } },
    ],
  },
  {
    id: 'volcano',
    name: 'The Volcano Holiday Resort',
    ...build(
      'Sccelcscwcdctspcldcesctcds',
      [[150, 700], [115, 500], [210, 310], [420, 220], [660, 205], [900, 200], [1130, 225], [1330, 310], [1415, 480], [1340, 640], [1370, 790], [1180, 815], [960, 750], [740, 815], [510, 760], [320, 815]], true,
      [
        { from: 5, to: 11, types: 'tcecp', via: [[520, 400], [760, 480], [1040, 440]], names: ['Along the beach', 'Over the volcano'] },
        { from: 14, to: 19, types: 'lcw', via: [[1130, 620], [900, 610]], names: ['Around the pool', 'Across the pier'] },
      ],
    ),
    events: [
      { id: 'erupt', title: 'A small eruption', text: 'You fly through the air, and land somewhere else.', effect: { do: 'throw' } },
      { id: 'tourists', title: 'Tourists think you work here', text: 'They tip you 6 coins.', effect: { do: 'gain', n: 6 } },
      { id: 'wave', title: 'A big wave', text: 'It washes all the others 3 spaces back.', effect: { do: 'back', n: 3 } },
      { id: 'parrot', title: 'A parrot took the trophy', text: 'It drops it in another place.', effect: { do: 'trophy' } },
    ],
  },
];

export const boardOf = (id: BoardId) => BOARDS.find((b) => b.id === id)!;

/** The next space. `way` is the space that the player chose at the fork, if it is this one. */
export const stepFrom = (board: Board, at: number, way?: number) => {
  const { next } = board.spaces[at];
  return way !== undefined && next.includes(way) ? way : next[0];
};

/** The spaces ahead on that way, the closest first. */
export function ahead(board: Board, from: number, count: number, way?: number) {
  const list: number[] = [];
  for (let at = from; list.length < count;) list.push((at = stepFrom(board, at, way)));
  return list;
}

/** The first fork that a piece reaches within `count` steps, which can be the space where it stands. */
export const forkAhead = (board: Board, from: number, count: number) =>
  [from, ...ahead(board, from, count - 1)].find((at) => board.spaces[at].next.length > 1);

/** The number of steps from one space to another, by the shortest way. */
export function distance(board: Board, from: number, to: number) {
  let edge = [from];
  const seen = new Set(edge);
  for (let steps = 0; edge.length; steps++) {
    if (edge.includes(to)) return steps;
    edge = [...new Set(edge.flatMap((at) => board.spaces[at].next))].filter((at) => !seen.has(at));
    edge.forEach((at) => seen.add(at));
  }
  return Infinity;
}
