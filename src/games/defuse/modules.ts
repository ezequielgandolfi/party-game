import { pick, shuffle } from '../../server/random.ts';
import type { CodeTable, Colour, Direction, Kind, ManualView, PanelView } from './view.ts';

export type Outcome = 'ok' | 'solved' | 'strike' | undefined;

/** One puzzle on the bomb. The manual and the solution come from the same data, so they always agree. */
export abstract class Module {
  abstract readonly kind: Kind;
  solved = false;

  abstract panel(): PanelView;
  /** The manual in one part, or in two if the module can be split. */
  abstract manual(parts: number): ManualView[];
  /** The next right thing to do. */
  abstract next(): unknown;
  /** Something wrong to do now. */
  abstract mistake(): unknown;
  /** The solution in words. */
  abstract hint(): string;
  protected abstract try(value: unknown): Outcome;

  act(value: unknown): Outcome {
    if (this.solved) return undefined;
    const outcome = this.try(value);
    this.solved = outcome === 'solved';
    return outcome;
  }
}

const isIndex = (value: unknown, size: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < size;
const range = (size: number) => Array.from({ length: size }, (_, i) => i);
const halves = <T>(items: T[]) => [items.slice(0, Math.ceil(items.length / 2)), items.slice(Math.ceil(items.length / 2))];
const split = <T>(items: T[], parts: number) => (parts > 1 ? halves(items) : [items]);

/** Repeats a random attempt until it gives something. */
function until<T>(attempt: () => T | undefined): T {
  for (;;) {
    const result = attempt();
    if (result !== undefined) return result;
  }
}

const COLOURS: Colour[] = ['red', 'blue', 'yellow', 'green', 'white', 'black'];

interface WireRule {
  when: string;
  then: string;
  test(wires: Colour[]): boolean;
  /** Index of the wire to cut. */
  cut(wires: Colour[]): number;
}

const PLACES = [
  { name: 'first', cut: () => 0 },
  { name: 'second', cut: () => 1 },
  { name: 'third', cut: () => 2 },
  { name: 'last', cut: (wires: Colour[]) => wires.length - 1 },
];

function wireRule(colour: Colour): WireRule {
  const count = (wires: Colour[]) => wires.filter((c) => c === colour).length;
  const place = pick(PLACES);
  const end = pick(['first', 'last'] as const);
  const there = { then: `Cut the ${place.name} wire.`, cut: place.cut };
  return pick<WireRule>([
    { when: `There is no ${colour} wire`, test: (w) => count(w) === 0, ...there },
    { when: `There is exactly one ${colour} wire`, test: (w) => count(w) === 1, then: `Cut the ${colour} wire.`, cut: (w) => w.indexOf(colour) },
    {
      when: `There are two or more ${colour} wires`,
      test: (w) => count(w) >= 2,
      then: `Cut the ${end} ${colour} wire.`,
      cut: (w) => (end === 'first' ? w.indexOf(colour) : w.lastIndexOf(colour)),
    },
    { when: `The first wire is ${colour}`, test: (w) => w[0] === colour, ...there },
    { when: `The last wire is ${colour}`, test: (w) => w[w.length - 1] === colour, ...there },
  ]);
}

class Wires extends Module {
  readonly kind = 'wires';
  private wires: Colour[];
  private rules: WireRule[];
  private answer: number;
  private cut?: number;

  constructor(easy: boolean) {
    super();
    const [length, ruleCount] = easy ? [4, 2] : [5, 3];
    [this.rules, this.wires] = until(() => {
      const colours = shuffle(COLOURS).slice(0, ruleCount + 1);
      const last = pick(PLACES);
      const rules = [
        ...shuffle(colours).slice(0, ruleCount).map(wireRule),
        { when: 'None of these is true', then: `Cut the ${last.name} wire.`, test: () => true, cut: last.cut },
      ];
      // Every rule should be the right one equally often, not mostly the first.
      const target = pick(rules);
      for (let i = 0; i < 50; i++) {
        const wires = range(length).map(() => pick(colours));
        if (rules.find((r) => r.test(wires)) === target) return [rules, wires] as [WireRule[], Colour[]];
      }
      return undefined;
    });
    this.answer = this.rules.find((r) => r.test(this.wires))!.cut(this.wires);
  }

  protected try(value: unknown): Outcome {
    if (!isIndex(value, this.wires.length)) return undefined;
    if (value !== this.answer) return 'strike';
    this.cut = value;
    return 'solved';
  }

  panel = (): PanelView => ({ kind: 'wires', wires: this.wires, cut: this.cut });
  manual = (parts: number) => {
    const rules = this.rules.map(({ when, then }, i) => ({ number: i + 1, when, then }));
    return split(rules, parts).map((part): ManualView => ({ kind: 'wires', rules: part }));
  };
  next = () => this.answer;
  mistake = () => (this.answer + 1) % this.wires.length;
  hint = () => `cut wire ${this.answer + 1}`;
}

export const PICTURES = [
  'star', 'moon', 'heart', 'bell', 'fish', 'key', 'cup', 'tree', 'house', 'umbrella', 'mushroom', 'ghost', 'anchor',
  'lightning', 'flower', 'glasses',
];

class Pictures extends Module {
  readonly kind = 'pictures';
  private columns: string[][];
  private order: string[];
  private pictures: string[];
  private pressed: string[] = [];

  constructor(easy: boolean) {
    super();
    const [count, length, presses, pool] = easy ? [3, 4, 3, 8] : [4, 6, 4, 12];
    [this.columns, this.order] = until(() => {
      const icons = shuffle(PICTURES).slice(0, pool);
      const columns = range(count).map(() => shuffle(icons).slice(0, length));
      const chosen = pick(columns);
      const wanted = shuffle(chosen).slice(0, presses);
      const fits = columns.filter((column) => wanted.every((p) => column.includes(p)));
      return fits.length === 1 ? ([columns, chosen.filter((p) => wanted.includes(p))] as [string[][], string[]]) : undefined;
    });
    this.pictures = until(() => {
      const mixed = shuffle(this.order);
      return mixed.join() === this.order.join() ? undefined : mixed;
    });
  }

  protected try(value: unknown): Outcome {
    if (!this.pictures.includes(value as string) || this.pressed.includes(value as string)) return undefined;
    if (value !== this.next()) return 'strike';
    this.pressed.push(value as string);
    return this.pressed.length === this.order.length ? 'solved' : 'ok';
  }

  panel = (): PanelView => ({ kind: 'pictures', pictures: this.pictures, pressed: this.pressed });
  manual = (parts: number) => split(this.columns, parts).map((columns): ManualView => ({ kind: 'pictures', columns }));
  next = () => this.order[this.pressed.length];
  mistake = () => this.order[this.pressed.length + 1] ?? '';
  hint = () => `press ${this.order.join(', ')}`;
}

const LABELS = ['OWL', 'CAT', 'COW', 'FOX', 'PIG', 'BEE', 'ANT', 'HEN', 'RAT', 'YAK'];

class Code extends Module {
  readonly kind = 'code';
  private label: string;
  private lamps: boolean[];
  private sticker?: Colour;
  private tables: CodeTable[];
  private code: string;

  constructor(easy: boolean) {
    super();
    const labels = shuffle(LABELS).slice(0, easy ? 4 : 6).sort();
    const lampCount = easy ? 3 : 4;
    const stickers = shuffle(COLOURS).slice(0, 4);
    this.label = pick(labels);
    this.lamps = range(lampCount).map(() => Math.random() < 0.5);
    this.sticker = easy ? undefined : pick(stickers);
    const table = (digit: number, by: CodeTable['by'], values: string[]): CodeTable => {
      const digits = shuffle(range(10));
      return { digit, by, rows: values.map((value, i) => ({ value, digit: digits[i] })) };
    };
    this.tables = [
      table(1, 'label', labels),
      table(2, 'lamps', range(lampCount + 1).map(String)),
      ...(easy ? [] : [table(3, 'sticker', stickers)]),
    ];
    const seen = { label: this.label, lamps: String(this.lamps.filter(Boolean).length), sticker: this.sticker };
    this.code = this.tables.map((t) => t.rows.find((r) => r.value === seen[t.by])!.digit).join('');
  }

  protected try(value: unknown): Outcome {
    if (typeof value !== 'string' || !/^\d+$/.test(value) || value.length !== this.code.length) return undefined;
    return value === this.code ? 'solved' : 'strike';
  }

  panel = (): PanelView => ({ kind: 'code', label: this.label, lamps: this.lamps, sticker: this.sticker, digits: this.code.length });
  manual = (parts: number) => (parts > 1 ? [this.tables.slice(0, 1), this.tables.slice(1)] : [this.tables]).map((tables): ManualView => ({ kind: 'code', tables }));
  next = () => this.code;
  mistake = () => this.code.replace(/\d/, (d) => String((Number(d) + 1) % 10));
  hint = () => `type ${this.code}`;
}

class Dial extends Module {
  readonly kind = 'dial';
  private rows: { picture: string; positions: number[] }[];
  private lamps: Colour[];
  private positions: number;
  private picture: string;
  private lamp: Colour;
  private answer: number;

  constructor(easy: boolean) {
    super();
    const size = easy ? 3 : 4;
    this.positions = easy ? 6 : 8;
    this.lamps = shuffle(COLOURS).slice(0, size);
    // The dial starts at 1, so 1 is never the answer.
    const position = () => 2 + Math.floor(Math.random() * (this.positions - 1));
    this.rows = shuffle(PICTURES).slice(0, size).map((picture) => ({ picture, positions: this.lamps.map(position) }));
    const [row, column] = [pick(range(size)), pick(range(size))];
    this.picture = this.rows[row].picture;
    this.lamp = this.lamps[column];
    this.answer = this.rows[row].positions[column];
  }

  protected try(value: unknown): Outcome {
    if (!isIndex(value, this.positions + 1) || !value) return undefined;
    return value === this.answer ? 'solved' : 'strike';
  }

  panel = (): PanelView => ({ kind: 'dial', picture: this.picture, lamp: this.lamp, positions: this.positions });
  manual = (parts: number) => split(this.rows, parts).map((rows): ManualView => ({ kind: 'dial', lamps: this.lamps, rows }));
  next = () => this.answer;
  mistake = () => (this.answer % this.positions) + 1;
  hint = () => `turn it to ${this.answer}`;
}

const SIGNS = ['star', 'moon'];

class Colours extends Module {
  readonly kind = 'colours';
  private buttons: Colour[];
  private sequence: Colour[];
  private sign?: string;
  private tables: { sign?: string; rows: { shown: Colour; press: Colour }[] }[];
  private answer: Colour[];
  private pressed = 0;

  constructor(private easy: boolean) {
    super();
    this.buttons = shuffle(COLOURS).slice(0, 4);
    this.sequence = range(easy ? 3 : 4).map(() => pick(this.buttons));
    this.sign = easy ? undefined : pick(SIGNS);
    const table = (sign?: string) => {
      const presses = until(() => {
        const mixed = shuffle(this.buttons);
        return mixed.filter((c, i) => c === this.buttons[i]).length > 1 ? undefined : mixed;
      });
      return { sign, rows: this.buttons.map((shown, i) => ({ shown, press: presses[i] })) };
    };
    this.tables = easy ? [table()] : SIGNS.map(table);
    const rows = this.tables.find((t) => t.sign === this.sign)!.rows;
    this.answer = this.sequence.map((shown) => rows.find((r) => r.shown === shown)!.press);
  }

  protected try(value: unknown): Outcome {
    if (!this.buttons.includes(value as Colour)) return undefined;
    if (value !== this.next()) return 'strike';
    this.pressed++;
    return this.pressed === this.answer.length ? 'solved' : 'ok';
  }

  panel = (): PanelView => ({ kind: 'colours', sequence: this.sequence, sign: this.sign, buttons: this.buttons, pressed: this.pressed });
  manual = (parts: number): ManualView[] => {
    if (parts < 2) return [{ kind: 'colours', tables: this.tables }];
    if (this.easy) return halves(this.tables[0].rows).map((rows) => ({ kind: 'colours', tables: [{ rows }] }));
    return this.tables.map((table) => ({ kind: 'colours', tables: [table] }));
  };
  next = () => this.answer[this.pressed];
  mistake = () => this.buttons.find((c) => c !== this.next());
  hint = () => `press ${this.answer.slice(this.pressed).join(', ')}`;
}

class Maze extends Module {
  readonly kind = 'maze';
  private size: number;
  /** Pairs of neighbouring cells without a wall between them. There is only one way between any two cells. */
  private open = new Set<string>();
  private at: number;
  private goal: number;

  constructor(easy: boolean) {
    super();
    this.size = easy ? 4 : 5;
    const seen = new Set([0]);
    const path = [0];
    while (path.length) {
      const cell = path[path.length - 1];
      const fresh = this.neighbours(cell).filter(({ to }) => !seen.has(to));
      if (!fresh.length) {
        path.pop();
        continue;
      }
      const { to } = pick(fresh);
      this.open.add(this.key(cell, to));
      seen.add(to);
      path.push(to);
    }
    const [shortest, longest] = easy ? [4, 7] : [6, 10];
    [this.at, this.goal] = until(() => {
      const [from, to] = shuffle(range(this.size ** 2));
      const steps = this.route(from, to).length;
      return steps >= shortest && steps <= longest ? [from, to] : undefined;
    });
  }

  private key = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;

  private neighbours(cell: number): { direction: Direction; to: number }[] {
    const { size } = this;
    const [x, y] = [cell % size, Math.floor(cell / size)];
    const all: [Direction, number, boolean][] = [
      ['up', cell - size, y > 0], ['down', cell + size, y < size - 1], ['left', cell - 1, x > 0], ['right', cell + 1, x < size - 1],
    ];
    return all.filter(([, , inside]) => inside).map(([direction, to]) => ({ direction, to }));
  }

  private route(from: number, to: number, before = -1): Direction[] {
    for (const step of this.neighbours(from)) {
      if (step.to === before || !this.open.has(this.key(from, step.to))) continue;
      if (step.to === to) return [step.direction];
      const rest = this.route(step.to, to, from);
      if (rest.length) return [step.direction, ...rest];
    }
    return [];
  }

  protected try(value: unknown): Outcome {
    const step = this.neighbours(this.at).find((n) => n.direction === value);
    if (!step) return undefined;
    if (!this.open.has(this.key(this.at, step.to))) return 'strike';
    this.at = step.to;
    return this.at === this.goal ? 'solved' : 'ok';
  }

  panel = (): PanelView => ({ kind: 'maze', size: this.size, at: this.at, goal: this.goal });
  manual = (): ManualView[] => {
    const cells = range(this.size ** 2);
    const wall = (direction: Direction) => cells.filter((cell) =>
      this.neighbours(cell).some((n) => n.direction === direction && !this.open.has(this.key(cell, n.to))));
    return [{ kind: 'maze', size: this.size, walls: { right: wall('right'), below: wall('down') } }];
  };
  next = () => this.route(this.at, this.goal)[0];
  mistake = () => this.neighbours(this.at).find((n) => !this.open.has(this.key(this.at, n.to)))?.direction;
  hint = () => `go ${this.route(this.at, this.goal).join(', ')}`;
}

const MODULES: Record<Kind, new (easy: boolean) => Module> = { wires: Wires, pictures: Pictures, code: Code, dial: Dial, colours: Colours, maze: Maze };
export const KINDS = Object.keys(MODULES) as Kind[];
/** Looking something up is easier than following rules. */
export const SIMPLE: Kind[] = ['dial', 'colours', 'pictures'];

export const makeModule = (kind: Kind, easy: boolean) => new MODULES[kind](easy);
/** How many people can share the manual of a module. */
export const maxParts = (kind: Kind) => (kind === 'maze' ? 1 : 2);
