import { COLORS, PAPER, WIDTHS, type Stroke } from '../../shared/drawing.ts';
import { h } from './dom.ts';

const DRAW_MS = 2200;

/** Draws up to `limit` points and returns how many it drew. */
function paintStroke(ctx: CanvasRenderingContext2D, { c, w, p }: Stroke, limit = Infinity) {
  const points = Math.min(p.length / 2, limit);
  ctx.strokeStyle = COLORS[c];
  ctx.lineWidth = WIDTHS[w];
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  // A line to the same spot makes a dot.
  if (points === 1) ctx.lineTo(p[0], p[1] + 0.1);
  for (let i = 1; i < points; i++) ctx.lineTo(p[i * 2], p[i * 2 + 1]);
  ctx.stroke();
  return points;
}

export function paint(canvas: HTMLCanvasElement, strokes: Stroke[], limit = Infinity) {
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(canvas.width / PAPER, 0, 0, canvas.height / PAPER, 0, 0);
  ctx.clearRect(0, 0, PAPER, PAPER);
  for (const stroke of strokes) {
    if (limit <= 0) return;
    limit -= paintStroke(ctx, stroke, limit);
  }
}

/** A finished drawing. With `animate`, it's drawn line by line first. */
export function picture(strokes: Stroke[], size: number, animate = false) {
  const canvas = h('canvas.picture', { width: size, height: size }) as HTMLCanvasElement;
  if (!animate) {
    paint(canvas, strokes);
    return canvas;
  }
  const total = strokes.reduce((sum, s) => sum + s.p.length / 2, 0);
  const start = performance.now() + 500;
  const frame = (now: number) => {
    const progress = Math.max(0, (now - start) / DRAW_MS);
    paint(canvas, strokes, progress >= 1 ? Infinity : Math.ceil(total * progress));
    if (progress < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return canvas;
}
