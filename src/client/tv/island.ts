import { DEEDS, ITEMS, LOGS, places, WEATHER_NAMES, type IslandTv, type IslandVoteTv, type PersonView, type ShowView, type Spot } from '../../games/island/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { deedArt, itemArt, skyIcon, supplyIcon } from '../lib/island.ts';
import { accuseBoard } from './accuse.ts';
import { introScene, podiumScene } from './common.ts';
import { fly } from './fly.ts';
import { CULT, FAR, FIRE, ISLAND, raft, SEA, WHALE } from './island-art.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './island.css';

/** Where people stand to work: the middle of the front row, on the 1920x1080 stage. */
const SPOTS: Record<Exclude<Spot, 'camp' | 'away'>, [x: number, y: number]> = { fish: [215, 622], water: [1150, 800], wood: [1180, 560], wreck: [790, 520], bed: [170, 800] };

/** The feet of everybody, and how big they are. */
function placeAll(people: PersonView[]) {
  const size = people.length > 6 ? 104 : 126;
  const spots = new Map<string, [x: number, y: number, size: number]>();
  const at = (spot: Spot) => people.filter((p) => p.spot === spot);
  const camp = at('camp');
  const perRow = camp.length > 5 ? Math.ceil(camp.length / 2) : camp.length;
  camp.forEach((p, i) => {
    const row = Math.floor(i / perRow);
    const inRow = row ? camp.length - perRow : perRow;
    spots.set(p.id, [650 + ((i % perRow) - (inRow - 1) / 2) * (camp.length > 4 ? 158 : 190), camp.length > perRow ? 690 + row * 168 : 800, size]);
  });
  at('away').forEach((p, i, all) => spots.set(p.id, [360 + (i - (all.length - 1) / 2) * Math.min(96, 460 / all.length), 326, 70]));
  for (const spot of Object.keys(SPOTS) as (keyof typeof SPOTS)[]) {
    const all = at(spot);
    const [x, y] = SPOTS[spot];
    const columns = spot === 'bed' ? 1 : Math.min(all.length > 6 ? 4 : 3, all.length);
    const half = ((columns - 1) / 2) * 182;
    const middle = Math.min(1340 - half, Math.max(90 + half, x));
    all.forEach((p, i) => {
      const row = Math.floor(i / columns);
      const inRow = Math.min(columns, all.length - row * columns);
      spots.set(p.id, [middle + ((i % columns) - (inRow - 1) / 2) * 182, y - row * 170, size]);
    });
  }
  return spots;
}

function moodOf(p: PersonView, d: IslandTv): Mood {
  if (d.kind === 'snake' && p.bitten) return 'panic';
  if (p.bitten || p.spot === 'bed') return 'sad';
  if (d.stage === 'short') return 'panic';
  return d.kind === 'fishIn' || d.kind === 'waterIn' || d.stage === 'dinner' ? 'happy' : 'idle';
}

function showCard(state: TvState, s: ShowView) {
  const by = s.by && byId(state, s.by);
  return h('div.isl-show', { class: `isl-show ${s.item ? '' : 'plain'}` },
    h('div.isl-show-art', {}, s.item ? itemArt(s.item) : supplyIcon(/water/i.test(s.title) ? 'water' : /fish/i.test(s.title) ? 'food' : 'wood')),
    h('div.isl-show-text', {}, by && h('div.isl-show-by', {}, avatar(by), h('span', {}, by.name)), h('b.display', {}, s.title), h('p', {}, s.text)));
}

const beach: Scene = (root, first) => {
  const clock = timerBadge(root);
  const title = h('h2.isl-title.display');
  const sub = h('p.isl-sub');
  const crowd = h('div.isl-crowd');
  const overlay = h('div.isl-overlay');
  const event = h('div.isl-event');
  const day = h('div.isl-day');
  const track = h('div.isl-track');
  const count = { food: h('b.display'), water: h('b.display') };
  const need = { food: h('small'), water: h('small') };
  const box = {
    food: h('div.isl-box', {}, h('div', {}, supplyIcon('food'), count.food), need.food),
    water: h('div.isl-box', {}, h('div', {}, supplyIcon('water'), count.water), need.water),
  };
  const boat = h('div.isl-boat');
  const seats = h('b.isl-seats');
  const pile = h('div.isl-pile');
  const raftBox = h('div.isl-raft', {}, boat, seats, pile);
  const foot = h('div.isl-foot');
  root.append(h('div.isl-land', { html: ISLAND }), h('div.isl-dark'), h('div.isl-rain'), h('div.isl-fire', { html: FIRE }), crowd, event,
    h('div.isl-head', {}, title, sub), h('div.isl-panel', {}, h('div.isl-sky', {}, day, track), h('div.isl-boxes', {}, box.food, box.water), raftBox, foot), overlay);

  const people = new Map(state0(first).people.map(({ id }) => {
    const p = byId(first, id);
    const look = avatar(p);
    const extra = h('div.isl-extra');
    const name = h('span');
    const el = h('div.isl-person', {}, h('div.isl-body', {}, look), extra, name);
    name.textContent = p.name;
    crowd.append(el);
    return [id, { el, look, extra, shown: '' }] as [string, { el: HTMLElement; look: HTMLElement; extra: HTMLElement; shown: string }];
  }));

  let step = '';
  let shown = -1;
  let before: IslandTv | undefined;
  return (state) => {
    const d = state0(state);
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    root.dataset.weather = d.storm[0] === d.day ? 'storm' : d.weather;
    root.dataset.stage = d.stage;
    root.dataset.kind = d.kind ?? '';

    const key = [d.day, d.stage, d.title].join('|');
    const live = !!before && key !== step;
    if (key !== step) {
      step = key;
      title.textContent = d.title;
      title.classList.toggle('long', d.title.length > 34);
      sub.textContent = d.sub;
      if (live) replay(title, 'fresh');
      replace(event, d.kind === 'deed' && d.deed && h('div', {}, deedArt(d.deed), h('small', {}, DEEDS[d.deed].name)));
    }

    const spots = placeAll(d.people);
    for (const p of d.people) {
      const one = people.get(p.id)!;
      const [x, y, size] = spots.get(p.id)!;
      one.el.style.transform = `translate(${x}px, ${y}px)`;
      one.el.style.setProperty('--size', `${size}px`);
      one.el.style.zIndex = String(Math.round(y / 10));
      one.el.className = `isl-person isl-at-${p.spot} ${p.ready ? 'ready' : ''} ${byId(state, p.id).connected ? '' : 'isl-offline'} ${d.show?.target === p.id ? 'aimed' : ''}`;
      setMood(one.look, moodOf(p, d));
      const signs = JSON.stringify([p.logs, p.bitten, p.hat, p.loud, p.muted, p.ring, p.gear, p.spot === 'bed']);
      if (one.shown !== signs) {
        one.shown = signs;
        replace(one.extra,
          p.logs !== undefined && h('b.isl-load', {}, supplyIcon('wood'), String(p.logs)),
          p.spot === 'bed' && h('b.isl-zzz.display', {}, 'Zzz'),
          p.bitten && h('b.isl-load', {}, 'Ouch'),
          p.muted && h('b.isl-load', {}, 'No vote'),
          p.loud && itemArt('megaphone'), p.hat && itemArt('hat'), p.ring && itemArt('ring'), ...p.gear.map(itemArt));
      }
    }

    replace(day, h('div', {}, h('b.display', {}, `Day ${d.day}`), h('span', {}, d.storm[0] === d.day ? 'Storm' : WEATHER_NAMES[d.weather])), skyIcon(d.storm[0] === d.day ? 'storm' : d.weather),
      d.forecast && h('div.isl-next', {}, h('small', {}, d.forecast.sure ? 'Tomorrow, surely' : 'Tomorrow, maybe'), skyIcon(d.forecast.weather)));
    replace(track, ...Array.from({ length: 8 }, (_, i) => i + 1).map((n) =>
      h('div', { class: `${n < d.day ? 'past' : ''} ${n === d.day ? 'now' : ''} ${n >= d.storm[0] && n <= d.storm[1] ? 'danger' : ''}` }, n >= d.storm[0] && n <= d.storm[1] ? skyIcon('storm') : String(n))),
      h('p', {}, d.storm[0] === d.day ? 'The storm is here' : d.storm[0] === d.storm[1] ? `Storm on day ${d.storm[0]}` : `Storm on day ${d.storm[0]} to ${d.storm[1]}`));

    const inside = d.people.filter((p) => !p.out).length;
    for (const what of ['food', 'water'] as const) {
      count[what].textContent = String(d[what]);
      need[what].textContent = `${what === 'food' ? 'food' : 'water'}, ${inside} a day`;
      box[what].classList.toggle('low', d[what] < inside);
      const more = before ? d[what] - before[what] : 0;
      if (more && live) replay(box[what], more > 0 ? 'up' : 'down');
      const from = d.people.filter((p) => p.spot === (what === 'food' ? 'fish' : 'water')).map((p) => people.get(p.id)!.el);
      if (live && more > 0 && from.length) for (let i = 0; i < Math.min(8, more); i++) setTimeout(() => root.isConnected && void fly(root, h('div.isl-fly', {}, supplyIcon(what)), from[i % from.length], box[what], 800), i * 110);
    }
    if (!before || before.places !== d.places) {
      boat.innerHTML = raft(d.places);
      if (before) replay(raftBox, 'up');
    }
    seats.textContent = `${places(d.places)} for ${inside} ${inside === 1 ? 'person' : 'people'}`;
    replace(pile, ...Array.from({ length: LOGS }, (_, i) => h('i', { class: i < d.logs ? 'on' : '' }, supplyIcon('wood'))));

    replace(foot, d.lack ? h(d.lack.food || d.lack.water || d.lack.place ? 'div.isl-lack' : 'div.isl-enough', {}, d.lack.food || d.lack.water || d.lack.place ? 'Missing: ' : 'Nothing is missing', ...(['food', 'water'] as const).map((w) => d.lack![w] ? h('b', {}, `${d.lack![w]} `, supplyIcon(w)) : false), d.lack.place ? h('b', {}, places(d.lack.place)) : false)
      : d.leave ? h('div', {}, h('b', {}, `${d.leave.yes} of ${d.leave.needed}`), ' votes to leave tonight') : h('div', {}, `${LOGS} logs make 1 place`));

    if ((d.show?.key ?? -1) !== shown) {
      shown = d.show?.key ?? -1;
      replace(overlay, d.show && showCard(state, d.show));
    }
    before = d;
  };
};
const state0 = (state: TvState) => state.view.data as IslandTv;

const vote: Scene = (root, first) => {
  const clock = timerBadge(root);
  const { why } = first.view.data as IslandVoteTv;
  const title = h('h2.isl-title.display');
  const sub = h('p.isl-sub');
  const board = accuseBoard(first.players);
  root.dataset.why = why;
  root.append(h('div.isl-night'), h('div.isl-head', {}, title, sub), h('div.isl-board', {}, board.el));
  return (state) => {
    const d = state.view.data as IslandVoteTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    if (title.textContent !== d.title) {
      const wait = title.textContent && d.board.shown && !d.title.startsWith('The coconut') ? 500 + d.board.suspects.reduce((sum, s) => sum + s.by.length, 0) * 420 : 0;
      const say = () => {
        title.textContent = d.title;
        title.classList.toggle('long', d.title.length > 34);
        sub.textContent = d.sub;
      };
      if (wait) setTimeout(say, wait);
      else say();
    }
    board.set(d.board, d.guilty);
  };
};

const exile: Scene = (root, first) => {
  const d = state0(first);
  const { ids, bag, items } = d.exiled!;
  const things = [...Array.from({ length: bag.food }, () => [supplyIcon('food'), 'Hidden food'] as const), ...Array.from({ length: bag.water }, () => [supplyIcon('water'), 'Hidden water'] as const),
    ...items.map((i) => [itemArt(i), ITEMS[i].name] as const)];
  root.append(h('div.isl-sunset'), h('div.isl-head', {}, h('h2.isl-title.display', { class: `isl-title display ${d.title.length > 34 ? 'long' : ''}` }, d.title), h('p.isl-sub', {}, d.sub)),
    h('div.isl-cult', { html: CULT }), h('p.isl-cult-name', {}, 'The coconut cult'),
    h('div.isl-whale', {}, h('div.isl-riders', {}, ...ids.map((id) => avatar(byId(first, id), 'sad'))), h('div', { html: WHALE })),
    h('div.isl-loot', {}, h('b', {}, 'In the bag'), h('div', {}, ...(things.length ? things.map(([art, name], i) => h('div', { style: `--i:${i}`, class: name.startsWith('Hidden') ? 'hidden-one' : '' }, art, name)) : [h('p', {}, 'Nothing at all. Not even crumbs.')]))));
};

const sail: Scene = (root, first) => {
  const d = state0(first);
  const gone = d.escaped!;
  const stay = first.players.filter((p) => !gone.includes(p.id));
  root.append(h('div.isl-sea', { html: SEA }), h('div.isl-rain'), h('div.isl-head', {}, h('h2.isl-title.display', {}, d.title), h('p.isl-sub', {}, d.sub)),
    h('div.isl-far', { 'data-size': stay.length > 5 ? 'many' : 'few' }, h('div.isl-far-people', {}, ...stay.map((p) => h('div', {}, avatar(p, 'sad'), h('span', {}, p.name)))), h('div', { html: FAR })),
    h('div.isl-away', { 'data-size': gone.length > 5 ? 'many' : 'few', class: gone.length ? 'isl-away' : 'isl-away lost' }, h('div.isl-sailors', {}, ...gone.map((id) => h('div', {}, avatar(byId(first, id), 'happy'), h('span', {}, byId(first, id).name)))),
      h('div.isl-big-raft', { html: raft(0).replace('scale(0.4 1)', 'scale(1 1)') })));
  if (gone.length === first.players.length) confetti(root);
};

const truth: Scene = (root, first) => {
  const d = state0(first);
  const t = d.truth!;
  const rows = t.hid.map((x) => ({ look: avatar(byId(first, x.id), 'sad'), name: byId(first, x.id).name, count: x.count }));
  root.append(h('div.isl-night'), h('div.isl-head', {}, h('h2.isl-title.display', {}, d.title), h('p.isl-sub', {}, d.sub)),
    h('div.isl-sins', { 'data-size': rows.length > 5 ? 'many' : 'few' }, ...rows.map((r, i) => h('div', { style: `--i:${i}` }, r.look, h('b', {}, r.name), h('span', {}, `hid ${r.count}`), h('em', {}, ...Array.from({ length: Math.min(6, r.count) }, () => supplyIcon('food'))))),
      !rows.length && h('p', {}, 'All the bags were clean.')),
    h('div.isl-notes', {}, h('div', {}, h('b', {}, 'The monkey'), h('span', {}, t.monkey ? `really stole ${t.monkey}. The rest was you.` : 'stole nothing at all. It wants an apology.')),
      t.cult.length ? h('div', {}, h('b', {}, 'The coconut cult'), h('div.isl-members', {}, ...t.cult.map((c) => avatar(byId(first, c.id), c.won ? 'happy' : 'sad'))),
        h('span', {}, t.cult[0].won ? 'got its wish: at least half of you did not escape.' : 'is disappointed. Too many of you escaped.')) : false));
};

export const islandScenes: Record<string, Scene> = {
  'island:intro': introScene('Nobody Gets Off This Island', [
    ['Work', 'Fish, fetch water, chop wood, or search the wreck. In secret. You can hide a little.'],
    ['Eat', 'Every evening, 1 food and 1 water each. Not enough? Vote. Somebody has to go.'],
    ['Leave', `${LOGS} logs make a place on the raft. Be on it before the storm.`],
  ]),
  'island:beach': beach,
  'island:vote': vote,
  'island:exile': exile,
  'island:sail': sail,
  'island:truth': truth,
  'island:final': podiumScene,
};
