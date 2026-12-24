export const WIDTH = 720;
export const HEIGHT = 560;

export const KINDS = [
  { id: 'giggles', name: 'Giggles', news: 'Nobody can stop laughing' },
  { id: 'moustaches', name: 'Moustaches', news: 'Everybody grows one, even the cats' },
  { id: 'yodelling', name: 'Yodelling', news: 'They answer the phone in song' },
  { id: 'dancing', name: 'Dancing', news: 'Their feet do not listen' },
] as const;
export type KindId = (typeof KINDS)[number]['id'];

/** The towns of each kind, in the order of `KINDS`. */
export const TOWNS = [
  ['Snortham', 'Chucklesea', 'Guffaw', 'Teehee'], ['Whisker', 'Handlebar', 'Bristle', 'Tash Bay'], ['Yodelberg', 'Echo Falls', 'High Note', 'Shoutwell'], ['Wobbleton', 'Jitterbury', 'Shuffle', 'Two Feet'],
];

/** Four places for each corner of the map, and then the institute in the middle. */
export const PLACES = [
  [80, 72], [215, 62], [92, 200], [226, 188], [505, 62], [640, 74], [494, 188], [628, 200], [92, 346], [226, 356], [80, 472], [215, 480], [494, 356], [628, 346], [505, 480], [640, 470], [360, 268],
].map(([x, y]) => ({ x, y }));
export const LAB = 16;
/** Where somebody stands next to a town, so that its name and its people stay visible. */
export const seatAt = (place: number, seat: number) => ({ x: PLACES[place].x + [-44, 44, -22, 22][seat], y: PLACES[place].y + (seat < 2 ? 0 : place === LAB ? 90 : 66) });
export const ROADS = [
  [0, 1], [0, 2], [1, 3], [2, 3], [4, 5], [4, 6], [5, 7], [6, 7], [8, 9], [8, 10], [9, 11], [10, 11], [12, 13], [12, 14], [13, 15], [14, 15],
  [1, 4], [2, 8], [7, 13], [11, 14], [3, LAB], [6, LAB], [9, LAB], [12, LAB],
];

export const ROLES = {
  nurse: { name: 'Strict Nurse', text: 'Calms all groups of one kind in a town with one action, and takes a sample from each.' },
  pilot: { name: 'Bored Pilot', text: 'Once per turn, flies to any town with one action.' },
  postie: { name: 'Fast Postie', text: 'Sends samples to the institute from any town.' },
  librarian: { name: 'Loud Librarian', text: 'No new nonsense breaks out where you are, or one road away.' },
};
export type RoleId = keyof typeof ROLES;

export const ACTIONS = 4;
/** How many groups of one kind a town holds before it spreads. */
export const FULL = 3;
export const CARRY = 4;
export const SAMPLES = 5;
export const PANIC = 6;
/** Between two steps of the news on the TV. */
export const NEWS_MS = 900;
export const CALM_POINTS = 5;
export const SAMPLE_POINTS = 10;
export const CURE_POINTS = 40;
export const WIN_POINTS = 100;
export const DAY_POINTS = 5;

export interface PersonView {
  id: string;
  role: RoleId;
  at: number;
  /** How many samples of each kind they carry. */
  samples: number[];
  score: number;
}

/** What just happened, for the TV. Each step appears after the previous one. */
export interface News {
  n: number;
  type: 'fresh' | 'bad' | 'spread' | 'calm' | 'cure';
  town: number;
  kind: number;
}

export interface EpidemicView {
  stage: 'turn' | 'news' | 'won' | 'lost' | 'late';
  /** For each place, the kind of its town. The institute has none. */
  kinds: number[];
  names: string[];
  /** `towns[place][kind]` groups of people with nonsense. */
  towns: number[][];
  /** Samples in the institute, for each kind. */
  lab: number[];
  cured: boolean[];
  people: PersonView[];
  active?: string;
  actions: number;
  panic: number;
  daysLeft: number;
  /** Towns with new nonsense each day, and the days until the next bad one. */
  rate: number;
  badIn: number;
  news: News[];
  pings: { id: string; town: number }[];
}

export interface EpidemicPhone extends EpidemicView {
  me: string;
  /** What each town costs this player to reach now. */
  costs: Record<number, number>;
}
