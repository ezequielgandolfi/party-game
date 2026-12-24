import { COLORS, PAPER, WIDTHS, type Ink, type Stroke } from '../../shared/drawing.ts';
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

/** A drawing that others add to, with the line that is being drawn right now. */
export function livePicture(size: number, strokes: Stroke[] = []) {
  const el = h('canvas.picture', { width: size, height: size }) as HTMLCanvasElement;
  let done = strokes;
  let line: Stroke | undefined;
  let shown = 0;
  let moving = false;

  const draw = () => paint(el, line && shown ? [...done, { ...line, p: line.p.slice(0, shown * 2) }] : done);
  // Points arrive in groups, so catching up gradually looks like a moving pen.
  const follow = () => {
    const missing = line ? line.p.length / 2 - shown : 0;
    moving = missing > 0 && el.isConnected;
    if (!moving) return;
    shown += Math.ceil(missing / 6);
    draw();
    requestAnimationFrame(follow);
  };
  draw();

  return {
    el,
    /** The finished lines. */
    set(next: Stroke[]) {
      if (next.length === done.length) return;
      done = next;
      line = undefined;
      shown = 0;
      draw();
    },
    ink({ from, c, w, p }: Ink) {
      if (from === 0) {
        line = p.length ? { c, w, p: [] } : undefined;
        shown = 0;
        draw();
      }
      if (!line || from !== line.p.length / 2) return;
      line.p.push(...p);
      if (!moving) follow();
    },
    /** Where the pen is, in paper units. */
    pen: () => (line && shown ? [line.p[shown * 2 - 2], line.p[shown * 2 - 1]] : undefined),
  };
}
