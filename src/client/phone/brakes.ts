import { SIZE, slide, type Move, type Way } from '../../games/brakes/ice.ts';
import { LEVELS, type BrakesPhone } from '../../games/brakes/view.ts';
import { floorArt, PIECES, pieces } from '../lib/brakes.ts';
import { h, replay } from '../lib/dom.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './brakes.css';

const KEYS: Record<string, Way> = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' };
/** How far a finger moves before it counts as a swipe. */
const SWIPE = 18;

const floor: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as BrakesPhone;
  const { puzzle } = d;
  const clock = first.view.timer && timeBar(root);
  const team = pieces(puzzle);
  const map = mapPicker({ width: SIZE, height: SIZE, art: floorArt(puzzle), places: [], size: 0, onPick() {} });
  const sheet = map.el.firstElementChild as HTMLElement;
  sheet.append(...team.els);
  let route: Move[] = [];
  let states = [puzzle.start];
  let piece = 0;
  let done = d.done;

  const count = h('b.display');
  const note = h('span');
  const who = puzzle.start.length > 1 && h('div.brakes-who', {}, ...PIECES.map(({ name, art }, i) => h('button', { onclick: () => choose(i) }, h('i', { html: art }), name)));
  const undo = h('button.brakes-key', { onclick: () => back(states.length - 2) }, 'Undo') as HTMLButtonElement;
  const again = h('button.brakes-key', { onclick: () => back(0) }, 'Start over') as HTMLButtonElement;
  const finish = h('button.brakes-key.brakes-done', { onclick: () => ctx.act('done') }, 'Give up') as HTMLButtonElement;
  const side = h('div.brakes-panel', {}, h('div.brakes-count', {}, count, note), who, h('div.brakes-keys', {}, undo, again, finish));
  root.append(h('div.brakes-body', {}, map.el, side));
  fitScreen(root, '.brakes-panel, .brakes-count');

  function choose(i: number) {
    piece = i;
    draw();
  }
  function draw() {
    count.textContent = String(route.length);
    undo.disabled = again.disabled = done || !route.length;
    finish.disabled = done;
    if (who) [...who.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === piece)));
    team.els.forEach((el, i) => el.classList.toggle('brakes-mine', who !== false && i === piece));
  }
  function back(to: number) {
    if (done) return;
    states = states.slice(0, to + 1);
    route = route.slice(0, to);
    team.set(states[to], true);
    draw();
  }
  function move(way: Way) {
    const now = states[states.length - 1];
    if (done || now[0] === puzzle.exit) return;
    const next = slide(puzzle, now, [piece, way]);
    if (next[piece] === now[piece]) {
      replay(team.els[piece], 'brakes-stuck');
      return;
    }
    states.push(next);
    route.push([piece, way]);
    const ms = team.set(next);
    draw();
    if (next[0] !== puzzle.exit) return;
    navigator.vibrate?.(60);
    const found = route;
    setTimeout(() => {
      ctx.act('route', found);
      if (root.isConnected && route === found) back(0);
    }, ms + 450);
  }

  let from: { x: number; y: number } | undefined;
  const onDown = (e: PointerEvent) => {
    from = undefined;
    if ((e.target as Element).closest('button, header')) return;
    from = { x: e.clientX, y: e.clientY };
    const box = sheet.getBoundingClientRect();
    const cell = Math.floor(((e.clientX - box.left) / box.width) * SIZE) + SIZE * Math.floor(((e.clientY - box.top) / box.height) * SIZE);
    const touched = states[states.length - 1].indexOf(cell);
    if (who && touched >= 0) choose(touched);
  };
  const onMove = (e: PointerEvent) => {
    if (!from) return;
    const [x, y] = [e.clientX - from.x, e.clientY - from.y];
    if (Math.max(Math.abs(x), Math.abs(y)) < SWIPE) return;
    from = undefined;
    move(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up');
  };
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  const onKey = (e: KeyboardEvent) => {
    if (!root.isConnected) removeEventListener('keydown', onKey);
    else if (KEYS[e.key]) move(KEYS[e.key]);
  };
  addEventListener('keydown', onKey);
  draw();
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as BrakesPhone;
    done = now.done;
    note.textContent = now.perfect ? `${now.best} is the shortest way!` : now.best ? `Your best is ${now.best}. It can be shorter.` : route.length === 1 ? 'move' : 'moves';
    finish.textContent = done ? 'Done' : now.best ? 'Good enough' : 'Give up';
    side.classList.toggle('brakes-perfect', now.perfect);
    draw();
    map.resize();
  };
};

const over: Screen = (root, first) => {
  const d = first.view.data as BrakesPhone;
  root.append(h('div.score', {}, h('p', {}, d.best ? `You needed ${d.best} moves` : 'You are still sliding'), h('div.display', {}, `+${d.gained}`),
    h('p', {}, d.perfect ? 'It cannot be shorter' : `The shortest way has ${d.shortest}`), d.round < LEVELS.length && h('p', {}, 'Look at the TV')));
};

export const brakesScreens: Record<string, Screen> = {
  'brakes:intro': introScreen,
  'brakes:floor': floor,
  'brakes:replay': over,
  'brakes:final': recordScreen('Norbert has bruises, for a robot'),
};
