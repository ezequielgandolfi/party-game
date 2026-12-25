import { bigSplash, fits, randomLayout, squaresOf } from '../../games/bath/tub.ts';
import { nameOfSquare, SIZE, SQUARES, TOYS, type HidePhone, type Layout, type SeaPhone, type TubView } from '../../games/bath/view.ts';
import { avatar } from '../lib/avatar.ts';
import { CELL, cornerOf, EDGE, FULL, marksOf, sunkArt, toyAt, tubArt } from '../lib/bath.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './bath.css';

function tubSheet() {
  const map = mapPicker({ width: FULL, height: FULL, art: '', places: [], size: 0, onPick() {} });
  const sheet = map.el.firstElementChild as HTMLElement;
  const art = sheet.querySelector('.mapp-art')!;
  sheet.classList.add('bath-sheet');
  // The text below may still change its height, for example once the font is there.
  if (window.ResizeObserver) new ResizeObserver(map.resize).observe(map.el);
  /** In squares, where a whole number is the edge between two of them. */
  const where = (e: PointerEvent) => {
    const box = sheet.getBoundingClientRect();
    return [((e.clientX - box.left) * FULL / box.width - EDGE) / CELL, ((e.clientY - box.top) * FULL / box.height - EDGE) / CELL];
  };
  return { ...map, sheet, where, draw: (html: string) => void (art.innerHTML = html) };
}

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));

const hide: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const title = h('h2.bath-title');
  const tub = tubSheet();
  const mix = h('button.bath-second', { onclick: () => {
    layout = randomLayout();
    send();
  } }, 'Mix them');
  const ready = h('button', { onclick: () => ctx.act('ready') }, 'Ready');
  const buttons = h('div.bath-buttons', {}, mix, ready);
  root.append(h('div.bath-body', {}, h('div.bath-water', {}, tub.el), h('div.bath-side', {}, title, buttons)));
  const fit = fitScreen(root, '.bath-side, .bath-buttons button');
  let { layout, ready: done } = first.view.data as HidePhone;
  let held: { toy: number; dx: number; dy: number; moved: boolean; at?: Layout[number] } | undefined;

  const inside = (toy: number, x: number, y: number, across: boolean) =>
    ({ x: clamp(x, SIZE - (across ? TOYS[toy].length : 1)), y: clamp(y, SIZE - (across ? 1 : TOYS[toy].length)), across });
  const swapped = (toy: number, place: Layout[number]) => layout.map((p, i) => (i === toy ? place : p));
  const draw = () => {
    const wrong = held?.at && !fits(swapped(held.toy, held.at));
    tub.draw(tubArt(layout.map((p, toy) => (held?.toy === toy && held.at ? toyAt(toy, held.at, `bath-held ${wrong ? 'bath-wrong' : ''}`) : toyAt(toy, p))).join(''), ''));
  };
  const send = () => {
    ctx.act('place', layout);
    draw();
  };
  tub.sheet.addEventListener('pointerdown', (e) => {
    if (done) return;
    const [x, y] = tub.where(e);
    const square = Math.floor(y) * SIZE + Math.floor(x);
    const toy = layout.findIndex((p, i) => squaresOf(i, p).includes(square));
    if (toy < 0) return;
    held = { toy, dx: x - layout[toy].x, dy: y - layout[toy].y, moved: false };
    tub.sheet.setPointerCapture(e.pointerId);
  });
  tub.sheet.addEventListener('pointermove', (e) => {
    if (!held) return;
    const [x, y] = tub.where(e);
    const old = layout[held.toy];
    const at = inside(held.toy, Math.round(x - held.dx), Math.round(y - held.dy), old.across);
    if (!held.moved && at.x === old.x && at.y === old.y) return;
    held.moved = true;
    held.at = at;
    draw();
  });
  const drop = (keep: boolean) => {
    if (!held) return;
    const { toy, moved, at } = held;
    held = undefined;
    if (!keep) return draw();
    const { x, y, across } = layout[toy];
    // A turned toy may not fit where it is, so it tries the squares around it, the nearest first.
    const options = moved ? [at!] : Array.from({ length: SQUARES }, (_, i) => inside(toy, i % SIZE, Math.floor(i / SIZE), !across))
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    const place = options.find((p) => fits(swapped(toy, p)));
    if (!place) return draw();
    layout = swapped(toy, place);
    send();
  };
  tub.sheet.addEventListener('pointerup', () => drop(true));
  tub.sheet.addEventListener('pointercancel', () => drop(false));
  draw();
  return (state) => {
    done = (state.view.data as HidePhone).ready;
    clock.set(state.view.timer);
    title.textContent = done ? 'Hidden. Wait for the others.' : 'Drag a toy. Tap it to turn it.';
    buttons.style.display = done ? 'none' : '';
    fit();
    tub.resize();
  };
};

const sea: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const title = h('h2.bath-title');
  const tub = tubSheet();
  const tabs = h('div.bath-tabs');
  const big = h('button.bath-second', { onclick: () => {
    splash = !splash;
    update();
  } }, 'Big splash') as HTMLButtonElement;
  const fire = h('button', { onclick: () => ctx.act('fire', { squares: aims, big: splash }) }, 'Fire') as HTMLButtonElement;
  const buttons = h('div.bath-buttons', {}, big, fire);
  root.append(h('div.bath-body', {}, h('div.bath-water', {}, tub.el), h('div.bath-side', {}, title, tabs, buttons)));
  const fit = fitScreen(root, '.bath-side, .bath-buttons button, .bath-tabs button');
  let now = first.view.data as SeaPhone;
  let { players } = first;
  let aims: number[] = [];
  let splash = false;
  let finger: number | undefined;
  let round = now.round;
  /** Whose tub is on the phone: all the others together, one of them, or my own. */
  let tab = 'all';

  const alive = () => now.others.filter((t) => t.sunk.length < TOYS.length);
  const free = (square: number) => alive().some((t) => t.squares[square] === '.');
  const aiming = () => now.stage === 'aim' && !now.done;
  /** What is known in all the tubs together. A hit in one of them is the most interesting part. */
  const together = () => Array.from({ length: SQUARES }, (_, i) => (alive().some((t) => t.squares[i] === 'x' && !t.sunk.some((s) => squaresOf(s.toy, s.place).includes(i))) ? 'x' : free(i) ? '.' : 'o')).join('');

  function draw() {
    const mine = tab === 'mine';
    const one: TubView | undefined = mine ? now.mine : now.others.length === 1 ? now.others[0] : now.others.find((t) => t.id === tab);
    const toys = mine ? now.layout.map((p, toy) => (now.mine.sunk.some((s) => s.toy === toy) ? '' : toyAt(toy, p))).join('') + sunkArt(now.mine.sunk) : sunkArt(one?.sunk ?? []);
    const chosen = now.done ? now.aims : aims;
    const wide = splash && chosen.length ? bigSplash(chosen[0]) : [];
    const target = (square: number, cls = '') => {
      const [x, y] = cornerOf(square);
      return `<g class="bath-aim ${cls}" transform="translate(${x + 20} ${y + 20})"><circle r="15"/><path d="M0-19v12M0 7v12M-19 0h12M7 0h12"/></g>`;
    };
    const lines = finger === undefined ? '' : (([x, y]) => `<path class="bath-cross" d="M${x + 20} ${EDGE}v${SIZE * CELL}M${EDGE} ${y + 20}h${SIZE * CELL}"/>`)(cornerOf(finger));
    tub.draw(tubArt(toys, one ? marksOf(one) : together(), mine || now.stage !== 'aim' ? '' : `${wide.slice(1).map((s) => target(s, 'bath-wide')).join('')}${chosen.map((s) => target(s)).join('')}${lines}`));
  }

  function update() {
    const left = now.shots - aims.length;
    title.textContent = now.stage !== 'aim' ? (now.stage === 'after' ? (now.gained ? `+${now.gained} points` : 'No points this time') : 'Look at the TV')
      : now.done ? `You aim at ${now.aims.map(nameOfSquare).join(', ')}` : finger !== undefined ? nameOfSquare(finger)
        : left > 0 ? `Choose ${left} ${left === 1 ? 'square' : 'squares'}` : `Fire at ${aims.map(nameOfSquare).join(', ')}?`;
    title.classList.toggle('bath-live', finger !== undefined);
    const button = (id: string, label: string | HTMLElement, gone = false) =>
      h('button', { class: `${tab === id ? 'bath-on' : ''} ${gone ? 'bath-gone' : ''}`, 'aria-label': id === 'mine' ? 'My tub' : id === 'all' ? 'All tubs' : players.find((p) => p.id === id)?.name, onclick: () => {
        tab = id;
        update();
      } }, label);
    replace(tabs, button('all', now.others.length > 1 ? 'All' : 'Enemy'),
      ...(now.others.length > 1 ? now.others.map((t) => button(t.id, avatar(players.find((p) => p.id === t.id) ?? { look: 0 }), t.sunk.length === TOYS.length)) : []), button('mine', 'Mine'));
    big.disabled = !now.bigLeft || !aiming();
    big.classList.toggle('bath-on', splash);
    big.textContent = now.bigLeft ? 'Big splash' : 'Splash used';
    fire.disabled = !aiming() || left > 0;
    draw();
    fit();
    tub.resize();
  }

  const point = (e: PointerEvent) => {
    const [x, y] = tub.where(e).map((n) => clamp(Math.floor(n), SIZE - 1));
    const square = y * SIZE + x;
    if (square === finger) return;
    finger = square;
    update();
  };
  tub.sheet.addEventListener('pointerdown', (e) => {
    if (!aiming() || tab === 'mine') return;
    tub.sheet.setPointerCapture(e.pointerId);
    point(e);
  });
  tub.sheet.addEventListener('pointermove', (e) => finger !== undefined && point(e));
  tub.sheet.addEventListener('pointerup', () => {
    if (finger === undefined) return;
    const square = finger;
    finger = undefined;
    if (aims.includes(square)) aims = aims.filter((s) => s !== square);
    else if (free(square)) aims = [...aims, square].slice(-now.shots);
    update();
  });
  tub.sheet.addEventListener('pointercancel', () => {
    finger = undefined;
    update();
  });
  return (state) => {
    now = state.view.data as SeaPhone;
    players = state.players;
    if (now.round !== round) {
      round = now.round;
      aims = [];
      splash = false;
      if (tab !== 'mine' && tab !== 'all' && !alive().some((t) => t.id === tab)) tab = 'all';
    }
    if (!aiming()) finger = undefined;
    clock.set(state.view.timer);
    bar.style.visibility = state.view.timer && !now.done ? '' : 'hidden';
    update();
  };
};

export const bathScreens: Record<string, Screen> = {
  'bath:intro': introScreen,
  'bath:hide': hide,
  'bath:sea': sea,
  'bath:final': recordScreen('Dry yourself, and try again'),
};
