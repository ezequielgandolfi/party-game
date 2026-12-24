import { CHANGE_KINDS, CHANGES, type Change } from '../../games/spot/rooms.ts';
import type { SpotPhone } from '../../games/spot/view.ts';
import { h } from '../lib/dom.ts';
import { introScreen, message, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './spot.css';

const watch: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as SpotPhone;
  const clock = timeBar(root);
  let room: number | undefined;
  let change: Change | undefined;
  let lockedUntil = 0;
  let busyUntil = 0;
  let camera = d.camera;

  const rooms = d.rooms.map((name, i) => h('button', { onclick: () => choose(() => (room = i)) }, name));
  const kinds = CHANGE_KINDS.map((kind) => h('button', { onclick: () => choose(() => (change = kind)) }, CHANGES[kind]));
  const look = h('button.spot-look', { onclick: () => ctx.act('watch', room) }, 'Show it') as HTMLButtonElement;
  const go = h('button.spot-go', { onclick: () => {
    ctx.act('report', [room, change]);
    choose(() => (change = undefined));
  } }) as HTMLButtonElement;
  const said = h('div.spot-said');
  root.append(h('div.spot-body', {}, said,
    h('div', {}, h('h2', {}, 'Which room?'), h('div.spot-grid.spot-rooms', {}, ...rooms, look)),
    h('div', {}, h('h2', {}, 'What is different?'), h('div.spot-grid.spot-kinds', {}, ...kinds, go))));

  function choose(set: () => void) {
    set();
    draw();
  }
  function draw() {
    const now = performance.now();
    rooms.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === room));
      b.classList.toggle('spot-live', i === camera);
    });
    kinds.forEach((b, i) => b.setAttribute('aria-pressed', String(CHANGE_KINDS[i] === change)));
    const wait = Math.ceil((lockedUntil - now) / 1000);
    go.textContent = wait > 0 ? `Wait ${wait}` : 'Report';
    go.disabled = wait > 0 || room === undefined || !change;
    look.disabled = room === undefined || room === camera || busyUntil > now;
  }
  const ticking = setInterval(() => (root.isConnected ? draw() : clearInterval(ticking)), 500);
  fitScreen(root, '.spot-body, .spot-grid button');
  return (state) => {
    clock.set(state.view.timer);
    const now = state.view.data as SpotPhone;
    lockedUntil = performance.now() + now.locked;
    busyUntil = performance.now() + now.busy;
    camera = now.camera;
    said.textContent = now.last?.text ?? 'The red dot is on the TV';
    said.classList.toggle('spot-good', !!now.last?.right);
    draw();
  };
};

export const spotScreens: Record<string, Screen> = {
  'spot:intro': introScreen,
  'spot:tour': message('Look at the TV and remember the rooms. You will need it.'),
  'spot:watch': watch,
  'spot:morning': message('Put the torch down and look at the TV.'),
  'spot:final': recordScreen('You will be paid in soap'),
};
