import { HOLES_PLAYED, MOST_STROKES, type GolfPhone } from '../../games/golf/view.ts';
import { h, replace } from '../lib/dom.ts';
import { BALL_COLORS, COURSE, COURSE_BOX, courseArt, golfBall } from '../lib/golf.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './golf.css';

/** How many pixels to pull for the hardest shot, and what is too little to be one. */
const PULL = 130;
const LEAST = 14;
const LINE = 60;

const hole: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as GolfPhone;
  const clock = first.view.timer && timeBar(root);
  const ball = golfBall(BALL_COLORS[d.color], (what) => what === 'cup' && navigator.vibrate?.([60, 40, 120]));
  const map = mapPicker({ width: COURSE.width, height: COURSE.height, art: courseArt(d.map), places: [], size: 0, onPick() {} });
  const aim = h('div.golf-aim');
  map.el.firstElementChild!.append(aim, ball.el);
  const strokes = h('b.display');
  const text = h('div');
  const fill = h('i');
  const power = h('div.golf-power', {}, fill);
  root.append(h('div.golf-body', {},
    h('div.golf-info', {}, `Hole ${d.number} of ${HOLES_PLAYED}`, strokes, `Par ${d.par}`),
    h('div.golf-map', {}, map.el), h('div.golf-pad', {}, text, power)));

  let now = d;
  let sent = false;
  let from: { x: number; y: number; id: number } | undefined;
  const ready = () => now.stage === 'play' && !now.ball.done && !now.ball.shot && !sent;

  function point(x: number, y: number) {
    const far = Math.hypot(x, y);
    const strength = Math.min(1, far / PULL);
    fill.style.transform = `scaleX(${far < LEAST ? 0 : strength})`;
    if (far < LEAST) {
      aim.textContent = '';
      return undefined;
    }
    const { at } = now.ball;
    const [dx, dy] = [(-x / far) * LINE * strength, (-y / far) * LINE * strength];
    aim.innerHTML = `<svg viewBox="${COURSE_BOX}" class="golf-aim"><path d="M${at.x} ${at.y}l${dx} ${dy}" stroke="#1d1a2f" stroke-width="2.6" stroke-linecap="round"/><path d="M${at.x} ${at.y}l${dx} ${dy}" stroke="#fff6e0" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="3 3"/></svg>`;
    return [Math.atan2(-y, -x), strength];
  }
  root.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button, header') || !ready()) return;
    from = { x: e.clientX, y: e.clientY, id: e.pointerId };
    root.setPointerCapture?.(e.pointerId);
  });
  root.addEventListener('pointermove', (e) => {
    if (from?.id === e.pointerId) point(e.clientX - from.x, e.clientY - from.y);
  });
  root.addEventListener('pointerup', (e) => {
    if (from?.id !== e.pointerId) return;
    const shot = point(e.clientX - from.x, e.clientY - from.y);
    from = undefined;
    point(0, 0);
    if (!shot || !ready()) return;
    sent = true;
    // In case the connection drops before the server answers.
    setTimeout(() => (sent = false), 2000);
    ctx.act('shoot', shot);
  });
  root.addEventListener('pointercancel', () => {
    from = undefined;
    point(0, 0);
  });

  let said = '';
  const tell = (key: string, ...parts: Parameters<typeof h>[2][]) => {
    if (key === said) return;
    said = key;
    replace(text, ...parts);
  };
  return (state) => {
    clock?.set(state.view.timer);
    now = state.view.data as GolfPhone;
    const b = now.ball;
    if (b.shot || b.done) sent = false;
    ball.set(b.at, b.shot, b.holed);
    strokes.textContent = b.strokes === 1 ? '1 stroke' : `${b.strokes} strokes`;
    power.style.visibility = b.done ? 'hidden' : '';
    if (now.stage === 'result') tell('result', h('div.display', {}, `+${b.gained}`), b.holed ? (b.strokes === 1 ? 'A hole in one!' : `In with ${b.strokes}`) : 'Not in the hole');
    else if (b.holed) tell('holed', h('div.display', {}, b.strokes === 1 ? 'Hole in one!' : 'In!'), 'The next hole comes soon');
    else if (b.done) tell('done', h('div.display', {}, 'Enough'), `${MOST_STROKES} strokes is the limit`);
    else if (b.shot) tell('rolling', 'Rolling...');
    else tell('ready', 'Drag back anywhere, and let go');
    map.resize();
  };
};

export const golfScreens: Record<string, Screen> = {
  'golf:intro': introScreen,
  'golf:hole': hole,
  'golf:final': recordScreen('Give the shoes back'),
};
