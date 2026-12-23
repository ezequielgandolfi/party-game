import type { Ticket } from '../../games/grandma/chase.ts';
import { isShown } from '../../games/grandma/chase.ts';
import { REASONS } from '../../games/grandma/reasons.ts';
import { DISTRICTS, HEIGHT, stopAt, WIDTH } from '../../games/grandma/town.ts';
import {
  GADGET_INFO, MODES, TRICKS,
  type GrandmaTv, type Leg, type MeetTv, type News, type RecapTv, type Thing, type VolunteerTv,
} from '../../games/grandma/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { dogArt, grandmaFace, grandmaRuns, icon, stopsArt, TINTS, townArt, wayOf } from '../lib/grandma.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { put, walk, type Spot } from './pieces.ts';
import { byId, confetti, statusRow, timerBadge, type Scene } from './scenes.ts';
import './grandma.css';

const tint = (state: TvState, id: string) => TINTS[state.players.findIndex((p) => p.id === id)];
const face = (mood?: Parameters<typeof grandmaFace>[0]) => `<svg viewBox="-60 -68 120 124">${grandmaFace(mood)}</svg>`;
const dogSvg = (barks = false) => `<svg viewBox="-50 -46 114 90">${dogArt(barks)}</svg>`;
const both = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
/** Her wig, on top of whoever plays her. */
const wigged = (el: HTMLElement) => h('div.gma-wigged', {}, el, h('div', { html: `<svg viewBox="-46 -64 92 60"><circle cy="-46" r="15" fill="#d9dce6"/><path d="M-9 -50q9-8 18 0M-8 -42q8 6 16 0" stroke="#a7adbf" stroke-width="3" fill="none"/><path d="M-36 -8q-6-34 36-34t36 34q-16-14-36-14t-36 14z" fill="#d9dce6"/></svg>` }));

const LEGEND = `<g transform="translate(16 580)"><rect width="226" height="122" rx="14" fill="#fffaf0" stroke="#1d1a2f" stroke-width="4"/>
  <path d="M18 26h62" stroke="#e8dcc6" stroke-width="15" stroke-linecap="round"/><path d="M18 26h62" stroke="#7a6a5a" stroke-width="5.5" stroke-dasharray=".1 11" stroke-linecap="round"/>
  <path d="M18 61h62" stroke="${MODES.bus.color}" stroke-width="9" stroke-linecap="round"/><path d="M18 96h62" stroke="${MODES.tram.color}" stroke-width="12" stroke-linecap="round"/><path d="M18 96h62" stroke="#fff" stroke-width="3.2" stroke-dasharray="2 11"/>
  <g font-family="Grandstander" font-weight="800" font-size="27" fill="#1d1a2f"><text x="98" y="36">Walk</text><text x="98" y="71">Bus</text><text x="98" y="106">Tram</text></g></g>`;

function townMap(state: TvState, ids: string[], dog?: number) {
  const marks = h('div.gma-layer');
  const things = h('div.gma-layer');
  const over = h('div.gma-layer');
  const people = h('div.gma-layer');
  const pins = new Map(ids.map((id) => {
    const look = avatar(byId(state, id));
    const el = h('div.gma-pin', { style: `--c:${tint(state, id)}` }, h('div', {}, h('i'), look));
    people.append(el);
    return [id, { el, look }];
  }));
  const pup = h('div.gma-dog', { html: dogSvg() });
  if (dog) people.append(pup);
  const el = h('div.gma-map', { style: `width:${WIDTH}px;height:${HEIGHT}px` },
    h('div.gma-layer', { html: `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}">${townArt()}${LEGEND}</svg>` }), marks,
    h('div.gma-layer', { html: `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}">${stopsArt()}</svg>` }), things, people, over);
  const spot = (n: number, dx = 0, dy = 0): Spot => ({ x: stopAt(n).x + dx, y: stopAt(n).y + dy });
  /** Several people on one stop stand next to each other. */
  const shift = (id: string, all: { id: string; at: number }[]) => {
    const here = all.filter((o) => o.at === all.find((p) => p.id === id)!.at).map((o) => o.id);
    return (here.indexOf(id) - (here.length - 1) / 2) * 46;
  };
  let glowing = '';
  return {
    el, marks, over, pins, pup, spot,
    place(all: { id: string; at: number }[], at?: number) {
      for (const { id, at: n } of all) put(pins.get(id)!.el, spot(n, shift(id, all)));
      if (at) put(pup, spot(at));
    },
    /** Moves everybody at once along the streets. */
    go(news: News & { kind: 'go' }, all: { id: string; at: number }[]) {
      const ms = 1300;
      const slide = (piece: HTMLElement, way: Spot[]) => void walk(piece, way, { ms: ms / Math.max(1, way.length - 1), hop: 0 });
      for (const m of news.moves) {
        const pin = pins.get(m.id)!.el;
        const end = spot(m.to, shift(m.id, all));
        if (m.from === m.to) put(pin, end);
        else if (m.via) slide(pin, [...wayOf(m.from, m.via, 'foot'), ...wayOf(m.via, m.to, 'foot'), end]);
        else slide(pin, [...wayOf(m.from, m.to, m.by as 'foot'), end]);
      }
      if (!news.dog) return;
      const [first, ...rest] = news.dog;
      slide(pup, rest[0] === first ? [spot(first)] : rest.flatMap((n, i) => wayOf(news.dog![i], n, 'foot')));
      if (rest[rest.length - 1] !== first) pup.classList.toggle('left', spot(rest[rest.length - 1]).x < spot(first).x);
    },
    glow(known: number[]) {
      if (String(known) === glowing) return;
      const old = glowing.split(',');
      glowing = String(known);
      replace(marks, ...known.map((n) => h('i', { class: `gma-glow ${old.includes(String(n)) ? '' : 'new'}`, style: `left:${stopAt(n).x}px;top:${stopAt(n).y}px` })));
    },
    lay(list: Thing[]) {
      const key = JSON.stringify(list);
      if (things.dataset.key === key) return;
      things.dataset.key = key;
      replace(things, ...list.map(({ stop, kind, left }) => h('div', { class: `gma-thing ${kind}`, style: `left:${stopAt(stop).x}px;top:${stopAt(stop).y}px`, html: icon(kind) },
        !!left && h('b', {}, String(left)))));
    },
    token(n: number, mood: 'smug' | 'shock' | 'glad', text = '') {
      const el = h('div.gma-token', { class: `gma-token ${stopAt(n).y < 170 ? 'low' : ''}`, style: `left:${stopAt(n).x}px;top:${stopAt(n).y}px` }, h('div', { html: face(mood) }), text && h('b.display', {}, text));
      over.append(el);
      return el;
    },
    clear: () => replace(over),
  };
}

const ticketCard = (t: Ticket | undefined, cls = '') => h('div', { class: `gma-ticket ${cls} ${t ?? 'none'}`, style: t ? `background:${MODES[t].color}` : '', html: t ? icon(t) : '' });

function headline(state: TvState, d: GrandmaTv): [string, string] {
  const name = (id: string) => byId(state, id).name;
  const n = d.news;
  const could = d.known.length === 1 ? `She can only be at ${d.known[0]}.` : `She can be at ${d.known.length} stops. They glow.`;
  if (!n) {
    const shown = isShown(d.turn, d.turns);
    const lead = d.leader ? `${name(d.leader)} leads the dog. ` : '';
    if (d.turn === d.turns) return ['The last turn!', `${lead}Catch her now, or she is free.`];
    if (d.strike) return ['Strike! Grandma can only walk', `${lead}${could}`];
    if (d.turn === 1) return ['She has just left the home', `Everybody: choose a move. Grandma starts at ${d.known[0]}.`];
    return [shown ? 'After this turn, she is seen' : 'Where will she go next?', `${lead}${could}`];
  }
  const relative = (by: string | undefined) => (by ? name(by) : 'Nobody');
  switch (n.kind) {
    case 'ticket': {
      const [a, b] = n.tickets;
      const how = { foot: 'Grandma walked', bus: 'Grandma took the bus', tram: 'Grandma took the tram', black: 'Grandma used a secret ticket' }[a];
      if (b) return ['Grandma moved twice!', `First ${MODES[a].by}, then ${MODES[b].by}. ${could}`];
      return [how, a === 'black' ? 'Nobody knows how she travelled.' : could];
    }
    case 'go': {
      const [first] = n.put;
      if (first) return ['The family moves', `${name(first.id)} leaves ${first.thing === 'block' ? 'a barrier' : 'biscuits'} at ${first.stop}.`];
      return ['The family moves', 'Is she there?'];
    }
    case 'crumbs': return ['She ate the biscuits!', `Grandma was at ${both(n.stops.map(String))}. The plate is empty.`];
    case 'neighbour': return [n.yes ? 'The neighbour says: YES!' : 'The neighbour says: no', `${name(n.id)} called. She is ${n.yes ? '' : 'not '}in ${DISTRICTS[n.district].replace('The', 'the')}.`];
    case 'strike': return ['The drivers go on strike!', `Thanks to ${name(n.id)}, Grandma can only walk next turn.`];
    case 'dog': return n.barks ? ['WOOF! The dog barks', 'She is exactly one stop away from him, on foot.'] : ['The dog sniffs. Nothing', 'She is not next to him.'];
    case 'hush': return n.caught ? ['Wait... who is that?', 'Somebody has seen a handbag.'] : ['She has to show herself', 'Look at the map...'];
    case 'seen':
      if (n.stops.length > 1) return ['A disguise! Which one is she?', `Grandma is at ${n.stops.slice(0, -1).join(', ')} or ${n.stops[n.stops.length - 1]}.`];
      return [`There she is! Stop ${n.stops[0]}`, n.near ? `She was right next to ${name(n.near)}!` : 'Remember it. She will move again.'];
    case 'caught':
      if (n.dog) return ['The dog has found her!', n.by ? `${name(n.by)} sent him to stop ${n.stop}. Good boy.` : `At stop ${n.stop}. Good boy.`];
      return [`${relative(n.by)} catches Grandma!`, n.met ? 'They met on the way, going opposite ways.' : `She was at stop ${n.stop}.`];
    case 'free': return ['Grandma is free!', REASONS.find((r) => r.id === d.reason)!.free];
  }
}

const town: Scene = (root, first) => {
  const start = first.view.data as GrandmaTv;
  const clock = timerBadge(root);
  const title = h('div.gma-title.display');
  const why = h('div.gma-why');
  const map = townMap(first, start.family.map((f) => f.id), start.dog);
  const veil = h('div.gma-veil', {}, h('i'));
  map.over.before(veil);
  const turn = h('b');
  const tricks = h('div.gma-tricks');
  const tickets = h('div.gma-tickets');
  const grandma = byId(first, start.grandma);
  const look = avatar(grandma);
  const count = start.family.length + (start.dog ? 1 : 0);
  const rows = new Map(start.family.map(({ id }) => {
    const p = byId(first, id);
    const [gadgets, ready] = [h('div.gma-gadgets'), h('div.gma-ready')];
    const at = h('span');
    return [id, { gadgets, ready, at, shown: '', el: h('div.gma-row', { style: `--c:${tint(first, id)}` }, h('div.gma-look', {}, avatar(p)), h('div.gma-who', {}, h('b', {}, p.name), at), gadgets, ready) }];
  }));
  const kennel = h('span');
  root.append(title, why, map.el,
    h('div.gma-head', {}, h('span', {}, `Round ${start.round} of ${start.rounds}`), turn),
    h('div.gma-side', { 'data-rows': String(count) },
      h('div.gma-her', {}, wigged(look), h('div.gma-who', {}, h('b', {}, grandma.name), h('span', {}, 'is Grandma')), tricks), tickets,
      h('div.gma-family', {}, ...[...rows.values()].map((r) => r.el),
        !!start.dog && h('div.gma-row', { style: '--c:#e8c79a' }, h('div.gma-look.pup', { html: dogSvg() }), h('div.gma-who', {}, h('b', {}, 'The dog'), kennel)))));

  function sweep(known: number[]) {
    const light = veil.firstChild as HTMLElement;
    const stops = (known.length > 1 ? [...known, ...known] : [...known, known[0]]).slice(0, 7).map((n) => ({ transform: `translate(${stopAt(n).x}px, ${stopAt(n).y}px)` }));
    light.getAnimations?.().forEach((a) => a.cancel());
    light.animate(stops, { duration: 1700, easing: 'ease-in-out', fill: 'forwards' });
  }

  function drawNews(d: GrandmaTv, live: boolean) {
    const n = d.news;
    map.clear();
    veil.classList.toggle('on', n?.kind === 'hush');
    map.pup.innerHTML = dogSvg(n?.kind === 'dog' && n.barks);
    map.pup.classList.toggle('barks', n?.kind === 'dog' && n.barks);
    if (n?.kind === 'go' && live) map.go(n, d.family);
    else map.place(d.family, d.dog);
    if (n?.kind === 'ticket' && live) map.over.append(h('div.gma-big', {}, ...n.tickets.map((t) => h('div.gma-stub', {}, ticketCard(t), h('b.display', {}, MODES[t].label)))));
    if (n?.kind === 'hush') sweep(d.known);
    if (n?.kind === 'crumbs') for (const stop of n.stops) map.token(stop, 'glad', 'Yum!');
    if (n?.kind === 'seen') for (const stop of n.stops) map.token(stop, 'smug', n.stops.length > 1 ? '?' : 'Here!');
    if (n?.kind === 'neighbour') map.over.append(h('div.gma-big', {}, h('div.gma-stub', {}, h('div.gma-ticket', { html: icon('neighbour') }), h('b.display', {}, n.yes ? 'Yes!' : 'No'))));
    if (n?.kind === 'strike') map.over.append(h('div.gma-big', {}, h('div.gma-stub', {}, h('div.gma-ticket', { html: icon('strike') }), h('b.display', {}, 'Strike!'))));
    if (n?.kind === 'caught') {
      map.token(n.stop, 'shock');
      map.over.append(h('div.gma-stamp.display', { style: `top:${stopAt(n.stop).y > 330 ? 40 : 440}px` }, 'Caught!'));
      confetti(root, 50);
    }
    if (n?.kind === 'free') {
      const { prop } = REASONS.find((r) => r.id === d.reason)!;
      map.over.append(h('div.gma-free', { html: `<svg viewBox="-170 -410 380 430">${grandmaRuns(prop)}</svg>` }), h('div.gma-stamp.free.display', {}, 'Free!'));
      confetti(root, 50);
    }
    const winner = n?.kind === 'caught' ? n.by : undefined;
    for (const [id, pin] of map.pins) setMood(pin.look, n?.kind === 'caught' ? 'happy' : n?.kind === 'free' ? 'sad' : 'idle'), pin.el.classList.toggle('won', id === winner);
    setMood(look, n?.kind === 'caught' ? 'sad' : n?.kind === 'free' ? 'happy' : 'idle');
  }

  let step = '';
  return (state) => {
    const d = state.view.data as GrandmaTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = [d.turn, d.phase, d.news?.n].join();
    if (key !== step) {
      const live = step !== '';
      step = key;
      const [text, note] = headline(state, d);
      replace(title, text);
      if (live) replay(title, 'fresh');
      replace(why, note);
      replace(turn, `Turn ${d.turn} of ${d.turns}`);
      map.glow(d.known);
      map.lay(d.things);
      drawNews(d, live);
      replace(tricks, ...(Object.keys(TRICKS) as (keyof typeof TRICKS)[]).map((t) => h('div', { class: `gma-trick ${d.tricks[t] ? '' : 'used'}` }, h('i', { html: icon(t) }), h('b', {}, String(d.tricks[t])))));
      replace(tickets, ...Array.from({ length: d.turns }, (_, i) => {
        const past = d.log[i];
        const now = i + 1 === d.turn;
        const seen = past?.seen;
        return h('div', { class: `gma-slot ${now ? 'now' : ''} ${isShown(i + 1, d.turns) ? 'eye' : ''} ${past?.tickets.length === 2 ? 'two' : ''}` },
          ...(past ? past.tickets.map((t) => ticketCard(t, live && now && d.news?.kind === 'ticket' ? 'stamped' : '')) : [h('em', {}, String(i + 1))]),
          seen ? h('b', {}, seen.length > 1 ? '3 places' : `at ${seen[0]}`) : isShown(i + 1, d.turns) && h('b', {}, 'seen'));
      }));
      if (d.dog) replace(kennel, `at ${d.dog}${d.leader && d.phase === 'choose' ? `, with ${byId(state, d.leader).name}` : ''}`);
    }
    for (const f of d.family) {
      const row = rows.get(f.id)!;
      const wanted = JSON.stringify([f, d.phase]);
      row.el.classList.toggle('away', !byId(state, f.id).connected);
      if (row.shown === wanted) continue;
      row.shown = wanted;
      replace(row.at, `at ${f.at}`);
      replace(row.gadgets, ...f.gadgets.map((g) => h('i', { html: icon(g) })));
      replace(row.ready, d.phase !== 'choose' ? '' : f.ready ? 'Ready' : '...');
      row.ready.classList.toggle('on', f.ready && d.phase === 'choose');
    }
  };
};

const meet: Scene = (root, first) => {
  const d = first.view.data as MeetTv;
  const p = byId(first, d.grandma);
  const reason = REASONS.find((r) => r.id === d.reason)!;
  const seen = Array.from({ length: d.setup.turns }, (_, i) => i + 1).filter((t) => isShown(t, d.setup.turns));
  const rows = d.family.map((f, i) => {
    const who = byId(first, f.id);
    return h('div.gma-card', { style: `--c:${tint(first, f.id)};--i:${i}` }, h('div.gma-look', {}, avatar(who)), h('b', {}, who.name),
      ...f.gadgets.map((g) => h('div.gma-tool', {}, h('i', { html: icon(g) }), h('span', {}, h('b', {}, GADGET_INFO[g].label), GADGET_INFO[g].hint))));
  });
  if (d.setup.dog) rows.push(h('div.gma-card', { style: `--c:#e8c79a;--i:${rows.length}` }, h('div.gma-look.pup', { html: dogSvg() }), h('b', {}, 'The dog'),
    h('div.gma-tool', {}, h('span', {}, h('b', {}, 'Runs up to two stops'), 'The family leads him in turns. He barks when she is one stop away.'))));
  root.append(
    h('div.gma-round', {}, `Round ${d.round} of ${d.rounds}`),
    h('h2.gma-name.display', {}, `${p.name} is Grandma!`),
    h('div.gma-wish', {}, 'She has escaped, and wants to get to ', h('b', {}, reason.to), '.'),
    h('div.gma-figure', { html: `<svg viewBox="-170 -410 380 430">${grandmaRuns(reason.prop)}</svg>` }), h('div.gma-sign', {}, wigged(avatar(p, 'happy'))),
    h('div.gma-cards', {}, ...rows),
    h('div.gma-plan', {}, `Catch her within ${d.setup.turns} turns. She is seen after turns ${both(seen.map(String))}.`));
};

const volunteer: Scene = (root, first) => {
  const clock = timerBadge(root);
  const d = first.view.data as VolunteerTv;
  const status = statusRow(first);
  root.append(h('div.gma-round', {}, `Round ${d.round} of ${d.rounds}`), h('h2.gma-asks.display', {}, 'Who wants to be Grandma?'),
    h('div.gma-ask', {}, 'Say yes or no on your phone. If several people say yes, luck decides.'), h('div.gma-idol', { html: face('glad') }), status.row);
  return (state) => {
    clock.set(state.view.timer);
    const { candidates, answered } = state.view.data as VolunteerTv;
    status.update(state, state.players.map((p) => p.id).filter((id) => !candidates.includes(id) || answered.includes(id)));
  };
};

const recap: Scene = (root, first) => {
  const start = first.view.data as RecapTv;
  const name = (id: string) => byId(first, id).name;
  const map = townMap(first, start.family.map((f) => f.id), start.dog);
  const title = h('div.gma-title.display', {}, 'Where was Grandma?');
  const why = h('div.gma-why', {}, 'She started at the home.');
  const NS = 'http://www.w3.org/2000/svg';
  const trail = document.createElementNS(NS, 'svg');
  trail.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT}`);
  const holder = h('div.gma-layer.gma-trail');
  holder.append(trail);
  map.marks.after(holder);
  const notes = h('div.gma-layer');
  map.over.before(notes);
  const her = h('div.gma-walker', { html: face('glad') });
  map.over.append(her);
  put(her, map.spot(start.legs[0]?.from ?? 10));
  const legs = h('div.gma-legs');
  const points = h('div.gma-points');
  const reason = REASONS.find((r) => r.id === start.reason)!;
  root.append(title, why, map.el, h('div.gma-head', {}, h('span', {}, `${name(start.grandma)}'s way`), h('b', {}, start.caught ? 'Caught in the end' : 'Never caught')), legs, points);
  for (const f of start.family) map.pins.get(f.id)!.el.classList.add('faint');
  map.pup.classList.add('faint');
  map.place(start.family, start.dog);

  const story = (leg: Leg) => {
    const what = leg.ticket === 'black' ? `${MODES[leg.mode].by}, in secret,` : MODES[leg.mode].by;
    return `Turn ${leg.turn}: ${what} to ${leg.to}.`;
  };
  function draw(leg: Leg, i: number, live: boolean) {
    const way = wayOf(leg.from, leg.to, leg.mode);
    const d = `M${way.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;
    for (const cls of ['gma-edge', 'gma-line']) {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', cls);
      trail.append(path);
      if (!live) continue;
      const long = path.getTotalLength();
      path.style.strokeDasharray = `${long}`;
      path.animate([{ strokeDashoffset: `${long}` }, { strokeDashoffset: '0' }], { duration: 800, easing: 'ease-in-out' });
    }
    if (live) void walk(her, way, { ms: 800 / (way.length - 1), hop: 0 });
    else put(her, way[way.length - 1]);
    const { x, y } = stopAt(leg.to);
    const visits = start.legs.slice(0, i).filter((l) => l.to === leg.to).length;
    notes.append(h('div.gma-when', { style: `left:${x + 27 - visits * 54}px;top:${y + 27}px` }, String(leg.turn)));
  }

  let shown = -1;
  return (state) => {
    const d = state.view.data as RecapTv;
    if (shown < 0) replace(legs, ...d.legs.map((leg) => h('div.gma-leg', {}, h('em', {}, String(leg.turn)), ticketCard(leg.mode), h('span', {}, `${leg.from} to ${leg.to}`))));
    for (let i = Math.max(0, shown); i < d.shown; i++) draw(d.legs[i], i, shown >= 0);
    if (d.shown !== shown) {
      [...legs.children].forEach((el, i) => {
        el.classList.toggle('on', i < d.shown);
        el.classList.toggle('now', i === d.shown - 1);
      });
      map.over.querySelectorAll('.gma-close').forEach((el) => el.remove());
      const leg = d.legs[d.shown - 1];
      if (leg) {
        const who = leg.near[0] ?? leg.left;
        const spot = stopAt(leg.to);
        replace(why, story(leg), who && ' ', who && h('b', {}, leg.near.length
          ? `${both(leg.near.map(name))} ${leg.near.length > 1 ? 'were' : 'was'} right next to her! +1` : `${name(who)} had just been there!`));
        if (who) map.over.append(h('div.gma-close', { style: `left:${Math.min(WIDTH - 110, Math.max(110, spot.x))}px;top:${spot.y}px;--c:${tint(state, who)}` }, avatar(byId(state, who), 'panic')));
      }
    }
    shown = d.shown;
    if (d.done && !points.firstChild) {
      map.over.querySelectorAll('.gma-close').forEach((el) => el.remove());
      replace(title, d.caught ? (d.caught.dog ? 'The dog found her' : `${name(d.caught.by!)} caught her`) : `She made it to ${reason.to}`);
      title.classList.toggle('long', title.textContent!.length > 30);
      replace(why, d.caught ? `At stop ${d.caught.stop}, on turn ${d.legs[d.legs.length - 1]?.turn ?? 1}.` : reason.free);
      replace(her, h('div', { html: face(d.caught ? 'shock' : 'glad') }));
      replace(points, ...Object.entries(d.points).map(([id, n]) => h('div.gma-gain', { style: `--c:${tint(state, id)}` }, h('div.gma-look', {}, avatar(byId(state, id), n ? 'happy' : 'sad')), h('div', {}, h('b', {}, name(id)), h('b.display', {}, `+${n}`)))));
    }
  };
};

export const grandmaScenes: Record<string, Scene> = {
  'grandma:intro': introScene('Where Is Grandma?', [
    ['Hide', 'One of you is Grandma, and moves in secret. The TV shows only her tickets.'],
    ['Hunt', 'The others are her family. Talk, and guess where she goes. She can be where it glows.'],
    ['Catch', 'End your move on the same stop as Grandma, before the last turn.'],
  ]),
  'grandma:volunteer': volunteer,
  'grandma:meet': meet,
  'grandma:town': town,
  'grandma:recap': recap,
  'grandma:scores': scoresScene('After this round'),
  'grandma:final': finalScene,
};
