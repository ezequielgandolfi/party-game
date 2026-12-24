/** The meadow, in the pixels of the TV. */
export const FIELD = { width: 1640, height: 790 };
export type Side = 'left' | 'right' | 'up' | 'down';
export type Segment = [x1: number, y1: number, x2: number, y2: number];

export interface Pen {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where the gate is. */
  gate: Side;
}

export interface Level {
  id: string;
  name: string;
  /** From 1 to 3. */
  hard: number;
  /** With two dogs. Each more brings more sheep. */
  sheep: number;
  bad: number;
  seconds: number;
  pen: Pen;
  hedges: Segment[];
  ponds: [x: number, y: number, r: number][];
  /** Where groups of sheep start. */
  starts: [x: number, y: number][];
}

export const GATE = 190;
/** What every dog after the second one brings. */
export const MORE_SHEEP = 2;
/** How many of the sheep have to be home. */
export const needed = (sheep: number) => Math.ceil(sheep * 0.75);

export const LEVELS: Level[] = [
  {
    id: 'home', name: 'Behind the farmhouse', hard: 1, sheep: 9, bad: 0, seconds: 60,
    pen: { x: 1330, y: 250, w: 260, h: 290, gate: 'left' }, hedges: [], ponds: [], starts: [[520, 400]],
  },
  {
    id: 'duck', name: 'The duck pond', hard: 1, sheep: 9, bad: 0, seconds: 60,
    pen: { x: 1330, y: 60, w: 260, h: 290, gate: 'left' }, hedges: [], ponds: [[830, 520, 130]], starts: [[420, 520]],
  },
  {
    id: 'lane', name: 'The lazy hedge', hard: 1, sheep: 10, bad: 0, seconds: 65,
    pen: { x: 1340, y: 440, w: 250, h: 290, gate: 'left' }, hedges: [[820, 0, 820, 330]], ponds: [], starts: [[380, 250]],
  },
  {
    id: 'top', name: 'The church field', hard: 1, sheep: 10, bad: 0, seconds: 70,
    pen: { x: 670, y: 40, w: 300, h: 230, gate: 'down' }, hedges: [], ponds: [], starts: [[300, 560], [1300, 560]],
  },
  {
    id: 'two', name: 'Two families', hard: 2, sheep: 11, bad: 1, seconds: 80,
    pen: { x: 690, y: 500, w: 280, h: 250, gate: 'up' }, hedges: [], ponds: [[820, 170, 80]], starts: [[260, 220], [1380, 220]],
  },
  {
    id: 'gap', name: 'Mind the gap', hard: 2, sheep: 10, bad: 1, seconds: 80,
    pen: { x: 1340, y: 250, w: 250, h: 290, gate: 'left' }, hedges: [[860, 0, 860, 250], [860, 540, 860, 790]], ponds: [], starts: [[380, 400]],
  },
  {
    id: 'lakes', name: 'Wet feet', hard: 2, sheep: 11, bad: 1, seconds: 80,
    pen: { x: 1340, y: 40, w: 250, h: 280, gate: 'left' }, hedges: [], ponds: [[640, 230, 110], [960, 560, 140]], starts: [[300, 560]],
  },
  {
    id: 'middle', name: 'The village green', hard: 2, sheep: 11, bad: 1, seconds: 80,
    pen: { x: 680, y: 260, w: 290, h: 260, gate: 'right' }, hedges: [], ponds: [[1400, 660, 90]], starts: [[260, 400], [1300, 180]],
  },
  {
    id: 'zigzag', name: 'The drunken farmer', hard: 3, sheep: 8, bad: 1, seconds: 120,
    pen: { x: 1350, y: 460, w: 240, h: 290, gate: 'up' }, hedges: [[560, 0, 560, 380], [1010, 410, 1010, 790]], ponds: [], starts: [[270, 220]],
  },
  {
    id: 'corner', name: 'The quiet corner', hard: 3, sheep: 11, bad: 2, seconds: 100,
    pen: { x: 50, y: 40, w: 270, h: 260, gate: 'down' }, hedges: [[480, 0, 480, 400]], ponds: [[820, 610, 110]], starts: [[1300, 250], [900, 230]],
  },
  {
    id: 'three', name: 'The family reunion', hard: 3, sheep: 9, bad: 1, seconds: 120,
    pen: { x: 1340, y: 250, w: 250, h: 290, gate: 'left' }, hedges: [[1000, 0, 1000, 210], [1000, 580, 1000, 790]], ponds: [[600, 400, 100]], starts: [[250, 180], [250, 620], [800, 160]],
  },
  {
    id: 'maze', name: 'The hotel garden', hard: 3, sheep: 9, bad: 2, seconds: 115,
    pen: { x: 690, y: 40, w: 280, h: 240, gate: 'down' }, hedges: [[460, 0, 460, 330], [1190, 0, 1190, 330], [620, 560, 1030, 560]], ponds: [], starts: [[220, 200], [1420, 200]],
  },
];

const OTHER: Record<Side, Side> = { left: 'right', right: 'left', up: 'down', down: 'up' };

export function mirrored(level: Level, sideways: boolean, upDown: boolean): Level {
  const x = (v: number) => (sideways ? FIELD.width - v : v);
  const y = (v: number) => (upDown ? FIELD.height - v : v);
  const { pen } = level;
  const flat = pen.gate === 'left' || pen.gate === 'right';
  return {
    ...level,
    pen: { ...pen, x: sideways ? x(pen.x + pen.w) : pen.x, y: upDown ? y(pen.y + pen.h) : pen.y, gate: (flat ? sideways : upDown) ? OTHER[pen.gate] : pen.gate },
    hedges: level.hedges.map(([a, b, c, d]) => [x(a), y(b), x(c), y(d)]),
    ponds: level.ponds.map(([a, b, r]) => [x(a), y(b), r]),
    starts: level.starts.map(([a, b]) => [x(a), y(b)]),
  };
}

/** The fence, with a hole for the gate. */
export function fences({ x, y, w, h, gate }: Pen): Segment[] {
  const [r, b] = [x + w, y + h];
  const flat = gate === 'up' || gate === 'down';
  const rest = ((flat ? w : h) - GATE) / 2;
  const sides: Record<Side, Segment> = { left: [x, y, x, b], right: [r, y, r, b], up: [x, y, r, y], down: [x, b, r, b] };
  const open = sides[gate];
  const parts: Segment[] = flat ? [[x, open[1], x + rest, open[1]], [r - rest, open[1], r, open[1]]] : [[open[0], y, open[0], y + rest], [open[0], b - rest, open[0], b]];
  return [...(Object.keys(sides) as Side[]).filter((s) => s !== gate).map((s) => sides[s]), ...parts];
}

export function gateOf({ x, y, w, h, gate }: Pen) {
  const middle = { x: x + w / 2, y: y + h / 2 };
  const out = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[gate];
  return { x: middle.x + (out[0] * w) / 2, y: middle.y + (out[1] * h) / 2, out: { x: out[0], y: out[1] } };
}
