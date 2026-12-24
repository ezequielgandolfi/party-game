import { shuffle } from '../../server/random.ts';

export interface Point {
  x: number;
  y: number;
}
export type Poly = Point[];

export interface Piece {
  name: string;
  /** In cm. */
  w: number;
  h: number;
  /** Convex parts, clockwise on the screen. */
  parts: Poly[];
  /** How heavy it is for its size. */
  density: number;
}

const poly = (...n: number[]): Poly => Array.from({ length: n.length / 2 }, (_, i) => ({ x: n[i * 2], y: n[i * 2 + 1] }));
const box = (x: number, y: number, w: number, h: number) => poly(x, y, x + w, y, x + w, y + h, x, y + h);
const round = (cx: number, cy: number, r: number, corners = 14) =>
  Array.from({ length: corners }, (_, i) => ({ x: cx + r * Math.cos((i * 2 * Math.PI) / corners), y: cy + r * Math.sin((i * 2 * Math.PI) / corners) }));
const piece = (name: string, w: number, h: number, parts: Poly[], density = 1): Piece => ({ name, w, h, parts, density });

/** The furniture, with the same shapes as in `src/client/lib/removals.ts`. */
export const PIECES = {
  sofa: piece('The sofa', 170, 80, [box(14, 0, 142, 80), box(0, 26, 170, 54)]),
  armchair: piece('The armchair', 90, 100, [box(0, 0, 28, 100), box(0, 48, 90, 52)]),
  fridge: piece('The fridge', 70, 150, [box(0, 0, 70, 150)], 1.2),
  wardrobe: piece('The wardrobe', 104, 150, [box(0, 0, 104, 16), box(6, 0, 92, 150)]),
  clock: piece('The grandfather clock', 50, 165, [poly(25, 0, 46, 20, 46, 120, 50, 128, 50, 165, 0, 165, 0, 128, 4, 120, 4, 20)]),
  piano: piece('The piano', 95, 110, [box(0, 0, 52, 110), box(0, 52, 95, 24), box(0, 96, 95, 14), box(80, 70, 12, 40)], 1.5),
  bath: piece('The bathtub', 160, 70, [box(0, 0, 160, 14), poly(6, 10, 154, 10, 138, 70, 22, 70)], 0.8),
  toilet: piece('The toilet', 72, 92, [box(0, 0, 28, 58), box(0, 42, 72, 18), poly(8, 58, 62, 58, 48, 92, 8, 92)], 1.2),
  table: piece('The table', 150, 76, [box(0, 0, 150, 14), box(8, 10, 14, 66), box(128, 10, 14, 66)]),
  chair: piece('The chair', 52, 100, [box(0, 0, 11, 100), box(0, 48, 52, 12), box(41, 56, 11, 44)]),
  lamp: piece('The lamp', 60, 150, [poly(14, 0, 46, 0, 60, 42, 0, 42), box(25, 40, 10, 102), box(8, 138, 44, 12)]),
  mattress: piece('The mattress', 180, 28, [box(0, 0, 180, 28)], 0.7),
  safe: piece('The safe', 78, 78, [box(0, 0, 78, 78)], 2.2),
  ball: piece('The exercise ball', 84, 84, [round(42, 42, 42)], 0.4),
  aquarium: piece('The aquarium', 120, 72, [box(0, 0, 120, 72)], 1.3),
  cactus: piece('The cactus', 84, 130, [box(30, 0, 22, 92), box(0, 16, 14, 46), box(0, 46, 34, 16), box(70, 26, 14, 46), box(48, 56, 36, 16), poly(16, 86, 66, 86, 58, 130, 24, 130)]),
  moose: piece('The moose', 130, 104, [box(0, 0, 14, 44), box(0, 30, 50, 16), box(116, 0, 14, 44), box(80, 30, 50, 16), poly(42, 26, 88, 26, 82, 104, 48, 104)]),
  cannon: piece('The cannon', 140, 82, [round(46, 48, 34, 12), poly(4, 34, 134, 0, 140, 24, 10, 62)], 1.6),
  trunk: piece('The trunk', 112, 66, [poly(14, 0, 98, 0, 112, 18, 112, 66, 0, 66, 0, 18)]),
  bed: piece('The bed', 176, 80, [box(0, 0, 14, 80), box(0, 34, 176, 28), box(162, 20, 14, 60)]),
  ladder: piece('The stepladder', 84, 126, [box(24, 0, 36, 14), poly(24, 4, 38, 4, 14, 126, 0, 126), poly(46, 4, 60, 4, 84, 126, 70, 126), box(14, 70, 56, 10)]),
  gnome: piece('The gnome', 54, 98, [poly(27, 0, 46, 42, 8, 42), poly(8, 38, 46, 38, 54, 62, 54, 98, 0, 98, 0, 62)], 1.4),
  tv: piece('The television', 94, 78, [box(0, 0, 94, 70), box(12, 64, 70, 14)], 1.2),
  surfboard: piece('The surfboard', 190, 20, [poly(26, 0, 160, 0, 190, 10, 160, 20, 26, 20, 0, 10)], 0.6),
  jukebox: piece('The jukebox', 82, 130, [poly(20, 0, 62, 0, 82, 26, 82, 130, 0, 130, 0, 26)], 1.3),
  bust: piece('The bust of Norbert', 64, 90, [round(32, 24, 24, 12), poly(24, 40, 40, 40, 64, 64, 0, 64), box(12, 60, 40, 30)], 1.6),
};
export type PieceId = keyof typeof PIECES;

export const PIECES_PER_FLOOR = 8;
/** Awkward ones, so no pile gets more than a few. */
const AWKWARD: PieceId[] = ['ball', 'gnome', 'cactus', 'lamp', 'bust', 'clock', 'moose', 'cannon', 'ladder'];

/** The same furniture for everybody: mostly reasonable, but never only that. It starts with something flat. */
export function newLoad(avoid: PieceId[] = []): PieceId[] {
  const ids = shuffle(Object.keys(PIECES) as PieceId[]);
  const fresh = [...ids.filter((id) => !avoid.includes(id)), ...ids.filter((id) => avoid.includes(id))];
  const odd = fresh.filter((id) => AWKWARD.includes(id)).slice(0, 3);
  const plain = fresh.filter((id) => !AWKWARD.includes(id)).slice(0, PIECES_PER_FLOOR - odd.length);
  return [plain[0], ...shuffle([...plain.slice(1), ...odd])];
}

function massOf(part: Poly) {
  let [area, x, y, inertia] = [0, 0, 0, 0];
  part.forEach((a, i) => {
    const b = part[(i + 1) % part.length];
    const cross = a.x * b.y - b.x * a.y;
    area += cross / 2;
    x += ((a.x + b.x) * cross) / 6;
    y += ((a.y + b.y) * cross) / 6;
    inertia += (cross * (a.x * a.x + a.x * b.x + b.x * b.x + a.y * a.y + a.y * b.y + b.y * b.y)) / 12;
  });
  return { area, x: x / area, y: y / area, inertia };
}

export interface Solid {
  /** The centre of mass in the box of the piece. */
  centre: Point;
  /** Around the centre of mass. */
  parts: Poly[];
  mass: number;
  inertia: number;
}

/** Overlapping parts count twice, which nobody has noticed on a piano yet. */
function solidOf({ parts, density }: Piece): Solid {
  const all = parts.map(massOf);
  const area = all.reduce((sum, m) => sum + m.area, 0);
  const centre = { x: all.reduce((sum, m) => sum + m.x * m.area, 0) / area, y: all.reduce((sum, m) => sum + m.y * m.area, 0) / area };
  const inertia = all.reduce((sum, m) => sum + m.inertia, 0) - area * (centre.x ** 2 + centre.y ** 2);
  return { centre, parts: parts.map((p) => p.map(({ x, y }) => ({ x: x - centre.x, y: y - centre.y }))), mass: area * density, inertia: inertia * density };
}

export const SOLIDS = Object.fromEntries(Object.entries(PIECES).map(([id, p]) => [id, solidOf(p)])) as Record<PieceId, Solid>;

/** How far a turned piece reaches from its centre of mass. */
export function extent(id: PieceId, angle: number) {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const points = SOLIDS[id].parts.flat().map(({ x, y }) => ({ x: x * cos - y * sin, y: x * sin + y * cos }));
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}
