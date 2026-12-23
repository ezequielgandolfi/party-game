import { COLORS, MAX_POINTS, PAPER, type Stroke } from '../../shared/drawing.ts';
import { paint } from '../lib/drawing.ts';
import { h } from '../lib/dom.ts';
import type { PhoneContext } from './main.ts';

const RESEND_MS = 2000;
const MIN_STEP = 4;

/** A canvas with colours, two brushes, undo and clear. Sends every line as soon as it's finished. */
export function easel(ctx: PhoneContext, saved: Stroke[], background = '') {
  const strokes = [...saved];
  const canvas = h('canvas') as HTMLCanvasElement;
  const paper = h('div.paper', { html: background }, canvas);
  let color = 0;
  let width = 0;
  let line: Stroke | undefined;
  let lastSent = 0;

  const redraw = () => paint(canvas, line ? [...strokes, line] : strokes);
  const send = (at: number, add?: Stroke) => {
    lastSent = Date.now();
    ctx.act('draw', { at, add });
  };
  const finish = () => {
    if (!line) return;
    strokes.push(line);
    line = undefined;
    send(strokes.length - 1, strokes[strokes.length - 1]);
  };
  const add = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const at = (value: number, size: number) => Math.max(0, Math.min(PAPER, Math.round((value / size) * PAPER)));
    const [x, y] = [at(e.clientX - box.left, box.width), at(e.clientY - box.top, box.height)];
    if (line) {
      const [lastX, lastY] = line.p.slice(-2);
      if (Math.hypot(x - lastX, y - lastY) < MIN_STEP) return;
      line.p.push(x, y);
      if (line.p.length >= MAX_POINTS * 2) {
        finish();
        line = { c: color, w: width, p: [x, y] };
      }
    } else line = { c: color, w: width, p: [x, y] };
    redraw();
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (line) return;
    canvas.setPointerCapture(e.pointerId);
    add(e);
  });
  canvas.addEventListener('pointermove', (e) => line && canvas.hasPointerCapture(e.pointerId) && add(e));
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, finish);

  const cut = (to: number) => {
    finish();
    strokes.length = Math.max(0, to);
    send(strokes.length);
    redraw();
  };
  const swatches = COLORS.map((c, i) => h('button.swatch', { style: `background:${c}`, 'aria-label': `Colour ${i + 1}`, onclick: () => { color = i; sync(); } }));
  const brush = h('button.tool.brush', { 'aria-label': 'Brush size', onclick: () => { width = 1 - width; sync(); } }, h('i'));
  const tools = h('div.tools', {}, ...swatches, brush,
    h('button.tool', { onclick: () => cut(strokes.length - 1) }, 'Undo'), h('button.tool', { onclick: () => cut(0) }, 'Clear'));
  const sync = () => {
    swatches.forEach((s, i) => s.classList.toggle('on', i === color));
    brush.classList.toggle('thick', width === 1);
    (brush.firstChild as HTMLElement).style.background = COLORS[color];
  };
  sync();

  /** The largest square that fits next to the other parts, whatever the shape of the screen. */
  const spot = h('div.paper-spot', {}, paper);
  const fit = () => {
    if (!spot.isConnected) {
      removeEventListener('resize', fit);
      return;
    }
    const size = Math.floor(Math.min(spot.clientWidth, spot.clientHeight));
    paper.style.width = paper.style.height = `${size}px`;
    canvas.width = canvas.height = Math.round(size * Math.min(2, devicePixelRatio || 1));
    redraw();
  };
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);

  return {
    spot,
    tools,
    fit,
    empty: () => strokes.length === 0,
    /** Sends again whatever the server missed while the phone was offline. */
    update(received: number) {
      if (received >= strokes.length || Date.now() - lastSent < RESEND_MS) return;
      for (let i = received; i < strokes.length; i++) send(i, strokes[i]);
    },
  };
}
