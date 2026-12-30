import type { CrumbsPhone } from '../../games/crumbs/view.ts';
import { VACUUM } from '../lib/crumbs.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, recordScreen } from './common.ts';
import type { Screen } from './main.ts';
import { stick } from './stick.ts';
import './crumbs.css';

/** In the order of the directions on the server. */
const WAYS = ['up', 'left', 'down', 'right'];
const KEYS = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
/** The directions of the stick, which start at the right and go clockwise. */
const FROM_STICK = [3, 2, 1, 0];
const MOST_PAD = 320;

const room: Screen = (root, _first, ctx) => {
  document.body.classList.add('full');
  const text = h('div.crumbs-text');
  const marks = WAYS.map((way) => h(`b.crumbs-mark.crumbs-${way}`));
  let current = -1;
  /** Where the stick points now. */
  let held = 0;
  function steer(dir: number) {
    if (dir === current) return;
    current = dir;
    ctx.act('steer', dir);
    navigator.vibrate?.(12);
    marks.forEach((mark, i) => mark.classList.toggle('crumbs-on', i === dir));
  }
  // Letting go changes nothing: the vacuum cleaner never stops by itself.
  const pad = stick({ label: 'Steer', sides: 4, sticky: 10, onMove: (direction) => {
    held = direction;
    if (held) steer(FROM_STICK[held - 1]);
  } });
  pad.prepend(...marks);
  const area = h('div.crumbs-area', {}, pad);
  root.append(h('div.crumbs-body', {}, text, area));

  const onKey = (e: KeyboardEvent) => {
    if (!root.isConnected) return removeEventListener('keydown', onKey);
    const dir = KEYS.indexOf(e.key);
    if (dir < 0) return;
    e.preventDefault();
    steer(dir);
  };
  addEventListener('keydown', onKey);

  const resize = () => {
    if (!root.isConnected) return removeEventListener('resize', resize);
    pad.style.width = pad.style.height = `${Math.min(area.clientWidth, area.clientHeight, MOST_PAD)}px`;
  };
  addEventListener('resize', resize);
  requestAnimationFrame(resize);

  let stage = '';
  return (state) => {
    const { stage: now, number, room: name, lives } = state.view.data as CrumbsPhone;
    // Everybody is back at the start, so the last direction no longer counts.
    if (now === 'ready' && stage !== 'ready') {
      current = -1;
      marks.forEach((mark) => mark.classList.remove('crumbs-on'));
      if (held) steer(FROM_STICK[held - 1]);
    }
    stage = now;
    replace(text, h('b', {}, now === 'caught' ? (lives ? 'Caught!' : 'Game over') : now === 'clean' ? 'Clean!' : `Room ${number}: ${name}`),
      h('span', { 'aria-label': `${lives} left` }, ...Array.from({ length: lives }, () => h('i', { html: VACUUM }))));
    resize();
  };
};

export const crumbsScreens: Record<string, Screen> = {
  'crumbs:intro': introScreen,
  'crumbs:room': room,
  'crumbs:final': recordScreen('The bag is empty'),
};
