import { PAPER, type Stroke } from '../../shared/drawing.ts';

type Curve = (t: number) => [x: number, y: number];

const oval = (x: number, y: number, w: number, tall: number): Curve => (t) => [x + w * Math.sin(t * 6.4), y - tall * Math.cos(t * 6.4)];
const bend = (x1: number, y1: number, x2: number, y2: number, curve: number): Curve =>
  (t) => [x1 + (x2 - x1) * t + curve * Math.sin(t * Math.PI) * 0.6, y1 + (y2 - y1) * t + curve * Math.sin(t * Math.PI)];
const waves = (x1: number, x2: number, y: number, size: number, count: number): Curve =>
  (t) => [x1 + (x2 - x1) * t, y + size * Math.sin(t * count * 6.28)];

/** Together these look like some sort of creature, whatever it was meant to be. */
const PARTS: Curve[] = [
  oval(300, 340, 135, 150), oval(300, 150, 85, 72), bend(240, 480, 215, 560, 20), bend(360, 480, 385, 560, -20), oval(272, 135, 12, 14),
  oval(330, 135, 12, 14), bend(172, 300, 90, 400, -40), bend(428, 300, 510, 220, 40), bend(270, 178, 335, 176, 22), waves(215, 385, 340, 14, 4),
  bend(255, 82, 215, 30, -20), bend(345, 82, 390, 28, 20), waves(60, 540, 570, 9, 5), bend(420, 420, 530, 460, 60), waves(225, 375, 400, 12, 3),
  oval(300, 235, 40, 14), oval(500, 90, 42, 42), waves(40, 180, 90, 12, 2), bend(205, 560, 160, 565, 10), bend(385, 560, 430, 565, 10),
];

/** For virtual players: the next line of a drawing that already has some. */
export function sketch(lines: number): Stroke {
  const part = PARTS[lines % PARTS.length];
  const [dx, dy, shake] = [Math.random() * 16 - 8, Math.random() * 16 - 8, Math.random() * 6];
  const p = Array.from({ length: 36 }, (_, i) => {
    const [x, y] = part(i / 35);
    return [x + dx + shake * Math.sin(i / 3), y + dy].map((n) => Math.max(0, Math.min(PAPER, Math.round(n))));
  });
  return { c: 0, w: 0, p: p.flat() };
}
