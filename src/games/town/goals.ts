import { groups, neighbours, SIDE, TILES, type Tile, type Town } from './plan.ts';

export interface Goal {
  id: string;
  /** Who wants it. */
  who: string;
  text: string;
  /** From 1, easy, to 3. */
  level: 1 | 2 | 3;
  met(town: Town): boolean;
}

/** For the first ones who do it, and for everybody later. */
export const GOAL_POINTS = { 1: [6, 3], 2: [10, 5], 3: [14, 7] };

const line = Array.from({ length: SIDE }, (_, i) => i);
const ROWS = line.map((y) => line.map((x) => y * SIDE + x));
const COLUMNS = line.map((x) => line.map((y) => y * SIDE + x));
const LINES = [...ROWS, ...COLUMNS];
const LAST = SIDE - 1;
const CORNERS = [0, LAST, SIDE * LAST, SIDE * SIDE - 1];
const MIDDLE = [14, 15, 20, 21];
const cells = Array.from({ length: SIDE * SIDE }, (_, i) => i);
const square = (size: number) => cells.filter((c) => c % SIDE <= SIDE - size && c < SIDE * (SIDE - size + 1))
  .map((c) => Array.from({ length: size * size }, (_, i) => c + (i % size) + SIDE * Math.floor(i / size)));

const has = (town: Town, at: number[], tile: Tile) => at.filter((c) => town[c] === tile).length;
const total = (town: Town, tile: Tile) => has(town, cells, tile);
const built = (town: Town, at: number[]) => at.every((c) => town[c] !== '.');
const kinds = (town: Town, at: number[]) => new Set(at.map((c) => town[c]).filter((t) => t !== '.')).size;
const near = (town: Town, cell: number, tile: Tile) => has(town, neighbours(cell), tile);
const some = (town: Town, tile: Tile, test: (cell: number) => boolean) => cells.some((c) => town[c] === tile && test(c));
const biggest = (town: Town, tile: Tile) => Math.max(0, ...groups(town, tile).map((g) => g.length));
const joins = (town: Town, tile: Tile, a: number[], b: number[]) => groups(town, tile).some((g) => g.some((c) => a.includes(c)) && g.some((c) => b.includes(c)));

export const GOALS: Goal[] = [
  { id: 'corners', who: 'The lamp post committee', text: 'Build something in all 4 corners', level: 1, met: (t) => built(t, CORNERS) },
  { id: 'middle', who: 'The mayor\'s mother', text: 'Fill the 4 tiles in the middle', level: 1, met: (t) => built(t, MIDDLE) },
  { id: 'shops3', who: 'A man with many hats to sell', text: 'Build 3 shops', level: 1, met: (t) => total(t, 's') >= 3 },
  { id: 'parks3', who: 'The dogs', text: 'Build 3 parks', level: 1, met: (t) => total(t, 'p') >= 3 },
  { id: 'smoke', who: 'The Smoke Society', text: 'Put 2 factories side by side', level: 1, met: (t) => biggest(t, 'f') >= 2 },
  { id: 'row', who: 'A man with a ruler', text: 'Fill a whole row', level: 1, met: (t) => ROWS.some((r) => built(t, r)) },
  { id: 'column', who: 'His brother, with another ruler', text: 'Fill a whole column', level: 1, met: (t) => COLUMNS.some((c) => built(t, c)) },
  { id: 'pondhouse', who: 'A retired sailor', text: 'A house next to a pond and a park', level: 1, met: (t) => some(t, 'h', (c) => near(t, c, 'w') > 0 && near(t, c, 'p') > 0) },
  { id: 'lunch', who: 'The factory workers', text: 'A shop next to a factory and a house', level: 1, met: (t) => some(t, 's', (c) => near(t, c, 'f') > 0 && near(t, c, 'h') > 0) },
  { id: 'edgeshops', who: 'The tourists, who are lost', text: 'Shops at 2 different edges of the town', level: 1, met: (t) => [ROWS[0], ROWS[LAST], COLUMNS[0], COLUMNS[LAST]].filter((e) => has(t, e, 's')).length >= 2 },
  { id: 'cornerhome', who: 'Two hermits', text: 'Houses in 2 corners', level: 1, met: (t) => has(t, CORNERS, 'h') >= 2 },
  { id: 'lake', who: 'The ducks', text: 'A pond of 3 tiles', level: 2, met: (t) => biggest(t, 'w') >= 3 },
  { id: 'across', who: 'The bus driver', text: 'A road from the left edge to the right edge', level: 3, met: (t) => joins(t, 'r', COLUMNS[0], COLUMNS[LAST]) },
  { id: 'down', who: 'The other bus driver', text: 'A road from the top to the bottom', level: 3, met: (t) => joins(t, 'r', ROWS[0], ROWS[LAST]) },
  { id: 'road7', who: 'The Institute of Asphalt', text: 'A road of 7 tiles', level: 2, met: (t) => biggest(t, 'r') >= 7 },
  { id: 'roundabout', who: 'Somebody who loves roundabouts', text: 'A square of 4 road tiles', level: 2, met: (t) => square(2).some((s) => has(t, s, 'r') === 4) },
  { id: 'houserows', who: 'The postman', text: 'A house in 5 different rows', level: 2, met: (t) => ROWS.filter((r) => has(t, r, 'h')).length >= 5 },
  { id: 'housecolumns', who: 'The milkman', text: 'A house in 5 different columns', level: 2, met: (t) => COLUMNS.filter((c) => has(t, c, 'h')).length >= 5 },
  { id: 'block', who: 'People who like noise', text: 'A square of 4 houses', level: 2, met: (t) => square(2).some((s) => has(t, s, 'h') === 4) },
  { id: 'busyshop', who: 'The baker', text: 'A shop with 3 houses around it', level: 2, met: (t) => some(t, 's', (c) => near(t, c, 'h') >= 3) },
  { id: 'park3', who: 'A very large dog', text: 'A park of 3 tiles', level: 2, met: (t) => biggest(t, 'p') >= 3 },
  { id: 'boxed', who: 'Somebody with no friends', text: 'A house with something on all 4 sides', level: 2, met: (t) => some(t, 'h', (c) => neighbours(c).length === 4 && built(t, neighbours(c))) },
  { id: 'poison', who: 'The green fish', text: 'A factory with ponds on 2 sides', level: 3, met: (t) => some(t, 'f', (c) => near(t, c, 'w') >= 2) },
  { id: 'centralpond', who: 'The swan', text: 'A pond in the middle, with all sides built', level: 2, met: (t) => MIDDLE.some((c) => t[c] === 'w' && built(t, neighbours(c))) },
  { id: 'line4', who: 'The curtain spies', text: '4 houses in the same row or column', level: 2, met: (t) => LINES.some((l) => has(t, l, 'h') >= 4) },
  { id: 'homes8', who: 'The storks', text: 'Build 8 houses', level: 2, met: (t) => total(t, 'h') >= 8 },
  { id: 'roadside', who: 'People who are always late', text: '6 houses next to a road', level: 2, met: (t) => cells.filter((c) => t[c] === 'h' && near(t, c, 'r')).length >= 6 },
  { id: 'ponds3', who: 'Three frogs who do not speak', text: '3 ponds that do not touch', level: 2, met: (t) => groups(t, 'w').length >= 3 },
  { id: 'fakecorners', who: 'The neighbours over there', text: 'Factories in 2 corners', level: 2, met: (t) => has(t, CORNERS, 'f') >= 2 },
  { id: 'greencorners', who: 'The squirrels', text: 'Parks in 2 corners', level: 2, met: (t) => has(t, CORNERS, 'p') >= 2 },
  { id: 'variety', who: 'A tour guide in a hurry', text: '5 different things in the same row or column', level: 2, met: (t) => LINES.some((l) => kinds(t, l) >= 5) },
  { id: 'everything', who: 'The school teacher', text: 'All 6 things in the same row or column', level: 3, met: (t) => LINES.some((l) => kinds(t, l) >= 6) },
  { id: 'square3', who: 'The man who paints the maps', text: 'Fill a square of 3 by 3', level: 2, met: (t) => square(3).some((s) => built(t, s)) },
  { id: 'square4', who: 'His boss, who paints bigger maps', text: 'Fill a square of 4 by 4', level: 3, met: (t) => square(4).some((s) => built(t, s)) },
  { id: 'diagonal', who: 'A pigeon', text: 'Fill a diagonal line from corner to corner', level: 2, met: (t) => [cells.filter((c) => c % (SIDE + 1) === 0), line.map((i) => (i + 1) * LAST)].some((d) => built(t, d)) },
  { id: 'rows2', who: 'A man with two rulers', text: 'Fill 2 whole rows', level: 3, met: (t) => ROWS.filter((r) => built(t, r)).length >= 2 },
  { id: 'two', who: 'Noah', text: 'Build 2 of everything', level: 3, met: (t) => TILES.every((tile) => total(t, tile) >= 2) },
  { id: 'parkview', who: 'A poet without money', text: 'A park with 4 different things around it', level: 3, met: (t) => some(t, 'p', (c) => new Set(neighbours(c).map((n) => t[n]).filter((x) => x !== '.' && x !== 'p')).size === 4) },
  { id: 'village', who: 'The gossip club', text: '6 houses that all touch', level: 3, met: (t) => biggest(t, 'h') >= 6 },
  { id: 'highstreet', who: 'The Union of Shop Windows', text: '3 shops in the same row or column', level: 3, met: (t) => LINES.some((l) => has(t, l, 's') >= 3) },
];
