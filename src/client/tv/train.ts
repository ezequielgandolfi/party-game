import { dollars, EVENTS, SLOTS, type BanditView, type LootView, type StepView, type TrainTv } from '../../games/train/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import {
  cactus, cardArt, carriage, COLORS, gloveArt, locomotive, lootArt, mesa, outlaw, pieArt, SHERIFF, sleepers, splatArt, tell,
  tumbleweed, tunnelArt, wheel,
} from '../lib/train.ts';
import { finalScene, introScene } from './common.ts';
import { fly } from './fly.ts';
import { put, walk, type Spot } from './pieces.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './train.css';

const LEFT = 40;
const WIDTH = 1840;
const FLOOR = 606;
const ROOF = 358;
const RACK = 376;
const LOCO = [430, 380, 330, 300];
const SIZE = [122, 112, 100, 90];
const LOOT = 62;
const BOX = 96;

function layout(cars: number) {
  const at = cars - 3;
  const loco = LOCO[at];
  const width = Math.floor((WIDTH - loco) / cars);
  const size = SIZE[at];
  /** Where people and loot can be. In the locomotive, that is the cab. */
  const room = (car: number) => (car >= cars ? { x: LEFT + width * cars + 12, w: loco * 0.62 - 20 } : { x: LEFT + width * car + 14, w: width - 36 });
  const spread = (i: number, count: number, w: number, each: number, gap: number) => {
    const step = count > 1 ? Math.min(each + gap, (w - each) / (count - 1)) : 0;
    return (w - each - step * (count - 1)) / 2 + step * i;
  };
  return {
    loco, width, size, room,
    bandit(b: BanditView, all: BanditView[], loot: LootView[]): Spot {
      const here = all.filter((o) => o.car === b.car && o.roof === b.roof).sort((p, q) => (p.id < q.id ? -1 : 1));
      const { x, w } = room(b.car);
      const taken = loot.filter((l) => l.car === b.car && l.roof === b.roof && (l.roof || l.kind === 'box')).length * (b.roof ? LOOT + 4 : BOX);
      const free = Math.max(Math.min(w, size * (0.4 + here.length * 0.6)), w - taken);
      return { x: x + spread(here.indexOf(b), here.length, free, size, 8), y: (b.roof ? ROOF : FLOOR) - size * 1.05 };
    },
    loot(l: LootView, all: LootView[]): Spot {
      const { x, w } = room(l.car);
      if (l.kind === 'box' && !l.roof) return { x: x + w - BOX, y: FLOOR - BOX };
      const here = all.filter((o) => o.car === l.car && o.roof === l.roof && (o.roof || o.kind !== 'box'));
      const at = here.indexOf(l);
      if (l.roof) {
        const step = Math.min(LOOT + 4, (w - LOOT) / Math.max(1, here.length - 1));
        return { x: x + w - LOOT - step * (here.length - 1 - at), y: ROOF - LOOT };
      }
      const most = Math.floor((w + 4) / (LOOT + 4));
      const row = Math.floor(at / most);
      return { x: x + spread(at % most, Math.min(most, here.length - row * most), w, LOOT, 4), y: RACK + row * 66 };
    },
    sheriff: (car: number): Spot => ({ x: room(car).x + (car >= cars ? 0 : room(car).w / 2 - size * 0.6), y: FLOOR - size * 1.5 }),
  };
}

const landscape = () => h('div.rob-land', {},
  h('div.rob-sun'),
  h('div.rob-layer.rob-far', { html: mesa() }), h('div.rob-layer.rob-mid', { html: cactus() }), h('div.rob-dark'),
  h('div.rob-ground'), h('div.rob-layer.rob-near', { html: sleepers() }));

const table: Scene = (root, first) => {
  const start = first.view.data as TrainTv;
  const { cars } = start;
  const map = layout(cars);
  const clock = timerBadge(root);
  const card = h('div.rob-now');
  const title = h('div.rob-title.display');
  const note = h('div.rob-note');
  const roundTag = h('div.rob-round');
  const board = h('div.rob-board');
  const eventBox = h('div.rob-event');
  const end = LEFT + map.width * cars;

  const wheels: [x: number, radius: number][] = [];
  for (let i = 0; i < cars; i++) for (const f of [0.16, 0.32, 0.68, 0.84]) wheels.push([LEFT + map.width * (i + f), 26]);
  wheels.push([end + map.loco * 0.2, 42], [end + map.loco * 0.47, 42], [end + map.loco * 0.74, 26], [end + map.loco * 0.9, 26]);
  const chimney = end + map.loco * 0.8;
  const trainBox = h('div.rob-train', {},
    ...Array.from({ length: cars }, (_, i) => h('div.rob-car', { style: `left:${LEFT + map.width * i}px`, html: carriage(i, map.width) }, h('b.rob-number', {}, String(i + 1)))),
    h('div.rob-car', { style: `left:${end}px`, html: locomotive(map.loco) }),
    ...wheels.map(([x, r]) => h('div.rob-wheel', { style: `left:${x - r}px;top:${654 - r * 2}px;width:${r * 2}px;height:${r * 2}px`, html: wheel })),
    ...Array.from({ length: 5 }, (_, i) => h('i.rob-steam', { style: `left:${chimney - 26}px;animation-delay:${-i * 0.6}s` })),
  );

  const seats = first.players.map((p) => p.id);
  const pieces = new Map(start.bandits.map(({ id }) => {
    const face = avatar(byId(first, id));
    const body = h('div.rob-body', {}, face, h('div.rob-hat', { html: outlaw(seats.indexOf(id)) }), h('div.rob-splat', { html: splatArt }), h('div.rob-glove', { html: gloveArt }));
    const el = h('div.rob-bandit', { style: `width:${map.size}px;height:${map.size * 1.05}px` }, body);
    trainBox.append(el);
    return [id, { el, body, face, spot: undefined as Spot | undefined }];
  }));
  const sheriff = h('div.rob-sheriff', { style: `width:${map.size * 1.2}px;height:${map.size * 1.5}px`, html: SHERIFF });
  trainBox.append(sheriff);
  let sheriffAt: number | undefined;
  const loot = new Map<number, { el: HTMLElement; spot: Spot }>();

  const panels = new Map(start.bandits.map(({ id }) => {
    const face = avatar(byId(first, id));
    const money = h('b.rob-money.display');
    const extra = h('div.rob-extra');
    const slots = Array.from({ length: SLOTS }, () => h('div.rob-slot'));
    const ready = h('div.rob-ready');
    const el = h('div.rob-panel', {}, h('div.rob-face', {}, face, h('div.rob-hat', { html: outlaw(seats.indexOf(id)) })),
      h('div.rob-who', {}, h('div.rob-name', {}, byId(first, id).name), money, extra), h('div.rob-slots', {}, ...slots), ready);
    return [id, { el, face, money, extra, slots, ready, shown: '' }];
  }));
  root.classList.add('rob-scene');
  root.dataset.count = String(start.bandits.length);
  board.style.setProperty('--n', String(start.bandits.length));
  root.append(landscape(), h('div.rob-sky'), trainBox, card, title, note, roundTag, board, eventBox);

  const nothing = (b: BanditView) => {
    const weed = h('div.rob-weed', { style: `left:${map.room(b.car).x}px;top:${(b.roof ? ROOF : FLOOR) - 70}px;--far:${map.room(b.car).w - 60}px`, html: tumbleweed });
    trainBox.append(weed);
    setTimeout(() => weed.remove(), 1700);
  };

  function act(s: StepView, d: TrainTv) {
    const me = s.id ? pieces.get(s.id) : undefined;
    const mine = d.bandits.find((b) => b.id === s.id);
    const splash = (id: string) => replay(pieces.get(id)!.body, 'rob-hit');
    if (me && /^(grab|bump|wipe|grabNothing|punch|punchNothing|pie|pieMiss)$/.test(s.kind)) {
      me.body.className = 'rob-body';
      replay(me.body, `rob-do-${s.kind.replace('Nothing', '').replace('Miss', '')}`);
    }
    if (s.kind === 'pie') {
      const victim = pieces.get(s.ids![0])!;
      void fly(root, h('div.rob-pie', { html: pieArt }), me!.el, victim.el, 450).then(() => root.isConnected && splash(s.ids![0]));
    }
    if (s.kind === 'caught') s.ids!.forEach((id) => void fly(root, h('div.rob-pie', { html: pieArt }), sheriff, pieces.get(id)!.el, 420).then(() => root.isConnected && splash(id)));
    if (s.kind === 'after' && (s.event === 'angry' || s.event === 'grannies')) s.ids!.forEach(splash);
    if (mine && /Nothing|Miss/.test(s.kind)) nothing(mine);
    if (s.kind === 'event' && (s.event === 'cow' || s.event === 'brake')) replay(trainBox, 'rob-jolt');
  }

  function movePieces(d: TrainTv, live: boolean) {
    const s = d.step;
    for (const b of d.bandits) {
      const p = pieces.get(b.id)!;
      const spot = map.bandit(b, d.bandits, d.loot);
      const from = p.spot;
      p.spot = spot;
      p.el.classList.toggle('rob-messy', b.mess > 0);
      p.el.classList.toggle('rob-active', s?.id === b.id && d.phase === 'play');
      const hit = !!s?.ids?.includes(b.id) && s.kind !== 'bonus';
      setMood(p.face, hit && /^(punch|caught)$/.test(s!.kind) ? 'panic' : hit && s!.kind === 'pie' ? 'sad' : s?.kind === 'grab' && s.id === b.id ? 'happy' : 'idle');
      if (!from || !live) {
        put(p.el, spot);
        continue;
      }
      if (from.x === spot.x && from.y === spot.y) continue;
      const own = s?.id === b.id || hit;
      if (hit && s!.kind === 'punch') {
        replay(p.body, 'rob-flying');
        void walk(p.el, [from, spot], { ms: 900, hop: 70 });
      } else if (own && s!.kind === 'climb') {
        const side = { x: map.room(b.car).x + map.room(b.car).w - map.size + 14, y: from.y };
        void walk(p.el, [from, side, { x: side.x, y: spot.y }, spot], { ms: 300, hop: 0 });
      } else if (own && s!.kind === 'walk') {
        const far = Math.max(1, Math.round(Math.abs(spot.x - from.x) / map.width));
        const path = Array.from({ length: far * 2 + 1 }, (_, i) => ({ x: from.x + ((spot.x - from.x) * i) / (far * 2), y: spot.y }));
        void walk(p.el, path, { ms: b.roof ? 220 : 330, hop: b.roof ? 34 : 14 });
      } else void walk(p.el, [from, spot], { ms: own ? 800 : 350, hop: own && from.y !== spot.y ? 50 : 0 });
    }
    if (sheriffAt === undefined || !live) put(sheriff, map.sheriff(d.sheriff));
    else if (sheriffAt !== d.sheriff) {
      const a = map.sheriff(sheriffAt);
      const b = map.sheriff(d.sheriff);
      void walk(sheriff, Array.from({ length: 5 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 4, y: a.y })), { ms: 260, hop: 16 });
    }
    sheriffAt = d.sheriff;
  }

  function moveLoot(d: TrainTv, live: boolean) {
    const s = d.step;
    for (const [id, l] of loot) {
      if (d.loot.some((o) => o.id === id)) continue;
      loot.delete(id);
      const taker = s?.id && s.kind === 'grab' ? s.id : s?.ids?.find((who) => {
        const b = d.bandits.find((o) => o.id === who)!;
        return Math.abs(l.spot.x - map.room(b.car).x) < map.room(b.car).w;
      });
      if (live && taker) void fly(root, h('div.rob-gone', { html: l.el.querySelector('i')!.innerHTML }), l.el, panels.get(taker)!.money, 850);
      l.el.remove();
    }
    for (const l of d.loot) {
      const spot = map.loot(l, d.loot);
      const old = loot.get(l.id);
      if (old) {
        if (live && (old.spot.x !== spot.x || old.spot.y !== spot.y)) void walk(old.el, [old.spot, spot], { ms: 300, hop: 0 });
        else put(old.el, spot);
        old.spot = spot;
        continue;
      }
      const el = h('div.rob-loot', { class: `rob-loot rob-${l.kind} ${l.roof ? 'high' : ''}` }, h('i', { html: lootArt[l.kind] }), h('b', {}, dollars(l.value)));
      trainBox.append(el);
      loot.set(l.id, { el, spot });
      const dropper = s?.kind === 'punch' ? pieces.get(s.id!) : s?.kind === 'after' && s.event === 'cow' ? pieces.get(d.bandits.find((b) => b.car === l.car && b.roof === l.roof)?.id ?? '') : undefined;
      if (live) void walk(el, [dropper?.spot ?? { x: spot.x, y: spot.y - 170 }, spot], { ms: 700, hop: 60 });
      else put(el, spot);
    }
  }

  function drawPanels(state: TvState, d: TrainTv) {
    d.bandits.forEach((b, i) => {
      const p = panels.get(b.id)!;
      if (board.children[i] !== p.el) board.insertBefore(p.el, board.children[i] ?? null);
      const current = d.now?.id === b.id && d.step?.id === b.id;
      const playing = d.bandits.findIndex((o) => o.id === d.now?.id);
      const hit = !!d.step?.ids?.includes(b.id);
      p.el.className = `rob-panel ${current ? 'now' : ''} ${hit ? (/^(bonus|after)$/.test(d.step!.kind) && !/^(cow|angry|grannies)$/.test(d.step!.event ?? '') ? 'won' : 'hit') : ''} ${byId(state, b.id).connected ? '' : 'away'}`;
      setMood(p.face, d.phase === 'bonus' && hit ? 'happy' : 'idle');
      const key = JSON.stringify([b, d.slots, d.now, d.phase, i, current]);
      if (p.shown === key) return;
      p.shown = key;
      replace(p.money, dollars(b.money));
      replace(p.extra, b.pies > 0 && h('i', { html: pieArt }), b.pies > 0 && String(b.pies));
      p.slots.forEach((el, slot) => {
        const c = b.plan[slot];
        const tunnel = d.slots[slot] === 'tunnel';
        el.className = `rob-slot ${tunnel ? 'tunnel' : ''} ${c && c !== 'hidden' ? 'rob-card' : ''} ${current && d.now!.slot === slot ? 'current' : ''} ${d.phase === 'play' && d.now && (slot < d.now.slot || (slot === d.now.slot && i < playing)) ? 'past' : ''}`;
        el.style.background = c && c !== 'hidden' ? COLORS[c.card] : '';
        if (c && c !== 'hidden') el.innerHTML = cardArt(c);
        else if (tunnel) el.innerHTML = tunnelArt;
        else replace(el, String(slot + 1));
      });
      const waiting = d.phase === 'plan' || d.phase === 'swap';
      p.ready.className = `rob-ready ${b.ready ? 'yes' : ''}`;
      p.ready.hidden = !waiting;
      p.ready.textContent = b.ready ? 'Ready' : d.bandits.length > 4 ? '' : d.phase === 'plan' ? 'Planning' : 'Thinking';
      p.extra.hidden = waiting;
    });
  }

  function headline(state: TvState, d: TrainTv): [string, string] {
    const tunnels = d.slots.map((s, i) => (s === 'tunnel' ? i + 1 : 0)).filter(Boolean);
    if (d.phase === 'plan') return ['Plan your five moves', `Moves ${tunnels.slice(0, -1).join(', ')} and ${tunnels[tunnels.length - 1]} are in a tunnel, so they stay secret. ${byId(state, d.bandits[0].id).name} goes first.`];
    if (d.phase === 'swap') return ['These are the open cards', 'Everybody may swap one card in a tunnel now. Or keep the plan.'];
    return d.step ? tell(d.step, cars, (id) => byId(state, id).name) : ['', ''];
  }

  let shown = '';
  return (state) => {
    const d = state.view.data as TrainTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = `${d.round} ${d.phase} ${d.step?.n}`;
    const live = shown !== '';
    if (key !== shown) {
      shown = key;
      root.dataset.phase = d.phase;
      const s = d.step;
      const [text, why] = headline(state, d);
      replace(title, text);
      replace(note, why);
      title.classList.toggle('long', text.length > 28);
      title.classList.toggle('longer', text.length > 33);
      if (live) replay(title, 'fresh');
      const played = d.phase === 'play' && s?.card;
      root.classList.toggle('with-card', !!played);
      replace(card, played && h('div', { style: `background:${COLORS[played.card]}`, html: cardArt(played) }));
      replace(roundTag, `Round ${d.round} of ${d.rounds}`);
      const at = d.now?.slot ?? (s?.kind === 'slot' ? s.slot : undefined);
      root.classList.toggle('in-tunnel', d.phase === 'play' && at !== undefined && d.slots[at] === 'tunnel');
      const soon = d.phase !== 'event' && d.phase !== 'bonus';
      eventBox.className = `rob-event ${soon ? '' : 'happening'}`;
      eventBox.hidden = d.phase === 'bonus';
      replace(eventBox, h('span', {}, soon ? 'At the end of this round' : 'Now'), h('b', {}, EVENTS[d.event].name), h('p', {}, EVENTS[d.event].text));
      movePieces(d, live);
      moveLoot(d, live);
      if (s && live) act(s, d);
    }
    drawPanels(state, d);
  };
};

export const trainScenes: Record<string, Scene> = {
  'train:intro': introScene('The Worst Train Robbery', [
    ['Plan', 'Everybody secretly puts five cards in order. Moves in a tunnel stay hidden.'],
    ['Rob', 'The plans happen one move at a time. Grab loot, punch it out of others, and throw pies.'],
    ['Run', 'The sheriff throws you onto the roof. After the last round, the most dollars win.'],
  ]),
  'train:train': table,
  'train:final': finalScene,
};
