import { centreOf, cutAt, HEIGHT, WIDTH, type Point } from '../../games/slice/cut.ts';
import { GUESS_POINTS, TOPPINGS, type GuessPhone, type SlicePhone } from '../../games/slice/view.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { apart, pieceArt, plateArt, toppingArt } from '../lib/slice.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './slice.css';

const signed = (n: number) => (n < 0 ? `−${-n}` : n ? `+${n}` : '0');
/** Free space around the cake, for the pieces that move apart. */
const EDGE = 14;
const [W, H] = [WIDTH + 2 * EDGE, HEIGHT + 2 * EDGE];

const cake: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const start = first.view.data as SlicePhone;
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const title = h('h2.slice-title');
  const map = mapPicker({ width: W, height: H, art: `<svg viewBox="${-EDGE} ${-EDGE} ${W} ${H}">${plateArt}<g class="slice-pieces"></g><path class="slice-line"/></svg>`, places: [], size: 0, onPick() {} });
  const sheet = map.el.firstElementChild as HTMLElement;
  sheet.classList.add('slice-sheet');
  const line = sheet.querySelector('.slice-line')!;
  const faces = h('div');
  sheet.append(faces);
  const undo = h('button.slice-second', { onclick: () => ctx.act('undo') }, 'Undo');
  const go = h('button.slice-go');
  const buttons = h('div.slice-buttons', {}, undo, go);
  const taste = start.toppings.map((id, i) => ({ id, value: start.taste[i] })).sort((a, b) => b.value - a.value);
  root.append(h('div.slice-body', {}, h('div.slice-cake', {}, title, map.el),
    h('div.slice-side', {}, h('div.slice-tastes', {}, ...taste.map((t) => h('div', { class: `slice-like ${t.value < 0 ? 'slice-hate' : ''}`, title: TOPPINGS[t.id].name }, h('i', { html: toppingArt(t.id) }), h('b', {}, signed(t.value))))), buttons)));
  const fit = fitScreen(root, '.slice-title, .slice-side, .slice-buttons button');

  let now = start;
  let { players } = first;
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? 'Somebody';
  let from: Point | undefined;
  let to: Point | undefined;
  let picked: number | undefined;
  const mayCut = () => now.mine && now.stage === 'cut' && now.pieces.length < now.slices;
  const where = (e: PointerEvent): Point => {
    const box = sheet.getBoundingClientRect();
    return [((e.clientX - box.left) * W) / box.width - EDGE, ((e.clientY - box.top) * H) / box.height - EDGE];
  };
  const drawLine = () => {
    const found = from && to && cutAt(now.pieces.map((p) => p.shape), from, to);
    const ends = found ? found.chord : from && to ? [from, to] : [];
    line.setAttribute('d', ends.length > 1 ? `M${ends[0].join(' ')}L${ends[1].join(' ')}` : '');
    line.setAttribute('class', `slice-line ${found && found.fine ? '' : 'slice-bad'}`);
  };
  sheet.addEventListener('pointerdown', (e) => {
    const at = where(e);
    if (mayCut()) {
      from = at;
      to = undefined;
      sheet.setPointerCapture(e.pointerId);
    } else if (now.mine && now.stage === 'choose') {
      // The nearest free piece, so a thin one is easy to hit as well.
      const far = (i: number) => {
        const [x, y] = centreOf(now.pieces[i].shape);
        return cutAt([now.pieces[i].shape], [at[0] - 20, at[1]], [at[0] + 20, at[1]]) ? 0 : Math.hypot(x - at[0], y - at[1]);
      };
      picked = now.pieces.map((_, i) => i).filter((i) => !now.pieces[i].owner).sort((a, b) => far(a) - far(b))[0];
      update();
    }
  });
  sheet.addEventListener('pointermove', (e) => {
    if (!from) return;
    to = where(e);
    drawLine();
  });
  const release = (send: boolean) => {
    if (send && from && to && mayCut()) ctx.act('cut', [...from, ...to].map((n) => Math.round(n * 10) / 10));
    from = to = undefined;
    drawLine();
  };
  sheet.addEventListener('pointerup', () => release(true));
  sheet.addEventListener('pointercancel', () => release(false));

  let drawn = '';
  function update() {
    const { stage, mine, pieces } = now;
    const left = now.slices - pieces.length;
    const key = `${stage}${pieces.length}`;
    if (key !== drawn) {
      drawn = key;
      sheet.querySelector('.slice-pieces')!.innerHTML = pieces.map((p, i) => {
        const [x, y] = apart(now.cake, p, stage === 'cut' ? 3 : 12);
        return `<g class="slice-piece" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${pieceArt(now.cake, now.toppings, p, `slice-ph-${i}`)}</g>`;
      }).join('');
    }
    if (picked !== undefined && (stage !== 'choose' || !mine || pieces[picked].owner)) picked = undefined;
    sheet.querySelectorAll('.slice-piece').forEach((el, i) => {
      el.classList.toggle('slice-gone', !!pieces[i].owner);
      el.classList.toggle('slice-picked', picked === i);
    });
    replace(faces, ...pieces.map((p, i) => {
      const [x, y] = centreOf(p.shape);
      const at = { style: `left:${(100 * (x + EDGE)) / W}%;top:${(100 * (y + EDGE)) / H}%` };
      if (p.owner) return h('div.slice-face', at, avatar(players.find((q) => q.id === p.owner) ?? { look: 0 }));
      return now.worth && mine && h('b.slice-worth', at, signed(now.worth[i]));
    }));
    const { cutter, active } = now;
    title.textContent = stage === 'eat' ? `Your piece: ${signed(now.gained ?? 0)} points`
      : stage === 'cut' ? (mine ? (left ? `Swipe to cut: ${left} more` : 'One for everybody. Serve it?') : `${name(cutter)} is cutting`)
        : mine ? 'Which piece do you want?' : active ? `${name(active)} is choosing` : 'Good appetite';
    buttons.style.display = mine ? '' : 'none';
    undo.style.display = stage === 'cut' ? '' : 'none';
    (undo as HTMLButtonElement).disabled = pieces.length < 2;
    go.textContent = stage === 'cut' ? 'Serve' : 'Eat it';
    (go as HTMLButtonElement).disabled = stage === 'cut' ? left > 0 : picked === undefined;
    go.onclick = () => (stage === 'cut' ? ctx.act('serve') : ctx.act('take', picked));
    map.resize();
    fit();
  }
  return (state) => {
    now = state.view.data as SlicePhone;
    players = state.players;
    clock.set(state.view.timer);
    bar.style.visibility = state.view.timer ? '' : 'hidden';
    update();
  };
};

const guess: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as GuessPhone;
  const target = first.players.find((p) => p.id === d.target)!.name;
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const title = h('h2.slice-title');
  const list = h('div.slice-list', {}, ...d.toppings.map((id, i) => h('button', { onclick: () => ctx.act('guess', i) }, h('i', { html: toppingArt(id) }), h('span', {}, TOPPINGS[id].name))));
  root.append(h('div.slice-body.slice-guess', {}, title, list));
  const fit = fitScreen(root, '.slice-body, .slice-list button');
  return (state) => {
    const now = state.view.data as GuessPhone;
    clock.set(state.view.timer);
    bar.style.visibility = state.view.timer && now.guess === undefined ? '' : 'hidden';
    title.textContent = now.right === undefined ? `What does ${target} like the most?` : now.guess === now.right ? `Right! +${GUESS_POINTS}` : `${target} likes ${TOPPINGS[now.toppings[now.right]].name}`;
    [...list.children].forEach((el, i) => {
      (el as HTMLButtonElement).disabled = now.guess !== undefined || now.right !== undefined;
      el.className = `${now.guess === i ? 'slice-mine' : ''} ${now.right === i ? 'slice-right' : ''}`;
    });
    fit();
  };
};

export const sliceScreens: Record<string, Screen> = {
  'slice:intro': introScreen,
  'slice:cake': cake,
  'slice:guess': guess,
  'slice:final': recordScreen('Somebody has to sweep up the crumbs.'),
};
