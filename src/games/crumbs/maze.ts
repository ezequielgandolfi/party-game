import { pick, shuffle } from '../../server/random.ts';
import { COLS, ROWS, type Spot } from './view.ts';

/** Corridors run along the odd columns and rows, and the right half mirrors the left one. */
const HALF = 8;
const LINES = 8;
const MIDDLE = (COLS - 1) / 2;
/** The basket of the cats, with walls all around and a flap at the top. */
const BASKET = { top: 6, bottom: 10 };
/** Where the cats come out. */
export const PORCH: Spot = { x: MIDDLE, y: BASKET.top - 1 };
export const BEDS: Spot[] = [{ x: MIDDLE, y: 8 }, { x: MIDDLE - 2, y: 8 }, { x: MIDDLE + 2, y: 8 }];
export const START: Spot = { x: MIDDLE, y: ROWS - 2 };
/** Where the lost things lie. */
export const FIND: Spot = { x: MIDDLE, y: BASKET.bottom + 1 };
/** How many more walls fall, after those that prevent dead ends. */
const EXTRA = 5;

/** In this order, a cat picks the first one if two are equally good. */
export const DIRS: Spot[] = [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }];
export const back = (dir: number) => (dir + 2) % 4;
export const same = (a: Spot, b: Spot) => a.x === b.x && a.y === b.y;
export const indexOf = ({ x, y }: Spot) => y * COLS + x;
export const spotOf = (index: number): Spot => ({ x: index % COLS, y: Math.floor(index / COLS) });
export const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

export interface Maze {
  /** One row after another: # is a wall. */
  walls: string;
  /** The rows with a tunnel from one side to the other. */
  tunnels: number[];
  batteries: Spot[];
}

export const isOpen = (maze: Maze, { x, y }: Spot) => maze.walls[y * COLS + x] === ' ';

/** The next place in that direction. Tunnels lead to the other side. */
export function step({ x, y }: Spot, dir: number): Spot {
  return { x: (x + DIRS[dir].x + COLS) % COLS, y: y + DIRS[dir].y };
}
export const exits = (maze: Maze, spot: Spot) => [0, 1, 2, 3].filter((dir) => isOpen(maze, step(spot, dir)));

/** How many steps every place is from there, by index. */
export function stepsTo(maze: Maze, goal: Spot) {
  const steps = new Map([[indexOf(goal), 0]]);
  // The map grows while this goes through it.
  for (const [index, n] of steps) {
    for (const dir of exits(maze, spotOf(index))) {
      const next = indexOf(step(spotOf(index), dir));
      if (!steps.has(next)) steps.set(next, n + 1);
    }
  }
  return steps;
}

type Cell = [column: number, line: number];
const inBasket = ([c, l]: Cell) => c >= 6 && (l === 3 || l === 4);
const isCell = ([c, l]: Cell) => c >= 0 && c < HALF && l >= 0 && l < LINES && !inBasket([c, l]);

/** A new maze without dead ends, in which every place can be reached. */
export function newMaze(): Maze {
  const open = Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
  const dig = (x: number, y: number) => {
    open[y][x] = open[y][COLS - 1 - x] = true;
  };
  const cells: Cell[] = Array.from({ length: HALF * LINES }, (_, i): Cell => [i % HALF, Math.floor(i / HALF)]).filter(isCell);
  const between = ([c, l]: Cell, dir: number): [number, number] => [2 * c + 1 + DIRS[dir].x, 2 * l + 1 + DIRS[dir].y];
  const beside = ([c, l]: Cell, dir: number): Cell => [c + DIRS[dir].x, l + DIRS[dir].y];
  const closed = (cell: Cell) => [0, 1, 2, 3].filter((dir) => {
    const [x, y] = between(cell, dir);
    return isCell(beside(cell, dir)) && !open[y][x];
  });
  for (const [c, l] of cells) dig(2 * c + 1, 2 * l + 1);

  // The way around the basket and the middle of the bottom are always open.
  for (let x = 11; x <= MIDDLE; x++) {
    dig(x, PORCH.y);
    dig(x, FIND.y);
  }
  for (let y = PORCH.y; y <= FIND.y; y++) dig(11, y);
  dig(MIDDLE, START.y);
  if (Math.random() < 0.6) dig(MIDDLE, 1);
  const tunnels = pick([[5], [7], [9], [11], [3, 11], [5, 11], [3, 9]]);
  for (const y of tunnels) dig(0, y);

  const group = new Map(cells.map((cell) => [cell.join(), cell.join()]));
  const root = (key: string): string => (group.get(key) === key ? key : root(group.get(key)!));
  const joins = shuffle(cells.flatMap((cell) => [2, 3].filter((dir) => isCell(beside(cell, dir))).map((dir) => ({ cell, dir }))));
  const isDug = ({ cell, dir }: (typeof joins)[number]) => {
    const [x, y] = between(cell, dir);
    return open[y][x];
  };
  for (const join of [...joins.filter(isDug), ...joins.filter((j) => !isDug(j))]) {
    const [a, b] = [root(join.cell.join()), root(beside(join.cell, join.dir).join())];
    if (a === b) continue;
    group.set(a, b);
    dig(...between(join.cell, join.dir));
  }
  const ways = (cell: Cell) => [0, 1, 2, 3].filter((dir) => {
    const [x, y] = between(cell, dir);
    return open[y][x];
  }).length;
  for (const cell of shuffle(cells)) if (ways(cell) < 2) dig(...between(cell, pick(closed(cell))));
  for (const cell of shuffle(cells).filter((one) => ways(one) < 3 && closed(one).length).slice(0, EXTRA)) {
    const walls = closed(cell);
    if (walls.length) dig(...between(cell, pick(walls)));
  }

  const [top, bottom] = [pick([1, 3]), pick([11, 13])];
  return {
    walls: open.map((row) => row.map((free) => (free ? ' ' : '#')).join('')).join(''),
    tunnels,
    batteries: [{ x: 1, y: top }, { x: COLS - 2, y: top }, { x: 1, y: bottom }, { x: COLS - 2, y: bottom }],
  };
}
