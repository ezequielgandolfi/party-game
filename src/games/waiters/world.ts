/** The rules of a restaurant. The server plays with them, and the phone uses the same ones to preview a plan. */
export const COLS = 9;
export const ROWS = 6;
export const STEPS = 4;
export const PORTIONS = 3;
export const MOP = 'mop';
/** How long a robot needs for one space. */
export const TICK_MS = 230;

/** Up, right, down, left. */
export type Dir = 0 | 1 | 2 | 3;
export type Cell = [x: number, y: number];
export type CardKind = 'f1' | 'f2' | 'f3' | 'b1' | 'left' | 'right' | 'around' | 'turbo' | 'dance' | 'horn';

const WAYS: Cell[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const DRIVES: Partial<Record<CardKind, number>> = { f1: 1, f2: 2, f3: 3, turbo: 4, b1: -1 };
const TURNS: Partial<Record<CardKind, number>> = { left: -1, right: 1, around: 2 };
const BELTS = '^>v<';

/**
 * K kitchen, m mat (fills the bowl of whoever crosses it), s start, 1-6 tables, P plant, ^>v< belts, ~ wet floor, r and l doors that turn you right
 * or left, O cellar hatch.
 */
export interface Place {
  id: string;
  name: string;
  rows: string[];
  /** Where robots look when they leave the kitchen. */
  face: Dir;
  /** Where the cleaning robot starts and looks, so that it passes in most of the room. */
  mop: [x: number, y: number, dir: Dir];
}

export const PLACES: Place[] = [
  { id: 'spoon', name: 'The Soggy Spoon', face: 1, mop: [3, 0, 2], rows: [
    'Kms...1..',
    'Kms.~..2.',
    '.ss>>>v..',
    '..P...v3.',
    '...4..v..',
    '5.~..O.6.',
  ] },
  { id: 'carousel', name: 'Cafe Carousel', face: 2, mop: [0, 2, 2], rows: [
    '1..sKKs.2',
    '...smms..',
    '.r..~s.l.',
    '..P...P..',
    '3.>>>>..4',
    '..5.O.6..',
  ] },
  { id: 'belt', name: 'Planet Noodle', face: 1, mop: [2, 0, 2], rows: [
    '1..>>v.2.',
    '...^.v...',
    'Kms^.v.~.',
    'Kms^.<.3.',
    '.ss..P.r.',
    '4..O.5..6',
  ] },
  { id: 'whale', name: 'The Wet Whale', face: 1, mop: [4, 0, 3], rows: [
    '..1..2...',
    '.~..~..3.',
    '....6.~..',
    'Kms..O...',
    'Kms~...4.',
    '.ss..5..P',
  ] },
  { id: 'station', name: 'Platform Soup', face: 3, mop: [3, 2, 2], rows: [
    '..1..2..6',
    '.>>>>v...',
    '..3..vsmK',
    'P..r..smK',
    'O..~..ss.',
    '..4..5...',
  ] },
  { id: 'garden', name: 'The Roof Garden', face: 0, mop: [8, 0, 2], rows: [
    '.1..P..2.',
    '.~..O..~.',
    '>>>v.v<<<',
    '3..s..s.4',
    '.r.smms.l',
    '5..sKKs.6',
  ] },
];

export interface Bot {
  id: string;
  x: number;
  y: number;
  dir: Dir;
  /** Portions left in the bowl. */
  soup: number;
  /** The table that waits for this robot. */
  table?: number;
  /** In the cellar until the next round. */
  down?: boolean;
}

/** What happens to a robot in one beat. */
export interface Move {
  id: string;
  /** Its place at every tick of the beat, the first one included. */
  path?: Cell[];
  /** Quarter turns to the right. */
  turn?: number;
  /** The card that it plays. */
  card?: CardKind;
  /** Lost a portion. */
  spill?: boolean;
  /** Hit something that does not move. */
  bump?: boolean;
  slip?: boolean;
  /** Who pushed it. */
  by?: string;
  fell?: boolean;
  filled?: boolean;
  served?: { table: number; points: number };
}

/** Things that happen at the same time. */
export interface Beat {
  kind: 'move' | 'floor' | 'serve';
  moves: Move[];
  /** Everybody, after it. */
  bots: Bot[];
}

export const at = (place: Place, x: number, y: number) => place.rows[y]?.[x] ?? '#';
const isSolid = (tile: string) => /[#KP1-6]/.test(tile);
const wayOf = (dir: number) => ((dir % 4) + 4) % 4 as Dir;

export function cellsOf(place: Place, tiles: string): Cell[] {
  return place.rows.flatMap((row, y) => [...row].flatMap((tile, x): Cell[] => (tiles.includes(tile) ? [[x, y]] : [])));
}
export const startsOf = (place: Place) => [...cellsOf(place, 'm'), ...cellsOf(place, 's')];

/** Spaces to the goals from every cell that a robot can stand on, as `far[y][x]`. */
export function distances(place: Place, goals: Cell[]) {
  const far = place.rows.map((row) => [...row].map(() => Infinity));
  const queue = goals.filter(([x, y]) => !isSolid(at(place, x, y)) && at(place, x, y) !== 'O');
  for (const [x, y] of queue) far[y][x] = 0;
  for (const [x, y] of queue) {
    for (const [dx, dy] of WAYS) {
      const tile = at(place, x + dx, y + dy);
      if (isSolid(tile) || tile === 'O' || far[y + dy][x + dx] < Infinity) continue;
      far[y + dy][x + dx] = far[y][x] + 1;
      queue.push([x + dx, y + dy]);
    }
  }
  return far;
}
export const besideTable = (place: Place, table: number) =>
  cellsOf(place, String(table)).flatMap(([x, y]) => WAYS.map(([dx, dy]): Cell => [x + dx, y + dy]));

function fallIn(place: Place, bot: Bot, move: Move) {
  if (at(place, bot.x, bot.y) !== 'O') return;
  Object.assign(bot, { down: true, soup: 0 });
  move.fell = true;
}

/** One card, or the turn of the cleaning robot. Changes the robots. */
class Turn {
  moves = new Map<Bot, Move>();
  /** Everything that it depends on, so that others who are far away can move at the same time. */
  touched = new Set<string>();
  private ticks = 0;

  constructor(private place: Place, private bots: Bot[], private actor: Bot) {
    this.touch(actor.x, actor.y);
  }

  private touch(x: number, y: number) {
    this.touched.add(`${x},${y}`);
  }

  move(bot: Bot) {
    if (!this.moves.has(bot)) this.moves.set(bot, { id: bot.id });
    return this.moves.get(bot)!;
  }

  private botAt(x: number, y: number) {
    return this.bots.find((b) => !b.down && b.x === x && b.y === y);
  }

  private spill(bot: Bot) {
    const move = this.move(bot);
    if (!bot.soup || move.spill) return;
    bot.soup--;
    move.spill = true;
  }

  /** Moves a robot one space, and everybody in front of it. False if something solid is in the way. */
  private shove(bot: Bot, dir: Dir, pushed = false) {
    const [dx, dy] = WAYS[dir];
    const line = [bot];
    let next: Bot | undefined = bot;
    while (next) {
      const { x, y }: Bot = next;
      this.touch(x + dx, y + dy);
      if (isSolid(at(this.place, x + dx, y + dy))) return false;
      next = this.botAt(x + dx, y + dy);
      if (next) line.push(next);
    }
    for (const b of line) {
      const move = this.move(b);
      move.path ??= Array.from({ length: this.ticks + 1 }, (): Cell => [b.x, b.y]);
      b.x += dx;
      b.y += dy;
      if (b === bot && !pushed) continue;
      move.by = this.actor.id;
      this.spill(b);
    }
    this.ticks++;
    for (const [b, move] of this.moves) {
      if (!move.path) continue;
      move.path.push([b.x, b.y]);
      if (!b.down) fallIn(this.place, b, move);
    }
    return true;
  }

  private bump(bot: Bot) {
    this.move(bot).bump = true;
    this.spill(bot);
  }

  /** Whoever stops on a wet floor goes on, the ones in front first. */
  private slide(dir: Dir) {
    const [dx, dy] = WAYS[dir];
    for (let i = 0; i < COLS * 2; i++) {
      const wet = [...this.moves].map(([b]) => b)
        .filter((b) => this.move(b).path && !this.move(b).bump && !b.down && at(this.place, b.x, b.y) === '~')
        .sort((a, b) => (b.x - a.x) * dx + (b.y - a.y) * dy)[0];
      if (!wet) return;
      this.move(wet).slip = true;
      if (!this.shove(wet, dir)) this.bump(wet);
    }
  }

  private drive(spaces: number) {
    const { actor } = this;
    const dir = wayOf(spaces < 0 ? actor.dir + 2 : actor.dir);
    for (let i = 0; i < Math.abs(spaces) && !actor.down; i++) {
      if (!this.shove(actor, dir)) {
        this.bump(actor);
        break;
      }
    }
    this.slide(dir);
  }

  private neighbours() {
    const { x, y } = this.actor;
    return WAYS.flatMap(([dx, dy], dir) => {
      this.touch(x + dx, y + dy);
      const bot = this.botAt(x + dx, y + dy);
      return bot ? [{ bot, dir: dir as Dir }] : [];
    });
  }

  play(card: CardKind) {
    const mine = this.move(this.actor);
    mine.card = card;
    const turn = TURNS[card];
    if (DRIVES[card]) this.drive(DRIVES[card]!);
    else if (turn) this.turn(this.actor, turn);
    else if (card === 'dance') {
      mine.turn = 4;
      for (const { bot } of this.neighbours()) {
        this.turn(bot, 2);
        this.move(bot).by = this.actor.id;
      }
    } else {
      for (const { bot, dir } of this.neighbours()) {
        if (this.shove(bot, dir, true)) this.slide(dir);
      }
    }
    return this;
  }

  private turn(bot: Bot, by: number) {
    bot.dir = wayOf(bot.dir + by);
    this.move(bot).turn = by;
  }

  /** The cleaning robot goes straight on, and turns right when it can't. */
  wander() {
    const { actor } = this;
    const [dx, dy] = WAYS[actor.dir];
    this.touch(actor.x + dx, actor.y + dy);
    if (at(this.place, actor.x + dx, actor.y + dy) !== 'O' && this.shove(actor, actor.dir)) this.slide(actor.dir);
    else this.turn(actor, 1);
    return this;
  }
}

/** Belts move everybody at once, but nobody pushes. */
function ride(place: Place, bots: Bot[]) {
  const up = bots.filter((b) => !b.down);
  const goals = new Map(up.flatMap((b): [Bot, Cell][] => {
    const way = WAYS[BELTS.indexOf(at(place, b.x, b.y))];
    return way && !isSolid(at(place, b.x + way[0], b.y + way[1])) ? [[b, [b.x + way[0], b.y + way[1]]]] : [];
  }));
  const same = (a: Cell, x: number, y: number) => a[0] === x && a[1] === y;
  for (let changed = true; changed;) {
    const stuck = [...goals].filter(([b, goal]) => up.some((o) => {
      const other = goals.get(o);
      return o !== b && (other ? same(other, ...goal) || (same(goal, o.x, o.y) && same(other, b.x, b.y)) : same(goal, o.x, o.y));
    }));
    for (const [b] of stuck) goals.delete(b);
    changed = stuck.length > 0;
  }
  const moves = new Map<Bot, Move>();
  for (const [b, [x, y]] of goals) {
    const move: Move = { id: b.id, path: [[b.x, b.y], [x, y]] };
    moves.set(b, move);
    Object.assign(b, { x, y });
    fallIn(place, b, move);
  }
  for (const b of up) {
    const turn = { r: 1, l: -1 }[at(place, b.x, b.y)];
    if (!turn) continue;
    b.dir = wayOf(b.dir + turn);
    moves.set(b, { ...moves.get(b), id: b.id, turn });
  }
  return [...moves.values()];
}

/**
 * Plays one card of everybody, in the order of `bots`, then the floor, the kitchen and the tables. Changes the robots and
 * returns what happened. `nextTable` gives the next order after a delivery.
 */
export function playStep(
  place: Place, bots: Bot[], cards: Map<string, CardKind>, nextTable: (bot: Bot, bots: Bot[]) => number | undefined,
): Beat[] {
  const beats: Beat[] = [];
  const now = () => bots.map((b) => ({ ...b }));
  let taken = new Set<string>();
  for (const bot of bots) {
    const card = cards.get(bot.id);
    if (bot.down || (!card && bot.id !== MOP)) continue;
    const turn = new Turn(place, bots, bot);
    if (card) turn.play(card);
    else turn.wander();
    const last = beats[beats.length - 1];
    const apart = last && ![...turn.touched].some((cell) => taken.has(cell));
    if (apart) {
      last.moves.push(...turn.moves.values());
      last.bots = now();
    } else {
      beats.push({ kind: 'move', moves: [...turn.moves.values()], bots: now() });
      taken = new Set();
    }
    for (const cell of turn.touched) taken.add(cell);
  }
  const crossed = new Set(beats.flatMap((b) => b.moves)
    .filter((m) => m.path?.some(([x, y]) => at(place, x, y) === 'm')).map((m) => m.id));
  const rides = ride(place, bots);
  if (rides.length) beats.push({ kind: 'floor', moves: rides, bots: now() });
  const served: Move[] = [];
  for (const b of bots) {
    if (b.down || b.id === MOP) continue;
    if ((crossed.has(b.id) || at(place, b.x, b.y) === 'm') && b.soup < PORTIONS) {
      b.soup = PORTIONS;
      served.push({ id: b.id, filled: true });
    } else if (b.soup && b.table && WAYS.some(([dx, dy]) => at(place, b.x + dx, b.y + dy) === String(b.table))) {
      served.push({ id: b.id, served: { table: b.table, points: b.soup } });
      b.soup = 0;
      b.table = nextTable(b, bots);
    }
  }
  if (served.length) beats.push({ kind: 'serve', moves: served, bots: now() });
  return beats;
}

export interface Preview {
  /** Where the robot goes in each step, its place before that step included. */
  legs: Cell[][];
  end: Bot;
  points: number;
  spills: number;
  bumps: boolean;
  fell: boolean;
  slips: boolean;
  filled: boolean;
  /** Meets the cleaning robot. */
  mop: boolean;
}

/** Where a plan leads if no other player gets in the way. */
export function preview(place: Place, me: Bot, mop: Bot | undefined, cards: CardKind[]): Preview {
  const bot = { ...me };
  const bots = mop ? [bot, { ...mop }] : [bot];
  const out: Preview = { legs: [], end: bot, points: 0, spills: 0, bumps: false, fell: false, slips: false, filled: false, mop: false };
  for (const card of cards) {
    const leg: Cell[] = [[bot.x, bot.y]];
    for (const { moves } of playStep(place, bots, new Map([[bot.id, card]]), () => undefined)) {
      for (const m of moves) {
        if (m.by) out.mop = true;
        if (m.id !== bot.id) continue;
        leg.push(...(m.path ?? []));
        if (m.spill) out.spills++;
        if (m.bump) out.bumps = true;
        if (m.fell) out.fell = true;
        if (m.slip) out.slips = true;
        if (m.filled) out.filled = true;
        if (m.served) out.points += m.served.points;
      }
    }
    out.legs.push(leg);
  }
  return out;
}
