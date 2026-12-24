import { pick, shuffle } from '../../server/random.ts';
import type { Kind } from '../spot/rooms.ts';
import { DOOR, FLAGS, FURNITURE, PLURALS, RECIPES, SHELF, TROUBLES, type ItemId, type Scenery } from './view.ts';

/** A note belongs to the code of one lock. All its notes together, and sometimes the TV, give the code. */
export interface Note {
  lock: number;
  text: string;
}
export interface Code {
  code: string;
  notes: string[];
}
export interface Spot {
  id: number;
  kind: Kind;
  name: string;
  color: string;
  item?: ItemId;
  code?: Code;
  items: ItemId[];
  notes: Note[];
  joke?: string;
}
export interface Room extends Scenery {
  spots: Spot[];
  door: Code;
}

const JOKES = [
  'Dust. Very old dust, from a good year.', 'A list of everybody who left. You are not on it.', 'One sock. The other one escaped.', 'A photo of Norbert, smiling. It must be a fake.', 'Half a sandwich. The other half is missing. So is the cat.',
  'Nothing. But it is a very tidy nothing.', 'A letter to you. It says: wrong place.', 'A spider with a tiny newspaper.', 'A button. Pressing it does nothing. You press it again.', 'A map of this room. It shows this room.', 'Your own keys. How did they get here?',
  'A bill for one night in this room.', 'A mirror. Somebody confused looks back.', 'An invitation to a party, last year.', 'Four forks and no reason.', 'A rubber chicken. It looks disappointed.', 'A book: How to Leave a Room. The last page is missing.', 'A very small door. Behind it, a very small wall.',
];
const COLORS = ['#e2553d', '#3f8fe0', '#2fae86', '#ffc63a', '#9b6bf2', '#c98a4b', '#ff8fb8', '#8fa3b5'];
const WORDS = 'cat dog sun tea owl soup frog moon cake duck milk lamp piano goose robot spoon train cheese banana pirate monkey button garden pyjama biscuit gorilla dentist chicken umbrella elephant sandwich norbert crocodile chocolate'.split(' ');
const ORDINALS = ['first', 'second', 'third'];
const digit = () => Math.floor(Math.random() * 9) + 1;
const different = (count: number) => shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, count);

/** Each way to hide a code. They use what is on the TV, so each comes at most once per room. */
const PUZZLES: ((scenery: Scenery) => Code)[] = [
  () => {
    const digits = [digit(), digit(), digit()];
    return { code: digits.join(''), notes: digits.map((d, i) => `the ${ORDINALS[i]} number is ${d}.`) };
  },
  ({ shelf }) => {
    const kinds = shuffle([...new Set(shelf)]).slice(0, 3);
    const [a, b, c] = kinds.map((k) => PLURALS[SHELF[k]]);
    return { code: kinds.map((k) => shelf.filter((s) => s === k).length).join(''), notes: [`count on the TV. First the ${a}, then the ${b}, then the ${c}.`] };
  },
  ({ clock: { hour, minute } }) => ({
    code: `${hour}`.padStart(2, '0') + `${minute}`.padStart(2, '0'), notes: ['the clock on the TV stopped at the right moment. Write the time like 0730.'],
  }),
  ({ flags }) => {
    const values = different(4);
    return { code: flags.map((f) => values[f]).join(''), notes: [`${FLAGS.map((f, i) => `${f.name} is ${values[i]}`).join(', ')}.`, 'follow the colours of the flags on the TV, from left to right.'] };
  },
  () => {
    const [star, moon, sun] = different(3);
    const than = (a: number, b: number) => `${Math.abs(a - b)} ${a > b ? 'more' : 'less'} than`;
    const [x, y, z] = shuffle([['star', star], ['moon', moon], ['sun', sun]] as const);
    return { code: `${x[1]}${y[1]}${z[1]}`, notes: [`the star is ${star}. The moon is ${than(moon, star)} the star.`, `the sun is ${than(sun, moon)} the moon. The code is ${x[0]}, ${y[0]}, ${z[0]}.`] };
  },
  () => {
    const words = shuffle(WORDS).slice(0, 3);
    return { code: words.map((w) => w.length).join(''), notes: [`how many letters does each word have? ${words.join(', ').toUpperCase()}.`] };
  },
  () => {
    const digits = different(3);
    const up = Math.random() < 0.5;
    return { code: [...digits].sort((a, b) => (up ? a - b : b - a)).join(''), notes: [`the numbers are ${digits[0]}, ${digits[1]} and ${digits[2]}, but not in this order.`, up ? 'start with the smallest number, and end with the biggest.' : 'start with the biggest number, and end with the smallest.'] };
  },
];

/** With more people there is more furniture, so that everybody has two or three places to search. */
const SIZES: Record<number, { spots: number; locks: number }> = {
  1: { spots: 6, locks: 3 }, 2: { spots: 8, locks: 4 }, 3: { spots: 9, locks: 5 }, 4: { spots: 12, locks: 6 }, 5: { spots: 10, locks: 5 }, 6: { spots: 12, locks: 6 },
};

function newScenery(): Scenery {
  const kinds = shuffle(SHELF.map((_, i) => i)).slice(0, 4);
  const counts = shuffle([1, 2, 3, 4]);
  return {
    clock: { hour: Math.floor(Math.random() * 12) + 1, minute: Math.floor(Math.random() * 12) * 5 }, flags: shuffle([0, 1, 2, 3]), shelf: shuffle(kinds.flatMap((k, i) => Array(counts[i]).fill(k) as number[])),
  };
}

export const lockName = (room: Pick<Room, 'spots'>, lock: number) => (lock === DOOR ? 'door' : room.spots[lock].name);

/** The first `spots - locks` places are open. Every lock holds something for a later one, and its own pieces are in earlier places. */
export function newRoom(players: number): Room {
  const size = SIZES[players];
  const scenery = newScenery();
  const puzzles = shuffle(PUZZLES);
  const items = shuffle(Object.keys(TROUBLES) as ItemId[]);
  const spots: Spot[] = shuffle(Object.keys(FURNITURE) as Kind[]).slice(0, size.spots).map((kind, id) => ({ id, kind, name: FURNITURE[kind]!, color: pick(COLORS), items: [], notes: [] }));
  const door = puzzles.pop()!(scenery);
  const open = size.spots - size.locks;
  spots.slice(open).forEach((spot, i) => {
    if (i % 2) spot.code = puzzles.pop()!(scenery);
    else spot.item = items.pop();
  });

  type Piece = { item: ItemId } | { note: Note };
  const piecesOf = (lock: number): Piece[] => {
    const { item, code } = lock === DOOR ? { item: undefined, code: door } : spots[lock];
    const recipe = RECIPES.find(([, , makes]) => makes === item);
    if (code) return code.notes.map((text) => ({ note: { lock, text: `For the ${lockName({ spots }, lock)}: ${text}` } }));
    return recipe ? [{ item: recipe[0] }, { item: recipe[1] }] : [{ item: item! }];
  };
  const put = (spot: Spot, piece: Piece) => ('item' in piece ? spot.items.push(piece.item) : spot.notes.push(piece.note));
  const waiting = [...spots.slice(open).map((s) => s.id), DOOR].map((lock) => ({ lock, pieces: shuffle(piecesOf(lock)) }));
  // From the last lock to the first, each gets one piece of something later, so that nobody opens it for nothing.
  for (let lock = size.spots - 1; lock >= open; lock--) {
    const later = waiting.filter((w) => w.pieces.length && (w.lock === DOOR || w.lock > lock));
    if (!later.length) return newRoom(players);
    put(spots[lock], pick(later).pieces.pop()!);
  }
  for (const { pieces } of waiting) {
    for (const piece of pieces) {
      const free = shuffle(spots.slice(0, open));
      put(free.reduce((a, b) => (b.items.length + b.notes.length < a.items.length + a.notes.length ? b : a)), piece);
    }
  }
  const jokes = shuffle(JOKES);
  for (const spot of spots) if (!spot.items.length && !spot.notes.length) spot.joke = jokes.pop();
  return { ...scenery, spots, door };
}

export type Step = { search: number } | { combine: [ItemId, ItemId] } | { use: ItemId; spot: number } | { code: number };

/** Something that is possible now, with only what was found. The door is always the last step. */
export function nextStep({ spots, door }: Room, opened: Set<number>, bag: ItemId[]): Step | undefined {
  const read = (lock: number, code: Code) => spots.reduce((n, s) => n + (opened.has(s.id) ? s.notes.filter((note) => note.lock === lock).length : 0), 0) === code.notes.length;
  const closed = spots.filter((s) => !opened.has(s.id));
  const free = closed.find((s) => !s.item && !s.code);
  if (free) return { search: free.id };
  const usable = closed.find((s) => s.item && bag.includes(s.item));
  if (usable) return { use: usable.item!, spot: usable.id };
  const recipe = RECIPES.find(([a, b]) => bag.includes(a) && bag.includes(b));
  if (recipe) return { combine: [recipe[0], recipe[1]] };
  const known = closed.find((s) => s.code && read(s.id, s.code));
  if (known) return { code: known.id };
  return read(DOOR, door) ? { code: DOOR } : undefined;
}
