import { MONSTERS, cardOf, monsterOf } from '../../games/rent/content.ts';
import { DEPOSIT, PLACES, RENT, goalFor, type Fling, type PickTv, type RentTv, type TenantView } from '../../games/rent/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import {
  CARD_ART, CLAW_ICON, COIN_ICON, DIE_FACES, FLOWER, HEART_ICON, POINT, TOMATO, icon, monster, setFeel, type Feel,
} from '../lib/rent.ts';
import { story, used } from '../lib/rent-story.ts';
import { tumblingDie } from '../lib/tumble.ts';
import { introScene, podiumScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, confetti, stream, timerBadge, type Scene } from './scenes.ts';
import { CITIZENS, FAR, SKY, STREET, building, BUILDINGS } from './rent-city.ts';
import './rent.css';

const PIECE = 400;
const PIECE_HEIGHT = 415;
const GROUND = 862;
const TUMBLE_MS = 900;
const MOST_FLYING = 20;

interface Spot { x: number; y: number; size: number }

/** Places in the city: the feet of the monster, and its width. */
const CITY: Spot[][] = [[{ x: 960, y: GROUND, size: 400 }], [{ x: 750, y: GROUND, size: 380 }, { x: 1200, y: GROUND, size: 300 }]];
const ROWS = { 1: { height: 520, monster: 250 }, 2: { height: 346, monster: 205 }, 3: { height: 228, monster: 152 } };

/** Panels go around the city: up on the left side, and down on the right one. */
function panelAt(i: number, count: number) {
  const left = Math.ceil(count / 2);
  const rows = left as 1 | 2 | 3;
  const { height, monster: size } = ROWS[rows];
  const row = i < left ? left - 1 - i : i - left + (count % 2);
  const x = i < left ? 30 : 1520;
  const y = 866 - (rows - row) * (height + 9) + 9;
  const feet = rows === 1 ? { x: x + 185, y: y + height - 78 } : rows === 2 ? { x: x + 107, y: y + height - 76 } : { x: x + 86, y: y + height - 10 };
  return { rows, x, y, height, home: { ...feet, size } };
}

const priceTag = (cost: number) => h('div.rt-cost.display', {}, icon(COIN_ICON), String(cost));
const bigCard = (id: string, i = 0) => h('div.rt-card', { style: `--i:${i}` }, h('div.rm-card-art', { html: CARD_ART[id] }), h('b', {}, cardOf(id).name), h('span', {}, cardOf(id).does), priceTag(cardOf(id).cost));

function feelOf(d: RentTv, t: TenantView): Feel {
  const e = d.event;
  if (t.out) return 'out';
  if (d.phase === 'won') return t.id === d.turn ? 'happy' : 'hurt';
  if (!e) return d.asked.includes(t.id) ? 'hurt' : 'idle';
  if ((e.kind === 'hit' || e.kind === 'buy') && (e.changes[t.id]?.health ?? 0) < 0 && t.id !== e.by) return 'hurt';
  if (e.kind === 'leave' && e.who === t.id) return 'hurt';
  if (e.kind === 'stay') return e.who === t.id ? 'attack' : 'idle';
  if (e.by !== t.id) return 'idle';
  if (e.kind === 'roar' || e.kind === 'hit') return 'attack';
  return e.kind === 'nothing' ? 'hurt' : 'happy';
}

const BANG = '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M100 4l18 46 42-28-14 48 50 4-40 30 36 36-50-2 4 52-38-36-28 42-12-50-46 20 22-46-42-20 46-14-24-44 50 16z" fill="#ffc63a"/><path d="M102 48l10 28 26-16-8 28 30 4-26 16 20 22-30-2 2 30-22-22-18 24-6-30-28 10 14-26-26-12 28-8-14-26 30 10z" fill="#fff"/></svg>';
const STARS = h('div.rt-stars', { html: `<svg viewBox="0 0 200 60">${[[20, 34], [100, 12], [180, 34]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0-15l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z" fill="#ffc63a"/>`).join('')}</svg>` });

const city: Scene = (root, first) => {
  const start = first.view.data as RentTv;
  const count = start.tenants.length;
  const spots = CITY[start.places - 1];
  const clock = timerBadge(root);
  const title = h('div.rt-title');
  const note = h('div.rt-note');
  const blocks = BUILDINGS.map((b, i) => h('div.rt-block', { style: `left:${b.x}px;width:${b.w}px;height:${b.h}px`, html: building(i), 'data-stage': '0' }));
  const labels = spots.map((spot, i) => {
    const text = h('span');
    const el = h('div.rt-place', { style: `left:${spot.x}px` }, h('b', {}, i ? 'Suburbs' : 'City'), text);
    return { el, text };
  });
  const tray = h('div.rt-dice');
  const chips = h('div.rt-chips');
  const stall = h('div.rt-stall');
  const shelf = h('div.rt-shelf');
  const effects = h('div.rt-effects');
  const panels = start.tenants.map((t, i) => {
    const at = panelAt(i, count);
    const person = byId(first, t.id);
    const home = h('div.rt-home', {}, '');
    const points = h('b.display');
    const health = h('b.display');
    const coins = h('b.display');
    const heart = h('div.rt-stat.rt-health', {}, icon(HEART_ICON), health);
    const cards = h('div.rt-cards');
    const el = h('div.rt-panel', { 'data-rows': at.rows, style: `left:${at.x}px;top:${at.y}px;height:${at.height}px` },
      h('div.rt-name', {}, avatar(person), h('span', {}, person.name)), home,
      h('div.rt-stats', {}, h('div.rt-stat.rt-points', {}, icon(POINT), points, h('small', {}, `/${start.goal}`)), heart, h('div.rt-stat', {}, icon(COIN_ICON), coins)), cards);
    const body = monster(t.monster);
    const pose = h('div.rt-pose', {}, body);
    const piece = h('div.rt-piece', {}, h('div.rt-shadow'), pose, STARS.cloneNode(true));
    return { id: t.id, at, el, home, points, health, coins, heart, cards, body, pose, piece, spot: undefined as Spot | undefined };
  });
  root.append(h('div.rt-sky', { html: SKY }), h('div.rt-far', { html: FAR }), ...blocks, h('div.rt-street', { html: STREET }),
    h('div.rt-citizens', {}, ...CITIZENS.map((html, i) => h('div.rt-citizen', { style: `--i:${i};top:${868 + ((i * 37) % 64)}px`, class: `rt-citizen ${i % 2 ? 'back' : ''}`, html }))),
    ...labels.map((l) => l.el), ...panels.map((p) => p.el), ...panels.map((p) => p.piece), shelf, tray, chips, stall, effects, h('div.rt-top', {}, title, note));

  let dice: ReturnType<typeof tumblingDie>[] = [];
  let holders: HTMLElement[] = [];
  let throws = start.throws;
  let landed = 0;
  let eventShown: number | undefined;
  let shown = '';
  let latest = first;
  let flying = 0;
  const panelOf = (id: string) => panels.find((p) => p.id === id)!;

  function moveTo(p: (typeof panels)[number], spot: Spot) {
    if (p.spot === spot) return;
    if (p.spot) replay(p.pose, 'walking');
    p.spot = spot;
    p.piece.style.transform = `translate(${spot.x - PIECE / 2}px, ${spot.y - PIECE_HEIGHT}px) scale(${spot.size / PIECE})`;
  }

  function drawDice(d: RentTv) {
    const during = d.phase === 'roll' || d.phase === 'landed' || (d.event && ['points', 'gather', 'nothing', 'roar', 'hit'].includes(d.event.kind));
    tray.classList.toggle('gone', !during);
    if (dice.length !== d.dice.length) {
      dice = d.dice.map(() => tumblingDie(DIE_FACES));
      holders = dice.map((die) => h('div.rt-die', {}, die.el));
      dice.forEach((die, i) => die.set(d.dice[i].face));
      replace(tray, ...holders);
    }
    tray.classList.toggle('rt-blank', !d.rolled);
    if (d.throws !== throws) {
      throws = d.throws;
      landed = Date.now() + TUMBLE_MS;
      dice.forEach((die, i) => (d.moved.includes(i) ? void die.roll(d.dice[i].face, TUMBLE_MS - 200 + (i % 3) * 90) : die.set(d.dice[i].face)));
      setTimeout(() => root.isConnected && drawChips(latest.view.data as RentTv), TUMBLE_MS + 30);
    }
    const shine = used(d);
    holders.forEach((el, i) => {
      el.classList.toggle('kept', d.dice[i].kept && d.phase === 'roll');
      el.classList.toggle('shine', shine.includes(d.dice[i].face));
      el.classList.toggle('dull', shine.length > 0 && !shine.includes(d.dice[i].face));
    });
  }

  function drawChips(d: RentTv) {
    const t = Date.now() < landed ? undefined : d.tally;
    const chip = (html: string, text: string) => h('div.rt-chip', {}, icon(html), text);
    replace(chips, ...(t ? [
      t.points > 0 && chip(POINT, `+${t.points}`), t.heal > 0 && chip(HEART_ICON, `+${t.heal}`), t.coins > 0 && chip(COIN_ICON, `+${t.coins}`),
      t.damage > 0 && t.hits.length > 0 && chip(CLAW_ICON, `${t.damage} damage`), t.enters && h('div.rt-chip', {}, 'Moves in'),
      !t.points && !t.heal && !t.coins && !t.damage && h('div.rt-chip.dim', {}, 'Nothing yet'),
    ] : []));
  }

  function drawShop(d: RentTv) {
    if (d.phase === 'shop') replace(stall, ...d.shop.map(bigCard));
    else if (d.event?.kind === 'buy') replace(stall, h('div.rt-bought', {}, bigCard(d.event.card!)));
    else replace(stall);
    shelf.classList.toggle('gone', d.phase === 'shop');
    replace(shelf, ...d.shop.map((id) => h('div.rt-mini', {}, h('div.rm-card-art', { html: CARD_ART[id] }), priceTag(cardOf(id).cost), h('b', {}, cardOf(id).name))));
  }

  function drawPanel(d: RentTv, t: TenantView, state: TvState) {
    const p = panelOf(t.id);
    const turn = d.turn === t.id || d.asked.includes(t.id);
    p.el.className = `rt-panel ${turn ? 'turn' : ''} ${t.out ? 'out' : ''} ${byId(state, t.id).connected ? '' : 'absent'}`;
    p.points.textContent = String(t.points);
    p.health.textContent = String(t.health);
    p.coins.textContent = String(t.coins);
    p.heart.classList.toggle('low', !t.out && t.health <= 3);
    p.home.textContent = t.place === undefined ? '' : `In ${PLACES[t.place]}`;
    if (p.cards.childElementCount !== t.cards.length || p.cards.dataset.ids !== t.cards.join()) {
      p.cards.dataset.ids = t.cards.join();
      p.cards.classList.toggle('many', t.cards.length > (p.at.rows === 3 ? 4 : 6));
      replace(p.cards, ...t.cards.map((id) => h('div.rm-card-art', { html: CARD_ART[id] })));
    }
    moveTo(p, t.place === undefined ? p.at.home : spots[t.place]);
    p.piece.classList.toggle('inside', t.place !== undefined);
    p.piece.classList.toggle('out', t.out);
    setFeel(p.body, feelOf(d, t));
  }

  /** What changed, on top of each monster. */
  function showChanges(d: RentTv) {
    const e = d.event!;
    replace(effects);
    for (const [id, change] of Object.entries(e.changes)) {
      const p = panelOf(id);
      const { x, y, size } = p.spot!;
      const signed = (n: number) => `${n > 0 ? '+' : ''}${n}`;
      const parts = ([['points', POINT], ['health', HEART_ICON], ['coins', COIN_ICON]] as const).filter(([key]) => change[key])
        .map(([key, html]) => h('div', { class: `rt-change display ${change[key]! < 0 ? 'bad' : ''}` }, signed(change[key]!), icon(html)));
      const hurt = (change.health ?? 0) < 0 && id !== e.by;
      if (hurt) effects.append(h('div.rt-bang', { style: `left:${x}px;top:${y - size * 0.55}px;font-size:${size * 0.9}px`, html: BANG }));
      effects.append(h('div', { class: `rt-changes ${size < 200 ? 'small' : ''}`, style: `left:${x}px;top:${y - size * (parts.length > 2 ? 0.6 : 0.3)}px` }, ...parts));
    }
    if (e.kind === 'hit') {
      const from = panelOf(e.by).spot!;
      const inside = d.tenants.find((t) => t.id === e.by)!.place !== undefined;
      const pose = panelOf(e.by).pose;
      pose.style.setProperty('--lunge', inside ? '0px' : `${from.x < 960 ? 260 : -260}px`);
      replay(pose, inside ? 'stamping' : 'lunging');
      replay(root, 'quake');
    }
    if (e.kind === 'enter' || e.kind === 'out') setTimeout(() => root.isConnected && replay(root, 'quake'), e.kind === 'enter' ? 1000 : 300);
    if (e.kind === 'buy' && cardOf(e.card!).keep) {
      setTimeout(() => {
        const card = stall.querySelector('.rm-card-art');
        if (card) void fly(root, h('div.rt-flying.rm-card-art', { html: CARD_ART[e.card!] }), card, panelOf(e.by).cards, 800);
      }, 1500);
    }
  }

  function drawRuins(d: RentTv) {
    // More players do more damage, and the city has to last until the end.
    const steps = Math.floor(d.ruin / (count + 2));
    blocks.forEach((el, i) => {
      const order = (i * 5) % blocks.length;
      const stage = String((steps > order ? 1 : 0) + (steps > order + blocks.length ? 1 : 0));
      if (el.dataset.stage === stage) return;
      el.dataset.stage = stage;
      replay(el, 'crumbling');
    });
  }

  stream.listener = (raw) => {
    const { kind, by, at } = raw as Fling;
    if (flying >= MOST_FLYING) return;
    flying++;
    const target = panelOf(at);
    const html = kind === 'tomato' ? TOMATO : FLOWER;
    void fly(root, h('div.rt-thrown', { html }), panelOf(by).el, target.body, 650).then(() => {
      const x = 90 + Math.random() * 220;
      const y = kind === 'tomato' ? 90 + Math.random() * 220 : 350 + Math.random() * 40;
      const mark = h('div', { class: `rt-mark ${kind}`, style: `left:${x}px;top:${y}px`, html: kind === 'tomato' ? SPLAT : FLOWER });
      target.pose.append(mark);
      setTimeout(() => {
        mark.remove();
        flying--;
      }, 2600);
    });
  };

  return (state) => {
    latest = state;
    const d = state.view.data as RentTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = JSON.stringify([d, state.players.map((p) => p.connected)]);
    if (key === shown) return;
    shown = key;
    const [big, small] = story(d, (id) => byId(state, id).name);
    title.textContent = big;
    title.classList.toggle('long', big.length > 34);
    note.textContent = small;
    for (const t of d.tenants) drawPanel(d, t, state);
    labels.forEach((label, i) => {
      const free = !d.tenants.some((t) => t.place === i);
      label.el.classList.toggle('free', free);
      label.text.textContent = free ? 'Free: attack!' : `+${RENT[i]} each turn`;
    });
    drawDice(d);
    drawChips(d);
    drawShop(d);
    drawRuins(d);
    root.classList.toggle('panic', d.phase === 'landed' || d.event?.kind === 'roar' || d.event?.kind === 'hit' || d.event?.kind === 'enter');
    if (!d.event) replace(effects);
    else if (d.event.n !== eventShown) showChanges(d);
    eventShown = d.event?.n;
    if (d.phase === 'won' && !root.querySelector('.confetti')) confetti(root, 70);
  };
};

const SPLAT = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6L58 24L74 18L72 34L94 36L77 50L87 62L72 66L75 85L58 76L50 97L42 76L26 82L28 66L7 64L23 50L11 37L28 34L23 13L42 24z" fill="#e0432c" stroke="#e0432c" stroke-width="7" stroke-linejoin="round"/><circle cx="42" cy="46" r="5" fill="#ffd25a"/><circle cx="58" cy="54" r="5" fill="#ffd25a"/><circle cx="50" cy="34" r="4" fill="#ffd25a"/></svg>';

const choose: Scene = (root, first) => {
  const clock = timerBadge(root);
  const cells = MONSTERS.map((m, i) => {
    const body = monster(m.id);
    const owner = h('div.rt-owner');
    return { id: m.id, body, owner, el: h('div.rt-option', { style: `--i:${i}` }, body, h('b', {}, m.name), owner) };
  });
  root.append(h('div.rt-sky', { html: SKY }), h('div.rt-far', { html: FAR }), h('div.rt-top', {}, h('div.rt-title', {}, 'Choose your monster'), h('div.rt-note', {}, 'On your phone. The first one gets it.')),
    h('div.rt-options', {}, ...cells.map((c) => c.el)));
  let shown = '';
  return (state) => {
    clock.set(state.view.timer);
    const { taken } = state.view.data as PickTv;
    if (JSON.stringify(taken) === shown) return;
    shown = JSON.stringify(taken);
    for (const c of cells) {
      const by = taken.find((t) => t.monster === c.id);
      c.el.classList.toggle('taken', !!by);
      setFeel(c.body, by ? 'happy' : 'idle');
      if (by) replace(c.owner, avatar(byId(state, by.id), 'happy'), h('span', {}, byId(state, by.id).name));
      else replace(c.owner, h('i', {}, `Likes: ${monsterOf(c.id).likes.toLowerCase()}`));
    }
  };
};

export const rentScenes: Record<string, Scene> = {
  'rent:intro': (root, first) => introScene('Monster Rent', [
    ['Roll', 'Roll up to 3 times and keep what you like. Three equal numbers are points.'],
    ['Fight', `The city pays rent, but everybody hits whoever is in it. Out of health: -${DEPOSIT} points.`],
    ['Win', `Coins buy power cards. The first with ${goalFor(first.players.length)} points wins.`],
  ])(root, first),
  'rent:pick': choose,
  'rent:city': city,
  'rent:final': podiumScene,
};
