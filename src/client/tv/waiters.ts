import { CARDS, COLORS, portions, type BotView, type WaitersTv } from '../../games/waiters/view.ts';
import { cellsOf, COLS, MOP, PLACES, ROWS, STEPS, TICK_MS, type Cell, type Move } from '../../games/waiters/world.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { bowl, cardIcon, chassis, floorArt, mopArt, mopFace, puddleArt, screen, tableArt, tileArt } from '../lib/waiters.ts';
import { finalScene, introScene } from './common.ts';
import { fly } from './fly.ts';
import { put, walk } from './pieces.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './waiters.css';

const CELL = 118;
const spot = ([x, y]: Cell) => ({ x: x * CELL, y: y * CELL });
const svg = (art: string) => `<svg viewBox="-53 -53 106 106">${art}</svg>`;

/** The most important thing that just happened, and why. */
function headline(state: TvState, d: WaitersTv): [string, string] {
  const name = (id: string) => (id === MOP ? 'Moppy' : byId(state, id).name);
  const card = `Card ${d.step + 1} of ${STEPS}`;
  if (d.phase === 'plan') return ['Plan four cards, in secret', 'Bring the soup next to the table in your colour.'];
  const moves = d.beat?.moves ?? [];
  const people = moves.filter((m) => m.id !== MOP);
  const find = (test: (m: Move) => unknown) => people.find(test);
  const soup = (id: string) => d.bots.find((b) => b.id === id)!.soup;
  const lost = (id: string) => (soup(id) ? `One portion is gone. ${soup(id)} left in the bowl.` : 'The bowl is empty now. Back to the kitchen!');
  const all = people.filter((m) => m.served);
  if (all.length > 1) return [`${all.length} tables get their soup!`, 'New orders are in. Look for your colour.'];
  if (all.length) {
    const [{ id, served }] = all;
    return [`${name(id)} serves ${portions(served!.points)}!`, `Table ${served!.table} is happy. Table ${d.bots.find((b) => b.id === id)!.table} is next.`];
  }
  const fell = find((m) => m.fell);
  if (fell) return [`${name(fell.id)} falls into the cellar!`, 'Back in the kitchen next round, with new soup.'];
  const pushed = find((m) => m.by && m.path && m.spill) ?? find((m) => m.by && m.path);
  if (pushed) return [`${name(pushed.by!)} pushes ${name(pushed.id)}!`, pushed.spill ? lost(pushed.id) : 'The bowl was empty anyway.'];
  const bump = find((m) => m.bump && m.spill) ?? find((m) => m.bump);
  if (bump) return [`${name(bump.id)} ${bump.slip ? 'slips and crashes' : 'bumps into something'}`, bump.spill ? lost(bump.id) : 'The bowl was empty anyway.'];
  const horn = find((m) => m.card === 'horn');
  if (horn) return [`${name(horn.id)} honks`, 'Nobody is close enough to care.'];
  const dance = find((m) => m.card === 'dance');
  if (dance) return [`${name(dance.id)} dances`, moves.some((m) => m.by === dance.id) ? 'The robots next to it turn around too.' : 'Nobody is close enough to join in.'];
  const slip = find((m) => m.slip);
  if (slip) return [`${name(slip.id)} slips`, 'Whoever stops on a wet floor slides one more space.'];
  if (people.length && people.every((m) => m.filled)) return [`${people.map((m) => name(m.id)).slice(0, 2).join(' and ')} ${people.length > 1 ? 'get' : 'gets'} new soup`, 'The red mats in front of the kitchen fill the bowl.'];
  if (d.beat?.kind === 'floor') return [card, 'Belts carry the robots, and doors turn them.'];
  return [card, 'Whoever is higher in the list moves first.'];
}

const LEGEND: [string, string][] = [
  ['m', 'Fills your bowl'], ['>', 'Moves you 1 space'], ['~', 'Slide 1 more space'], ['r', 'Turns you'], ['O', 'Down to the cellar'],
];
const legend = (place: string[], top: number) => h('div.wt-legend', { style: `top:${top}px` },
  ...LEGEND.filter(([tile]) => place.some((row) => [...(tile === '>' ? '<>^v' : tile)].some((t) => row.includes(t))))
    .map(([tile, text]) => h('div', {}, h('i', { html: tileArt(tile) }), h('span', {}, text))));

interface Piece { el: HTMLElement; body: HTMLElement; face?: HTMLElement; chip: HTMLElement; angle: number; shown: string }

const floor: Scene = (root, first) => {
  const start = first.view.data as WaitersTv;
  const place = PLACES.find((p) => p.id === start.place)!;
  const clock = timerBadge(root);
  const title = h('div.wt-title.display');
  const why = h('div.wt-why');
  const round = h('b');
  const puddles = h('div.wt-layer');
  const people = h('div.wt-layer');
  const tables = [1, 2, 3, 4, 5, 6].map((n) => {
    const { x, y } = spot(cellsOf(place, String(n))[0]);
    return { n, shown: '', el: h('div.wt-table', { style: `left:${x}px;top:${y}px` }) };
  });
  const board = h('div.wt-board', { style: `width:${COLS * CELL}px;height:${ROWS * CELL}px` },
    h('div.wt-layer', { html: `<svg viewBox="0 0 ${COLS * 100} ${ROWS * 100}">${floorArt(place)}</svg>` }), puddles, ...tables.map((t) => t.el), people);

  const pieces = new Map(start.bots.map((b): [string, Piece] => {
    const face = b.id === MOP ? undefined : avatar(byId(first, b.id));
    const body = h('div.wt-body');
    const chip = h('div.wt-chip');
    const el = h('div.wt-bot', { style: `width:${CELL}px;height:${CELL}px` }, h('div.wt-jolt', {}, body,
      h('div.wt-screen', { html: svg(b.id === MOP ? mopFace : screen) }), face), chip);
    people.append(el);
    return [b.id, { el, body, face, chip, angle: b.dir * 90, shown: '' }];
  }));

  const count = start.rows.length;
  const height = [0, 0, 190, 168, 140, 140, 117][count];
  const rows = new Map(start.rows.map(({ id }, seat) => {
    const p = byId(first, id);
    const color = COLORS[start.bots.find((b) => b.id === id)!.seat];
    const [at, soup, points] = [h('b.wt-at.display'), h('div.wt-soup'), h('b.display')];
    const cards = h('div.wt-cards');
    const table = h('span');
    const el = h('div.wt-row', { style: `height:${height - 10}px;--bot:${color}` }, at, h('div.wt-look', {}, avatar(p)),
      h('div.wt-who', {}, h('div.wt-name', {}, p.name), h('div.wt-load', {}, soup, table)), cards,
      h('div.wt-points', {}, points, h('small', {}, `of ${start.goal}`)));
    return [id, { el, at, soup, points, cards, table, shown: '', seat }];
  }));

  const legendTop = 212 + count * height + 12;
  root.append(title, why, board,
    h('div.wt-head', {}, h('span', {}, place.name), round),
    h('div.wt-rows', {}, ...[...rows.values()].map((r) => r.el)));
  if (count < 5) root.append(legend(place.rows, legendTop));

  const pop = (text: string, [x, y]: Cell, cls: string, wait: number) => setTimeout(() => {
    if (!root.isConnected) return;
    const el = h('div.wt-pop.display', { class: `wt-pop display ${cls}`, style: `left:${(x + 0.5) * CELL}px;top:${Math.max(y, 0.5) * CELL}px` }, text);
    board.append(el);
    setTimeout(() => el.remove(), 1500);
  }, wait);

  function draw(b: BotView) {
    const p = pieces.get(b.id)!;
    const wanted = `${b.soup}`;
    if (p.shown === wanted) return;
    p.shown = wanted;
    p.body.innerHTML = svg(b.id === MOP ? mopArt : chassis(b.seat, b.soup));
  }

  function animate(d: WaitersTv, m: Move) {
    const p = pieces.get(m.id)!;
    const b = d.bots.find((bot) => bot.id === m.id)!;
    const path = m.path ?? [[b.x, b.y] as Cell];
    const ms = (path.length - 1) * TICK_MS;
    // Pushed only from the moment that somebody arrives.
    const hit = Math.max(0, path.findIndex(([x, y], i) => i > 0 && (x !== path[0][0] || y !== path[0][1])) - 1) * TICK_MS;
    p.el.classList.remove('gone');
    void walk(p.el, path.map(spot), { ms: TICK_MS, hop: 0 }).then(() => p.el.classList.toggle('gone', !!b.down));
    if (m.fell) setTimeout(() => p.el.classList.add('sink'), Math.max(0, ms - 100));
    if (m.bump) setTimeout(() => replay(p.el, 'bumped'), ms);
    else if (m.by) setTimeout(() => replay(p.el, 'shaken'), hit);
    const when = m.bump ? ms : hit;
    if (m.spill) pop('-1', m.bump ? [b.x, b.y] : path[0], 'bad', when);
    else if (m.card === 'horn') pop('HONK!', [b.x, b.y], 'loud', 0);
    if (m.filled) pop('Soup!', [b.x, b.y], '', 0);
    if (m.served) {
      const { table, points } = m.served;
      const target = tables[table - 1];
      void fly(root, h('div.wt-flying', { html: bowl(points) }), p.el, target.el, 600);
      pop(`+${points}`, cellsOf(place, String(table))[0], 'good', 550);
      replay(target.el, 'glad');
    }
  }

  let step = '';
  return (state) => {
    const d = state.view.data as WaitersTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = [d.phase, d.round, d.step, d.beat?.n].join();
    const fresh = key !== step;
    const live = fresh && step !== '';
    step = key;
    const moves = d.beat?.moves ?? [];

    if (fresh) {
      const [text, note] = headline(state, d);
      if (title.textContent !== text) {
        replace(title, text);
        title.classList.toggle('long', text.length > 25);
        if (live) replay(title, 'fresh');
      }
      replace(why, note);
      replace(round, d.round === d.rounds ? 'The last round' : `Round ${d.round} of ${d.rounds}`);
      const spots = d.puddles.map(([x, y], i) => `${x},${y},${i % 4}`).join(' ');
      if (puddles.dataset.spots !== spots) {
        puddles.dataset.spots = spots;
        replace(puddles, ...d.puddles.map(([x, y], i) => h('div.wt-puddle', {
          class: `wt-puddle ${i === d.puddles.length - 1 && moves.some((m) => m.spill) ? 'new' : ''}`,
          style: `left:${x * CELL}px;top:${y * CELL}px;--turn:${(x * 67 + y * 131) % 360}deg`, html: puddleArt,
        })));
      }
      for (const b of d.bots) {
        const p = pieces.get(b.id)!;
        const m = moves.find((move) => move.id === b.id);
        draw(b);
        const turn = m?.turn ?? 0;
        if (live && turn) p.angle += turn * 90;
        if ((((p.angle / 90) % 4) + 4) % 4 !== b.dir) p.angle = b.dir * 90;
        p.body.style.transform = `rotate(${p.angle}deg)`;
        p.el.classList.remove('sink', 'bumped', 'shaken');
        if (live && m) animate(d, m);
        else {
          put(p.el, spot([b.x, b.y]));
          p.el.classList.toggle('gone', !!b.down);
        }
        if (p.face) setMood(p.face, m?.served || m?.filled ? 'happy' : m?.fell || m?.bump ? 'panic' : m?.by || m?.spill ? 'sad' : 'idle');
        const kind = d.step >= 0 && d.rows.find((r) => r.id === b.id)?.cards[d.step];
        p.chip.innerHTML = kind && !b.down ? cardIcon(kind) : '';
        p.chip.style.background = kind ? CARDS[kind].color : '';
        p.el.classList.toggle('acting', !!m?.card);
      }
    }

    for (const t of tables) {
      const seats = d.bots.filter((b) => b.table === t.n).map((b) => b.seat);
      const wanted = JSON.stringify([seats, d.waits[t.n - 1]]);
      if (t.shown === wanted) continue;
      t.shown = wanted;
      t.el.innerHTML = tableArt(t.n, seats, d.waits[t.n - 1]);
    }

    d.rows.forEach((r, i) => {
      const row = rows.get(r.id)!;
      const b = d.bots.find((bot) => bot.id === r.id)!;
      const m = moves.find((move) => move.id === r.id);
      row.el.style.transform = `translateY(${i * height}px)`;
      row.el.className = `wt-row ${m?.card ? 'acting' : ''} ${m?.served ? 'scored' : ''} ${byId(state, r.id).connected ? '' : 'away'}`;
      replace(row.at, String(i + 1));
      replace(row.points, String(r.points));
      const wanted = JSON.stringify([r.ready, r.cards, b.soup, b.table, b.down, d.phase]);
      if (row.shown === wanted) return;
      const before = row.shown ? (JSON.parse(row.shown)[1] as unknown[]).length : r.cards.length;
      row.shown = wanted;
      replace(row.soup, ...[1, 2, 3].map((n) => h('i', { class: n <= b.soup ? 'on' : '' })));
      replace(row.table, b.down ? 'In the cellar' : b.soup ? `Table ${b.table}` : 'Needs soup');
      if (d.phase === 'plan' && !r.ready) {
        replace(row.cards, h('div.wt-wait', {}, 'Planning...'));
        return;
      }
      replace(row.cards, ...Array.from({ length: STEPS }, (_, at) => {
        const kind = r.cards[at];
        if (kind === undefined) return h('div.wt-card.back', {}, String(at + 1));
        const cls = `wt-card ${at === d.step ? 'active' : 'past'} ${at >= before ? 'flip' : ''}`;
        return kind ? h('div', { class: cls, style: `background:${CARDS[kind].color}`, html: cardIcon(kind) }) : h('div', { class: `${cls} none` }, '-');
      }));
    });
  };
};

export const waitersScenes: Record<string, Scene> = {
  'waiters:intro': introScene('Robot Waiters', [
    ['Plan', 'Choose 4 cards in secret. They move your robot, one after the other.'],
    ['Crash', 'All robots move together. Whoever is pushed or bumps into something spills a portion.'],
    ['Serve', 'Stop next to the table in your colour. Each portion left is a point. Then fetch more soup.'],
  ]),
  'waiters:floor': floor,
  'waiters:final': finalScene,
};
