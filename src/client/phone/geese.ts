import { FIELDS, HIDDEN, type GeesePhone } from '../../games/geese/view.ts';
import { h, replace } from '../lib/dom.ts';
import { fieldGrid, HEART } from '../lib/geese.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './geese.css';

const field: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as GeesePhone;
  const clock = first.view.timer && timeBar(root);
  let now = d;
  let lockedUntil = 0;
  let mode: 'walk' | 'sign' = 'walk';
  const grid = fieldGrid(d.width, d.height, (cell) => {
    if (now.stage !== 'play') return;
    if (mode === 'walk' && (now.cells[cell] !== HIDDEN || lockedUntil > performance.now())) return;
    ctx.act(mode, cell);
  });
  const map = mapPicker({ width: d.width, height: d.height, art: '', places: [], size: 0, onPick() {} });
  map.el.firstElementChild!.append(...grid.cells);
  const info = h('div.geese-info');
  const modes = ([['walk', 'Walk'], ['sign', 'Goose here']] as const).map(([id, text]) => ({ id, el: h('button', { onclick: () => {
    mode = id;
    draw();
  } }, text) }));
  root.append(h('div.geese-body', {}, map.el, h('div.geese-foot', {}, info, h('div.geese-modes', {}, ...modes.map((m) => m.el)))));
  function draw() {
    modes.forEach((m) => m.el.setAttribute('aria-pressed', String(m.id === mode)));
    const wait = lockedUntil > performance.now();
    replace(info, h('span', { html: HEART.repeat(Math.max(0, now.hearts)) }),
      h('span', {}, now.stage === 'cleared' ? 'Across!' : now.stage !== 'play' ? 'Look at the TV' : wait ? 'Ouch. Wait...' : `${now.left} left`), h('span', {}, `Field ${now.round} of ${FIELDS.length}`));
  }
  return (state) => {
    clock?.set(state.view.timer);
    now = state.view.data as GeesePhone;
    if (now.locked) {
      lockedUntil = performance.now() + now.locked;
      setTimeout(() => root.isConnected && draw(), now.locked + 50);
    }
    grid.set(now.cells);
    draw();
    map.resize();
  };
};

export const geeseScreens: Record<string, Screen> = {
  'geese:intro': introScreen,
  'geese:field': field,
  'geese:final': recordScreen('They will remember your face'),
};
