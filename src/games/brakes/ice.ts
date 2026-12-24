/** The board is a square of this many cells. */
export const SIZE = 10;
export type Way = 'up' | 'right' | 'down' | 'left';
export const WAYS: Way[] = ['up', 'right', 'down', 'left'];
const STEP: Record<Way, number> = { up: -SIZE, right: 1, down: SIZE, left: -1 };
const BIT: Record<Way, number> = { up: 1, right: 2, down: 4, left: 8 };
const BACK: Record<Way, Way> = { up: 'down', right: 'left', down: 'up', left: 'right' };

export interface Puzzle {
  /** For every cell, the sides with a wall, as bits. */
  walls: number[];
  /** Puddles of jam, where whatever slides stops. */
  jam: number[];
  exit: number;
  /** Where Norbert starts, and the goose, if there is one. */
  start: number[];
}

/** Which piece slides (0 is Norbert, 1 is the goose), and where to. */
export type Move = [piece: number, way: Way];

const atEdge = (cell: number, way: Way) =>
  way === 'up' ? cell < SIZE : way === 'down' ? cell >= SIZE * (SIZE - 1) : way === 'left' ? cell % SIZE === 0 : cell % SIZE === SIZE - 1;

/** Where every piece is after one of them slides. */
export function slide({ walls, jam }: Pick<Puzzle, 'walls' | 'jam'>, pieces: number[], [piece, way]: Move): number[] {
  let at = pieces[piece];
  while (!(walls[at] & BIT[way]) && !atEdge(at, way) && !pieces.includes(at + STEP[way])) {
    at += STEP[way];
    if (jam.includes(at)) break;
  }
  return pieces.map((cell, i) => (i === piece ? at : cell));
}

/** Every position that can be reached, in the order of how many moves it takes. */
function explore(puzzle: Pick<Puzzle, 'walls' | 'jam'>, start: number[], movable: number, visit: (pieces: number[], route: () => Move[]) => boolean | void) {
  interface Spot { pieces: number[]; from?: Spot; move?: Move }
  const key = (pieces: number[]) => pieces[0] * 100 + (pieces[1] ?? 0);
  const seen = new Set([key(start)]);
  const queue: Spot[] = [{ pieces: start }];
  const routeTo = (spot: Spot) => {
    const route: Move[] = [];
    for (let s: Spot | undefined = spot; s?.move; s = s.from) route.unshift(s.move);
    return route;
  };
  for (let i = 0; i < queue.length; i++) {
    const spot = queue[i];
    if (visit(spot.pieces, () => routeTo(spot))) return;
    for (let piece = 0; piece < movable; piece++) {
      for (const way of WAYS) {
        const pieces = slide(puzzle, spot.pieces, [piece, way]);
        if (seen.has(key(pieces))) continue;
        seen.add(key(pieces));
        queue.push({ pieces, from: spot, move: [piece, way] });
      }
    }
  }
}

/** The shortest route for Norbert to stop at the exit. */
export function solve(puzzle: Puzzle, from = puzzle.start): Move[] | undefined {
  let best: Move[] | undefined;
  explore(puzzle, from, from.length, (pieces, route) => {
    if (pieces[0] !== puzzle.exit) return false;
    best = route();
    return true;
  });
  return best;
}

/** Whether a route from a phone is real, and ends at the exit. */
export function reaches(puzzle: Puzzle, route: Move[]) {
  let pieces = puzzle.start;
  for (const move of route) pieces = slide(puzzle, pieces, move);
  return pieces[0] === puzzle.exit;
}

const any = (n: number) => Math.floor(Math.random() * n);

function build(walls: number[], cell: number, way: Way) {
  if (atEdge(cell, way)) return;
  walls[cell] |= BIT[way];
  walls[cell + STEP[way]] |= BIT[BACK[way]];
}

function randomFloor() {
  const walls = Array.from({ length: SIZE * SIZE }, () => 0);
  // Short walls that stick out of the edges, and corners in the middle.
  for (let i = 0; i < 2; i++) {
    build(walls, 1 + any(SIZE - 3), 'right');
    build(walls, SIZE * (SIZE - 1) + 1 + any(SIZE - 3), 'right');
    build(walls, SIZE * (1 + any(SIZE - 3)), 'down');
    build(walls, SIZE * (1 + any(SIZE - 3)) + SIZE - 1, 'down');
  }
  for (let i = 0; i < 9; i++) {
    const cell = SIZE * (1 + any(SIZE - 2)) + 1 + any(SIZE - 2);
    build(walls, cell, Math.random() < 0.5 ? 'up' : 'down');
    build(walls, cell, Math.random() < 0.5 ? 'left' : 'right');
  }
  return walls;
}

const isCorner = (walls: number[], cell: number) => WAYS.filter((way) => walls[cell] & BIT[way] || atEdge(cell, way)).length > 1;

/** With `goose`, it can only be this short if the goose moves too. */
export function newPuzzle(moves: number, goose: boolean): Puzzle & { shortest: Move[] } {
  for (;;) {
    const walls = randomFloor();
    const cells = Array.from({ length: SIZE * SIZE }, (_, i) => i).sort(() => Math.random() - 0.5);
    const jam = cells.splice(0, 1 + any(3));
    const start = cells.splice(0, goose ? 2 : 1);
    const floor = { walls, jam };
    const alone = new Map<number, number>();
    explore(floor, start, 1, ([at], route) => void (alone.has(at) || alone.set(at, route().length)));
    const found: { exit: number; shortest: Move[] }[] = [];
    const seen = new Set<number>();
    explore(floor, start, start.length, ([at], route) => {
      if (seen.has(at)) return false;
      seen.add(at);
      const shortest = route();
      if (shortest.length > moves) return true;
      if (shortest.length === moves && (!goose || moves < (alone.get(at) ?? 99))) found.push({ exit: at, shortest });
      return false;
    });
    if (!found.length) continue;
    // An exit in a corner looks like a place to stop, so it's a fairer puzzle than one in the open.
    const best = found.find((f) => isCorner(walls, f.exit) && !jam.includes(f.exit)) ?? found[0];
    return { ...floor, start, ...best };
  }
}
