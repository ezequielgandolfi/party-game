import type { Weapon } from '../../games/manor/content.ts';
import { canSee, LADDERS, ROOMS, STEPS, wayTo } from '../../games/manor/house.ts';
import {
  ANGEL_GRUDGE, STAFF, TRICKS,
  type CaseTv, type GuestView, type HouseTv, type MotivesTv, type PaperTv, type PlotTv,
} from '../../games/manor/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import {
  ANGEL, BOOM, CLOVER, COUNT, DUST, EYE, EYE_SHUT, findArt, FLOOR_Y, GHOST, HOUSE_H, HOUSE_W, houseArt, HUNTER, ladderX, luckArt, numberOf,
  ROOM_H, ROOM_W, roomArt, roomX, roomY, staffArt, trickArt, weaponArt,
} from '../lib/manor.ts';
import { introScene, podiumScene } from './common.ts';
import { put, walk, type Spot } from './pieces.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './manor.css';

const WALK_MS = 2300;
const GUEST = 80;
const STAFF_W = 84;
const COUNT_W = 98;

const SKY = `<svg viewBox="0 0 1920 1080" aria-hidden="true"><defs><linearGradient id="mnr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#171231"/><stop offset=".8" stop-color="#4b2f57"/><stop offset="1" stop-color="#2a1b36"/></linearGradient></defs>
  <path d="M0 0h1920v1080H0z" fill="url(#mnr-sky)"/><circle cx="1180" cy="66" r="44" fill="#ffe9a8"/><circle cx="1164" cy="56" r="44" fill="#201840"/>
  <g fill="#2c2147" class="manor-clouds"><path d="M-40 90q10-40 60-34 30-40 84-14 50-20 70 20 40 0 40 28zM860 60q10-30 46-26 24-30 66-10 40-14 54 16 30 0 30 20z"/></g>
  <path class="manor-bolt" d="M300 0l-40 62 26 0-46 74 80-92h-30l40-44z" fill="#fff3b8"/>
  <path d="M10 152L120 62h230l40-40h180l40 40h330l56-26h120l130 116z" fill="#241a33"/><path d="M10 152L120 62h230l40-40h180l40 40h330l56-26h120l130 116" fill="none" stroke="#5b4670" stroke-width="6"/>
  <g stroke="#3a2b4e" stroke-width="4"><path d="M96 84h960M72 106h1130M46 128h1180"/></g><path d="M190 70V20h56v50zM1000 50V8h46v36z" fill="#4a3558" stroke="#1d1a2f" stroke-width="5"/><path d="M182 14h72v14h-72zM992 4h62v12h-62z" fill="#6b4f7c"/><circle cx="480" cy="66" r="26" fill="#ffd97a" stroke="#1d1a2f" stroke-width="6"/><path d="M480 40v52M454 66h52" stroke="#1d1a2f" stroke-width="5"/>
  <path d="M0 850q900-24 1920 6v224H0z" fill="#1c2b28"/><path d="M0 900q700-40 1920 10v170H0z" fill="#16211f"/>
  <g fill="#6f7385" stroke="#1d1a2f" stroke-width="5"><path d="M330 986v-52q0-30 32-30t32 30v52zM1100 1010v-60q0-32 34-32t34 32v60zM700 1000v-44h20v-20h18v20h20v14h-20v30z"/></g></svg>`;

const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

interface Piece { el: HTMLElement; room: number; spot: Spot; width: number; height: number }

/** Where each of them stands, so that nobody in a room hides anybody. */
function places(d: HouseTv): Map<string, Spot> {
  const out = new Map<string, Spot>();
  ROOMS.forEach((_, room) => {
    const here = [
      ...d.staff.filter((s) => s.room === room).map((s) => ({ id: s.id as string, w: STAFF_W, h: STAFF_W * 1.89 })),
      ...(d.count === room ? [{ id: 'count', w: COUNT_W, h: COUNT_W * 1.833 }] : []),
      ...d.guests.filter((g) => g.room === room).map((g) => ({ id: g.id, w: GUEST, h: GUEST * 1.05 })),
    ];
    const wide = here.reduce((sum, p) => sum + p.w, 0);
    const space = ROOM_W - 36;
    const squeeze = here.length > 1 ? Math.min(6, (space - wide) / (here.length - 1)) : 0;
    let x = roomX(room) + (ROOM_W - wide - squeeze * (here.length - 1)) / 2;
    for (const p of here) {
      out.set(p.id, { x, y: roomY(room) + FLOOR_Y - p.h });
      x += p.w + squeeze;
    }
  });
  return out;
}

function path(piece: Piece, to: number, spot: Spot): Spot[] {
  const rooms = wayTo(piece.room, to);
  const y = (room: number) => roomY(room) + FLOOR_Y - piece.height;
  const between = rooms.slice(1).flatMap((room, i): Spot[] => {
    const from = rooms[i];
    if (LADDERS.some(([a, b]) => (a === room && b === from) || (b === room && a === from))) {
      const x = roomX(room) + ladderX(room) - piece.width / 2;
      return [{ x, y: y(from) }, { x, y: y(room) }];
    }
    return [{ x: Math.max(roomX(room), roomX(from)) - piece.width / 2, y: y(room) }];
  });
  return [piece.spot, ...between, spot];
}

const house: Scene = (root, first) => {
  const start = first.view.data as HouseTv;
  const board = h('div.manor-house', { style: `width:${HOUSE_W}px;height:${HOUSE_H}px`, html: houseArt() });
  const rooms = ROOMS.map((r, room) => {
    const soon = h('div.manor-soon');
    const el = h('div.manor-room', { style: `left:${roomX(room)}px;top:${roomY(room)}px;width:${ROOM_W}px;height:${ROOM_H}px` },
      h('div.manor-plate', {}, h('b', {}, String(numberOf(room))), r.name), h('div.manor-sign', { html: findArt[r.find] }), soon);
    board.append(el);
    return { el, soon };
  });
  const people = h('div.manor-people');
  const event = h('div.manor-event');
  board.append(people, event);

  const pieces = new Map<string, Piece>();
  const spots = places(start);
  const add = (id: string, el: HTMLElement, room: number, width: number, height: number) => {
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
    people.append(el);
    pieces.set(id, { el, room, spot: spots.get(id)!, width, height });
    put(el, spots.get(id)!);
  };
  for (const s of start.staff) add(s.id, h('div.manor-piece.manor-staff', { html: staffArt[s.id] }), s.room, STAFF_W, STAFF_W * 1.89);
  add('count', h('div.manor-piece.manor-him', { html: COUNT }), start.count, COUNT_W, COUNT_W * 1.833);
  const guests = new Map(start.guests.map((g) => {
    const p = byId(first, g.id);
    const face = avatar(p);
    const eye = h('div.manor-eye');
    const pop = h('div.manor-pop');
    add(g.id, h('div.manor-piece.manor-guest', {}, face, eye, pop), g.room, GUEST, GUEST * 1.05);
    const row = { eye: h('i'), cards: h('b'), grudge: h('b.manor-grudge') };
    const el = h('div.manor-row', {}, avatar(p), h('div.manor-name', {}, p.name), row.eye, row.cards, row.grudge);
    return [g.id, { face, eye, pop, row, el }];
  }));

  const time = h('div.manor-time.display');
  const angels = h('div.manor-angels');
  const title = h('div.manor-title.display');
  const note = h('div.manor-note');
  root.classList.add('manor-scene');
  root.append(h('div.manor-sky', { html: SKY }), board, h('div.manor-panel', {}, h('div.manor-top', {}, time, angels), h('div.manor-news', {}, title, note),
    h('div.manor-rows', { 'data-count': start.guests.length }, h('div.manor-head', {}, h('span', {}, 'seen'), h('span', {}, 'cards'), h('span', {}, 'grudge')), ...[...guests.values()].map((g) => g.el))));
  const clock = timerBadge(root);

  function move(d: HouseTv, live: boolean) {
    const next = places(d);
    const roomOf = (id: string) => (id === 'count' ? d.count : (d.staff.find((s) => s.id === id) ?? d.guests.find((g) => g.id === id))!.room);
    for (const [id, piece] of pieces) {
      const spot = next.get(id)!;
      const to = roomOf(id);
      const far = wayTo(piece.room, to).length - 1;
      if (!live || (piece.spot.x === spot.x && piece.spot.y === spot.y)) put(piece.el, spot);
      else if (far > STEPS) {
        put(piece.el, spot);
        replay(piece.el, 'manor-appear');
      } else {
        const way = path(piece, to, spot);
        const ms = far ? (d.phase === 'stroll' ? 1500 : WALK_MS) : 500;
        void walk(piece.el, way, { ms: ms / (way.length - 1), hop: far ? 12 : 0 });
      }
      piece.room = to;
      piece.spot = spot;
    }
  }

  function news(state: TvState, d: HouseTv): [string, string] {
    const name = (id: string) => byId(state, id).name;
    const where = d.next.map((room) => ROOMS[room].the);
    const near = d.guests.filter((g) => g.room === d.count);
    const meeting = () => {
      if (!near.length) return 'Nobody is with the count.';
      if (near.length > 1) return `${list(near.map((g) => name(g.id)))} are with the count. They can all see each other.`;
      const [g] = near;
      const by = g.seenBy.map((id) => (id in STAFF ? STAFF[id as keyof typeof STAFF] : name(id)));
      return by.length ? `${name(g.id)} is with the count, but ${list(by)} can see it.` : `${name(g.id)} is alone with the count.`;
    };
    if (d.phase === 'move') return ['Choose a room', where.length > 2 ? `The count goes to ${where[0]} first, and then follows the numbers.` : `The count goes to ${where.join(', then ')}.`];
    if (d.phase === 'trick') {
      const { by, trick } = d.trick!;
      return [`${name(by)}: ${TRICKS[trick].name.toLowerCase()}`, TRICKS[trick].text.replace('any room you like', 'any room in the house').replace(/^Go/, `${name(by)} goes`)];
    }
    if (d.phase === 'walk') return ['Everybody walks', d.tea ? 'But the count stays for his tea.' : `The count goes to ${ROOMS[d.count].the}.`];
    if (d.phase === 'search') return ['Everybody searches', near.length ? meeting() : 'Whoever is not seen finds more.'];
    if (d.phase === 'stroll') return ['The count walks on', `He is in ${ROOMS[d.count].the} now. ${meeting()}`];
    return state.view.timer ? [`${name(d.alone!)} is alone with the count`, 'And nobody can see it. Will there be an accident?'] : ['Nothing happened', `${name(d.alone!)} only said good evening.`];
  }

  function draw(state: TvState, d: HouseTv) {
    root.dataset.phase = d.phase;
    root.classList.toggle('manor-dark', d.dark);
    time.textContent = d.time;
    replace(angels, ...Array.from({ length: d.angels }, () => h('i', { html: ANGEL })), h('span', {}, d.angels ? '' : 'No angels left'));
    const [text, why] = news(state, d);
    title.textContent = text;
    title.classList.toggle('long', text.length > 17);
    replace(note, why, d.night > 0 && d.phase === 'move' && h('b', {}, ` It is late: plans are ${d.night} stronger.`));
    rooms.forEach(({ el, soon }, room) => {
      const at = d.phase === 'move' || d.phase === 'trick' ? d.next.indexOf(room) : -1;
      const staff = d.phase === 'move' ? d.staff.filter((s) => s.next === room) : [];
      const spied = d.guests.some((g) => g.room === room && g.seenBy.length);
      el.className = `manor-room ${at === 0 ? 'soon' : ''} ${d.count === room ? 'here' : ''} ${spied ? 'spied' : ''} ${d.phase === 'chance' && !canSee(room, d.count) ? 'off' : ''}`;
      replace(soon, at >= 0 && h('div', {}, h('i.manor-hat'), at ? 'then' : 'next'), ...staff.map((s) => h('div.manor-coming', {}, STAFF[s.id].replace('the ', ''))));
    });
    replace(event, d.trick && h('div', {}, h('i', { html: trickArt[d.trick.trick] }), h('b.display', {}, TRICKS[d.trick.trick].name)));
    for (const g of d.guests) drawGuest(state, d, g);
  }

  function drawGuest(state: TvState, d: HouseTv, g: GuestView) {
    const { face, eye, pop, row, el } = guests.get(g.id)!;
    const seen = g.seenBy.length > 0;
    eye.innerHTML = row.eye.innerHTML = seen ? EYE : EYE_SHUT;
    setMood(face, d.alone === g.id ? 'happy' : 'idle');
    const crowd = d.guests.filter((o) => o.room === g.room).length > 2;
    replace(pop, ...(g.found ? [h('span', {}, `+${g.found}`), !crowd && h('i', { html: findArt[ROOMS[g.room].find] })] : []));
    row.cards.textContent = String(g.cards);
    row.grudge.textContent = g.grudge ? `+${g.grudge}` : '0';
    el.className = `manor-row ${g.ready ? 'ready' : ''} ${d.alone === g.id ? 'now' : ''} ${byId(state, g.id).connected ? '' : 'away'}`;
  }

  let shown = '';
  return (state) => {
    const d = state.view.data as HouseTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = JSON.stringify([d, !!state.view.timer, state.players.map((p) => p.connected)]);
    if (key === shown) return;
    const live = !!shown;
    shown = key;
    move(d, live);
    draw(state, d);
  };
};

const ACTS: Record<Weapon['kind'], string> = { squash: DUST, boom: BOOM, poison: '', zap: BOOM, fall: DUST };

const plot: Scene = (root, first) => {
  const start = first.view.data as PlotTv;
  const villain = byId(first, start.by);
  const { strength, weapon } = start;
  root.classList.add('manor-scene', 'manor-plot');
  root.dataset.act = weapon.kind;
  const title = h('div.manor-plan-by');
  const big = h('div.manor-plan-name.display');
  const note = h('div.manor-plan-note');
  const him = h('div.manor-victim', {}, h('div', { html: COUNT }));
  const face = avatar(villain, 'happy');
  const lucky = h('div.manor-luck');
  const said = h('div.manor-said');
  const fill = h('i');
  const sum = h('b');
  const parts: [string, number][] = [['The weapon', strength.weapon], ['The right room', strength.place], ['Grudge', strength.grudge], ['After midnight', strength.night]];
  const helpers = first.players.filter((p) => p.id !== start.by).map((p) => {
    const mark = h('div.manor-gave');
    const el = h('div.manor-helper', {}, avatar(p), h('span', {}, p.name), mark);
    return { id: p.id, el, mark, face: el.firstChild as HTMLElement };
  });
  root.append(
    h('div.manor-stage', { html: roomArt(start.room) }), h('div.manor-shade'),
    title, big, note,
    h('div.manor-villain', {}, face), him,
    h('div.manor-act', { html: ACTS[weapon.kind] }), h('div.manor-weapon', { html: weaponArt(weapon.id) }),
    h('div.manor-ghost', { html: GHOST }), h('div.manor-angel', { html: ANGEL }), said, lucky,
    h('div.manor-side', {},
      h('div.manor-strength', {}, h('div', {}, h('span', {}, 'Strength'), h('b.display', {}, String(strength.total))),
        h('ul', {}, ...parts.filter(([, n]) => n).map(([label, n], i) => h('li', {}, label, h('b', {}, i || label !== 'The weapon' ? `+${n}` : String(n)))))),
      h('div.manor-meter', {}, h('div.manor-bar', {}, fill), h('div.manor-sum', {}, h('i', { html: CLOVER }), sum)),
      h('div.manor-helpers', { 'data-count': helpers.length }, ...helpers.map((p) => p.el))),
  );
  const clock = timerBadge(root);
  let shown = '';

  return (state) => {
    const d = state.view.data as PlotTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    root.dataset.stage = d.stage;
    root.dataset.result = d.result ?? '';
    const name = villain.name;
    const over = d.result && { saved: 'Saved by luck', angel: 'It worked. Almost.', gone: 'The count is gone' }[d.result];
    title.textContent = d.result === 'gone' ? `${name} did it` : d.result ? `${name} is even angrier now` : `${name} has a plan`;
    big.textContent = over || weapon.name;
    big.classList.toggle('long', (over || weapon.name).length > 20);
    note.textContent = {
      plan: `In ${ROOMS[d.room].the}, where nobody can see it.`,
      luck: `How lucky is the count? The others choose in secret. Together they need ${strength.total}.`,
      flip: 'Let us see how much luck they gave him.',
      result: d.result === 'saved' ? 'He noticed nothing. The grudge grows by 1.' : d.result === 'angel' ? `An angel brought him back, and resigned. The grudge grows by ${ANGEL_GRUDGE}.` : 'No luck, and no angels. Nobody saw anything.',
    }[d.stage];
    fill.style.transform = `scaleX(${Math.min(1, d.total / strength.total)})`;
    sum.textContent = `${d.total} of ${strength.total} luck`;
    if (d.last && lucky.dataset.n !== String(d.last.n)) {
      lucky.dataset.n = String(d.last.n);
      const by = byId(state, d.last.by);
      replace(lucky, h('div', {}, h('i', { html: luckArt[d.last.art] }), h('p', {}, d.last.text), h('div.manor-from', {}, avatar(by), h('b.display', {}, `+${d.last.luck}`))));
      replay(him, 'manor-lucky');
    } else if (!d.last) replace(lucky);
    replace(said, d.remark && h('p', {}, d.remark));
    for (const p of helpers) {
      const gave = d.spent?.find((s) => s.id === p.id)?.luck;
      p.el.className = `manor-helper ${d.decided.includes(p.id) ? 'ready' : ''} ${gave === 0 ? 'lazy' : ''} ${byId(state, p.id).connected ? '' : 'away'}`;
      p.mark.textContent = gave === undefined ? '' : gave ? String(gave) : 'nothing';
      setMood(p.face, gave === undefined ? 'idle' : d.result === 'gone' ? 'panic' : gave ? 'happy' : 'sad');
    }
    setMood(face, d.result === 'saved' ? 'sad' : 'happy');
  };
};

const motives: Scene = (root, first) => {
  const { guests } = first.view.data as MotivesTv;
  root.classList.add('manor-scene', 'manor-motives');
  root.append(h('div.manor-sky', { html: SKY }), h('div.manor-portrait', {}, h('div', { html: COUNT }), h('b', {}, 'The count, 97')),
    h('h2.manor-heading.display', {}, 'Why he has to go'),
    h('div.manor-reasons', { 'data-many': guests.length > 4 }, ...guests.map((g, i) => {
      const p = byId(first, g.id);
      return h('div.manor-reason', { style: `--i:${i}` }, avatar(p), h('div', {}, h('b', {}, p.name), h('p', {}, g.text)));
    })));
};

const suspects: Scene = (root, first) => {
  const { guests } = first.view.data as CaseTv;
  root.classList.add('manor-scene', 'manor-case');
  root.append(h('div.manor-wall'), h('h2.manor-heading.display', {}, 'Where were you all?'),
    h('div.manor-line', { style: `--cols:${guests.length > 4 ? Math.ceil(guests.length / 2) : guests.length}`, 'data-many': guests.length > 4 }, ...guests.map((g, i) => {
      const p = byId(first, g.id);
      return h('div.manor-suspect', { style: `--i:${i}` }, h('p', {}, g.text), avatar(p), h('b', {}, p.name));
    })),
    h('div.manor-hunter', { html: HUNTER }));
};

const paper: Scene = (root, first) => {
  const d = first.view.data as PaperTv;
  const heir = byId(first, d.winner);
  const who = (label: string, s: PaperTv['kindest']) => s && h('div.manor-fact', {}, avatar(byId(first, s.id)), h('div', {}, h('b', {}, label), `${byId(first, s.id).name} gave him ${s.luck || 'no'} luck.`));
  root.classList.add('manor-scene', 'manor-news-scene');
  root.append(h('div.manor-sky', { html: SKY }), h('div.manor-paper', {},
    h('div.manor-mast.display', {}, 'The Morning Shrug'),
    h('div.manor-date', {}, h('span', {}, 'Bad news, twice a day'), h('span', {}, 'Price: one biscuit')),
    h('div.manor-headline.display', { class: `manor-headline display ${d.headline.length > 20 ? 'long' : ''}` }, d.headline),
    h('div.manor-columns', {},
      h('div.manor-photo', {}, h('div', { html: roomArt(d.room) }), h('i', { html: weaponArt(d.weapon.id) }), h('em', { html: GHOST })),
      h('div.manor-story', {},
        h('p', {}, `At ${d.time}, the count (97) met this in ${ROOMS[d.room].the}: ${d.weapon.name.toLowerCase()}. It was accident number ${d.attempts} of the evening.`),
        h('div.manor-fact.heir', {}, avatar(heir, 'happy'), h('div', {}, h('b', {}, `${heir.name} inherits everything`), 'and is "very, very sad".')),
        who('Best friend', d.kindest), who('Worst friend', d.laziest)))));
};

export const manorScenes: Record<string, Scene> = {
  'manor:intro': introScene('Nobody Saw Anything', [
    ['Sneak', 'Follow the count around his house. Search the rooms for weapons and luck.'],
    ['Strike', 'If you are alone with him, and nobody can see you, try your plan.'],
    ['Spoil it', 'The others secretly spend luck to save him. The last plan that works wins.'],
  ]),
  'manor:motives': motives,
  'manor:house': house,
  'manor:plot': plot,
  'manor:case': suspects,
  'manor:paper': paper,
  'manor:final': podiumScene,
};
