import { mostAside } from '../../games/removals/physics.ts';
import { PIECES, PIECES_PER_FLOOR } from '../../games/removals/pieces.ts';
import { BROKEN_COST, type RemovalsPhone } from '../../games/removals/view.ts';
import { h, replace } from '../lib/dom.ts';
import { liftView, pieceArt } from '../lib/removals.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import './removals.css';

const AIM_MS = 120;
/** How many cm of the pile a phone shows. */
const SEEN = 330;

const floor: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = first.view.timer && timeBar(root);
  const view = liftView({ onBreak: () => navigator.vibrate?.([80, 40, 160]) });
  const info = h('div.removals-info');
  const next = h('div.removals-next');
  const spin = h('button.removals-key', { onclick: () => turnIt() }, 'Turn') as HTMLButtonElement;
  const send = h('button.removals-key.removals-send', { onclick: () => letGo() }, 'Let go') as HTMLButtonElement;
  const close = h('button.removals-close', { onclick: () => ctx.act('close') }) as HTMLButtonElement;
  const news = h('div.removals-news');
  const keys = h('div.removals-keys', {}, spin, send);
  const area = h('div.removals-area', {}, view.el, next);
  root.append(h('div.removals-body', {}, area, h('div.removals-panel', {}, info, news, keys, close)));

  let now = first.view.data as RemovalsPhone;
  let [x, turn, piece] = [0, 0, -1];
  let sent = false;
  let told = 0;
  let timer = 0;
  const placed = () => PIECES_PER_FLOOR - now.lift.load.length;
  const canAim = () => now.stage === 'stack' && !now.lift.done && !now.lift.fall && !sent;

  function aimed() {
    view.aim(x, turn);
    if (timer) return;
    timer = window.setTimeout(() => {
      timer = 0;
      if (canAim()) ctx.act('aim', [Math.round(x), turn, placed()]);
    }, Math.max(0, AIM_MS - (Date.now() - told)));
    told = Date.now();
  }
  function turnIt() {
    if (!canAim()) return;
    turn = (turn + 1) % 4;
    aimed();
  }
  function letGo() {
    if (!canAim()) return;
    sent = true;
    // In case the connection drops before the server answers.
    setTimeout(() => (sent = false), 2000);
    ctx.act('drop', [x, turn, placed()]);
  }

  let from: { id: number; at: number; x: number } | undefined;
  area.addEventListener('pointerdown', (e) => {
    if (!canAim()) return;
    from = { id: e.pointerId, at: e.clientX, x };
    area.setPointerCapture?.(e.pointerId);
  });
  area.addEventListener('pointermove', (e) => {
    if (from?.id !== e.pointerId || !canAim()) return;
    const side = mostAside(now.lift.width);
    x = Math.max(-side, Math.min(side, from.x + (e.clientX - from.at) / view.scale));
    aimed();
  });
  for (const type of ['pointerup', 'pointercancel']) area.addEventListener(type, () => (from = undefined));

  const resize = () => {
    if (!area.isConnected) return removeEventListener('resize', resize);
    view.size(area.clientWidth, area.clientHeight, 34, SEEN);
  };
  addEventListener('resize', resize);
  requestAnimationFrame(resize);

  return (state) => {
    clock?.set(state.view.timer);
    now = state.view.data as RemovalsPhone;
    const { stage, lift } = now;
    if (lift.fall) sent = false;
    if (placed() !== piece) {
      [x, turn, piece] = [0, 0, placed()];
      from = undefined;
    }
    const [current, after] = lift.load;
    const busy = stage === 'stack' && !lift.done;
    replace(info, h('b.display', {}, `${lift.height} cm`), h('span', {}, lift.broken ? `${lift.broken} broken: −${lift.broken * BROKEN_COST}` : 'Nothing broken'));
    replace(news, ...(stage === 'result' ? [h('b.display', {}, `+${lift.gained}`)] : stage === 'ride' ? ['The lift is moving. Do not breathe.']
      : lift.done ? ['The doors are closed. Wait for the others.'] : lift.fall ? ['Falling...'] : [h('b', {}, PIECES[current].name), `, ${placed() + 1} of ${PIECES_PER_FLOOR}`]));
    news.classList.toggle('removals-big', !busy);
    keys.style.display = close.style.display = busy ? '' : 'none';
    spin.disabled = send.disabled = Boolean(lift.fall);
    close.disabled = Boolean(lift.fall) || !lift.pile.length;
    close.textContent = 'Close the doors now';
    next.style.display = busy && after && !lift.fall ? '' : 'none';
    if (after) replace(next, 'Next', h('i', { html: pieceArt(after) }));
    resize();
    view.set(lift, busy && !sent);
    if (canAim()) view.aim(x, turn);
  };
};

export const removalsScreens: Record<string, Screen> = {
  'removals:intro': introScreen,
  'removals:floor': floor,
  'removals:final': recordScreen('Your furniture is on the street'),
};
