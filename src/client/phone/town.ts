import { build, SIDE, secondCell, TILES, worth, type Turn } from '../../games/town/plan.ts';
import { TURNS, type TownPhone } from '../../games/town/view.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { pairArt, TILE_NAMES, TILE_RULES, tileArt, townArt } from '../lib/town.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './town.css';

const TURNS_OF: Turn[] = [0, 1, 2, 3];

const place: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as TownPhone;
  const { town } = d.me;
  const clock = first.view.timer && timeBar(root);
  let offer = 0;
  let cell: number | undefined;
  let turn: Turn = 0;
  let done = d.me.done;

  const text = h('p.town-line');
  const map = mapPicker({ width: SIDE, height: SIDE, art: '', places: [], size: 0, onPick() {} });
  const sheet = map.el.firstElementChild as HTMLElement;
  const art = sheet.firstElementChild!;
  const pairs = d.offers.map((pair, i) => h('button.town-pick', { 'aria-label': [...pair].map((t) => TILE_NAMES[t as 'r']).join(' and '), html: pairArt(pair), onclick: () => choose(i) }));
  const spin = h('button.town-key', { onclick: () => rotate(1) }, 'Turn') as HTMLButtonElement;
  const send = h('button.town-key.town-send', { onclick: () => ctx.act('build', { offer, cell, turn, round: d.turn }) }, 'Build') as HTMLButtonElement;
  const help = h('div.town-legend', { hidden: true, onclick: () => (help.hidden = true) },
    ...TILES.map((t) => h('div', {}, h('i', { html: tileArt(t) }), h('p', {}, h('b', {}, `${TILE_NAMES[t]}: `), TILE_RULES[t]))));
  const goals = h('div.town-wants', {}, ...d.goals.map((g) => h('p', { class: g.mine ? 'met' : '' }, h('b', {}, String(g.mine ?? g.points[g.by.length ? 1 : 0])), g.text)));
  const panel = h('div.town-panel', {}, text, h('div.town-picks', {}, ...pairs), h('div.town-keys', {}, h('button.town-key.town-ask', { 'aria-label': 'What gives points', onclick: () => (help.hidden = false) }, '?'), spin, send), goals);
  root.append(h('div.town-body', {}, map.el, panel), help);

  const fits = (at: number, t: Turn) => build(town, d.offers[offer], at, t);
  function rotate(by: number) {
    if (cell === undefined || done) return;
    for (let i = by; i < 4 + by; i++) {
      const next = ((turn + i) % 4) as Turn;
      if (!fits(cell, next)) continue;
      turn = next;
      break;
    }
    draw();
  }
  function choose(i: number) {
    if (done) return;
    offer = i;
    draw();
  }
  function draw() {
    const next = cell === undefined ? undefined : fits(cell, turn);
    art.innerHTML = townArt(next ?? town, next && !done ? { ghost: [cell!, secondCell(cell!, turn)!] } : { fresh: done ? d.me.fresh : [] });
    pairs.forEach((el, k) => el.setAttribute('aria-pressed', String(k === offer)));
    const before = worth(town);
    const change = next ? worth(next) - before : 0;
    replace(text, h('b', {}, `Turn ${d.turn} of ${TURNS}`), h('span', {}, done ? 'Built. Now wait.' : next ? `${change < 0 ? '−' : '+'}${Math.abs(change)} points` : 'Tap where to build'));
    send.disabled = done || !next;
    spin.disabled = done || cell === undefined || TURNS_OF.filter((t) => fits(cell!, t)).length < 2;
  }
  sheet.addEventListener('click', (e) => {
    if (done) return;
    const box = sheet.getBoundingClientRect();
    const at = Math.floor(((e.clientX - box.left) / box.width) * SIDE) + SIDE * Math.floor(((e.clientY - box.top) / box.height) * SIDE);
    if (at === cell) return rotate(1);
    if (!TURNS_OF.some((t) => fits(at, t))) return replay(map.el, 'town-no');
    cell = at;
    rotate(0);
  });
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as TownPhone;
    if (now.me.done && !done) {
      done = true;
      d.me.fresh = now.me.fresh;
    }
    draw();
    map.resize();
  };
};

const show: Screen = (root, first) => {
  const { me, goals } = first.view.data as TownPhone;
  root.append(h('h2', {}, `Welcome to ${me.name}`), h('div.town-final', { html: townArt(me.town) }),
    h('p.lead', {}, `${me.worth} for the town, and ${me.goals} for ${goals.filter((g) => g.mine).length} of ${goals.length} goals`));
};

export const townScreens: Record<string, Screen> = {
  'town:intro': introScreen,
  'town:build': place,
  'town:show': show,
  'town:final': recordScreen('Nobody wants to live there'),
};
