/** The size of a room, in places. */
export const COLS = 33;
export const ROWS = 17;
export const LIVES = 3;
export const MOST_LIVES = 5;

export interface Spot {
  x: number;
  y: number;
}

export const CATS = [
  { name: 'Ginger', habit: 'follows you' },
  { name: 'Duchess', habit: 'waits ahead of you' },
  { name: 'Professor', habit: 'has a plan' },
  { name: 'Potato', habit: 'forgets why he came' },
];

export const POINTS = { crumb: 10, battery: 50, cats: [200, 400, 800, 1600], clean: 500 };
/** Every so many points give a new vacuum cleaner. */
export const NEW_LIFE = 10_000;

export const FINDS = [
  { id: 'sock', name: 'A lonely sock', points: 100 },
  { id: 'spoon', name: 'The good spoon', points: 300 },
  { id: 'duck', name: 'A bath duck', points: 500 },
  { id: 'key', name: 'The spare key', points: 700 },
  { id: 'glasses', name: "Grandpa's glasses", points: 1000 },
  { id: 'teeth', name: "Grandpa's teeth", points: 2000 },
  { id: 'ring', name: 'A wedding ring', points: 3000 },
] as const;
export type FindId = (typeof FINDS)[number]['id'];

export const ROOMS = [
  { name: 'The kitchen', floor: '#24344f', wall: '#5fa8d8', edge: '#a8dcff' },
  { name: 'The living room', floor: '#3a2338', wall: '#c25a7c', edge: '#ffa9c4' },
  { name: 'The bathroom', floor: '#173f45', wall: '#36a89a', edge: '#9df0dc' },
  { name: 'The library', floor: '#38261b', wall: '#b9793a', edge: '#ffcb8a' },
  { name: 'The bedroom', floor: '#2b2550', wall: '#7f6fd0', edge: '#c9bdff' },
  { name: 'The greenhouse', floor: '#1e3a26', wall: '#5a9e44', edge: '#bdeb9a' },
  { name: 'The attic', floor: '#352f2a', wall: '#8f8272', edge: '#ddd0bd' },
  { name: 'The cellar', floor: '#232730', wall: '#66738a', edge: '#b9c6de' },
];

/** What a cat is doing: hunting, running away, running away but not for long, or a ball of fluff on its way home. */
export const MOODS = ['hunts', 'scared', 'brave', 'fluff'] as const;

/** Many times per second. Places are in hundredths. */
export interface Frame {
  /** The x, y and direction of the vacuum cleaner, and then the x, y, direction and mood of each cat. */
  at: number[];
  score: number;
  turbo: boolean;
  /** The place that was just cleaned, as an index. */
  ate?: number;
  /** Points that appear in the room. */
  won?: { at: Spot; points: number };
}

interface Round {
  stage: 'ready' | 'play' | 'caught' | 'clean';
  number: number;
  room: string;
  lives: number;
}

export interface CrumbsTv extends Round {
  walls: string;
  tunnels: number[];
  /** Indexes of the places that still have a crumb or a battery. */
  crumbs: number[];
  batteries: number[];
  find?: FindId;
  /** Everything that was found so far, the last one at the end. */
  found: FindId[];
  frame: Frame;
}

export type CrumbsPhone = Round;
