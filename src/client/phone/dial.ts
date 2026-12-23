import type { DialPhone } from '../../games/dial/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { CENTRE, degrees, dialSvg } from '../lib/dial.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar, writeForm } from './common.ts';
import type { Screen } from './main.ts';
import './dial.css';

const data = (s: PhoneState) => s.view.data as DialPhone;
const SEND_MS = 150;

const write: Screen = (root, first, ctx) => {
  const secret = data(first).secret!;
  const clock = timeBar(root);
  const form = writeForm(ctx, { action: 'clue', label: 'What belongs right there?', send: 'Send', maxlength: 30, rows: 1 });
  root.append(
    h('p.fact', {}, secret.of > 1 ? `Clue ${secret.number} of ${secret.of}: what fits the arrow?` : 'Write a clue that fits the arrow'),
    h('div.dial-line', {}, h('i', { style: `left:${secret.target}%` })),
    h('div.dial-sides', {}, h('b', {}, secret.left), h('b', {}, secret.right)),
    form.el);
  return (state) => {
    clock.set(state.view.timer);
    form.sent(data(state).secret?.submitted, 'Your clue:', 'Keep your target secret.');
  };
};

const guess: Screen = (root, first, ctx) => {
  const { card, mine, at } = data(first);
  const clock = timeBar(root);
  if (mine) {
    root.append(h('p.lead', {}, 'This is your clue:'), h('div.answer', {}, card!.clue), h('p.lead', {}, 'Say nothing. Not even with your face.'));
    return (state) => clock.set(state.view.timer);
  }
  let value = at ?? 50;
  let timer = 0;
  const needle = h('i.dial-hand');
  const board = h('div.dial-board', { html: dialSvg() });
  board.append(needle);
  const turn = () => (needle.style.transform = `rotate(${degrees(value)}deg)`);
  const send = () => {
    timer = 0;
    ctx.act('dial', value);
  };
  const lock = h('button.big', { disabled: at === undefined, onclick: () => {
    clearTimeout(timer);
    send();
    ctx.act('lock');
  } }, at === undefined ? 'Turn the dial' : 'Lock it') as HTMLButtonElement;
  const move = (e: PointerEvent) => {
    if (lock.dataset.locked) return;
    const box = board.getBoundingClientRect();
    const scale = 1000 / box.width;
    const x = (e.clientX - box.left) * scale - CENTRE.x;
    const y = Math.max(0, CENTRE.y - (e.clientY - box.top) * scale);
    if (Math.hypot(x, y) < 30) return;
    value = Math.round((1 - Math.atan2(y, x) / Math.PI) * 100);
    turn();
    lock.disabled = false;
    lock.textContent = 'Lock it';
    if (!timer) timer = window.setTimeout(send, SEND_MS);
  };
  board.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    board.setPointerCapture(e.pointerId);
    move(e);
  });
  board.addEventListener('pointermove', (e) => board.hasPointerCapture(e.pointerId) && move(e));
  turn();
  const spot = h('div.dial-spot', {}, board);
  root.append(h('div.dial-hint', {}, card!.clue), spot, h('div.dial-sides', {}, h('b', {}, card!.left), h('b', {}, card!.right)), lock);
  document.body.classList.add('full');
  /** The largest dial that fits, whatever the shape of the screen. */
  const fit = () => {
    if (!root.isConnected) return removeEventListener('resize', fit);
    board.style.width = `${Math.floor(Math.min(spot.clientWidth, spot.clientHeight / 0.54))}px`;
  };
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
  fit();
  return (state) => {
    clock.set(state.view.timer);
    if (!data(state).locked || lock.dataset.locked) return;
    lock.dataset.locked = 'yes';
    lock.disabled = true;
    lock.textContent = 'Locked';
  };
};

const reveal: Screen = (root) => {
  const box = h('div.score', {}, h('p', {}, 'Look at the TV!'));
  root.append(box);
  let shown = false;
  return (state) => {
    const { points, mine } = data(state);
    if (points === undefined || shown) return;
    shown = true;
    replace(box, h('p', {}, mine ? 'Your clue was worth' : points ? 'That was close' : 'Not quite'), h('div.display', {}, `+${points}`));
  };
};

export const dialScreens: Record<string, Screen> = {
  'dial:intro': introScreen,
  'dial:write': write,
  'dial:guess': guess,
  'dial:reveal': reveal,
  'dial:scores': (root, first, ctx) => (data(first).score ? scoresScreen('Nothing yet. Stone cold.') : message('No points yet. Look at the TV.'))(root, first, ctx),
  'dial:final': finalScreen('Not quite. Not quite at all.'),
};
