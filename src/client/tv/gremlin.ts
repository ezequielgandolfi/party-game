import { GUESTS } from '../../games/gremlin/guests.ts';
import {
  HOURS, ROOM_IDS, ROOMS, type EndTv, type HourView, type NightTv, type Outcome, type RecapTv, type ReportView, type RevealTv, type RolesTv,
  type RoomId, type RoomView, type VoteTv,
} from '../../games/gremlin/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { CRACK, GREMLIN, guestArt, PLAN, PORTER, roomArt } from '../lib/gremlin.ts';
import { accuseBoard } from './accuse.ts';
import { introScene } from './common.ts';
import { INK, PAPER, SUN, TOMATO } from './palette.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './gremlin.css';

const names = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

const hills = 'M0 640q180-90 380-40t420-10 400 20 380-30 340 30v500H0z';
const SKY_ART = `<svg viewBox="0 0 1920 1080" aria-hidden="true"><defs><linearGradient id="gremlin-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101936"/><stop offset=".6" stop-color="#34508c"/></linearGradient></defs>
  <path d="M0 0h1920v1080H0z" fill="url(#gremlin-night)"/><g fill="${PAPER}">${Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 397) % 1920}" cy="${(i * 173) % 560}" r="${1.5 + (i % 3)}" opacity="${0.4 + (i % 4) * 0.15}"/>`).join('')}</g>
  <path class="gremlin-moon" d="M1622 60a50 50 0 1 0 40 79 42 42 0 0 1-40-79z" fill="#ffe9a8"/><path d="${hills}" fill="#1d2f57"/></svg>`;
const DAWN_ART = `<svg viewBox="0 0 1920 1080" aria-hidden="true"><defs><linearGradient id="gremlin-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cb8ff"/><stop offset=".6" stop-color="#ffd9a0"/></linearGradient></defs>
  <path d="M0 0h1920v1080H0z" fill="url(#gremlin-dawn)"/><circle class="gremlin-sun" cx="1700" cy="420" r="110" fill="${SUN}"/><path d="${hills}" fill="#5f9c6b"/></svg>`;
const GROUND_ART = `<svg viewBox="0 0 1920 1080" aria-hidden="true"><path d="M0 673h1920v407H0z" fill="#4a3630"/><path d="M0 673h1920v18H0z" fill="#3f6b45"/><g fill="#5c463d">${Array.from({ length: 26 }, (_, i) => `<ellipse cx="${(i * 283) % 1920}" cy="${730 + ((i * 97) % 330)}" rx="${14 + (i % 4) * 7}" ry="${8 + (i % 3) * 4}"/>`).join('')}</g></svg>`;
const LOCK = `<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M10 22V14q0-10 10-10t10 10v8" fill="none" stroke="${INK}" stroke-width="6"/><rect x="4" y="20" width="32" height="24" rx="5" fill="${SUN}" stroke="${INK}" stroke-width="4"/><circle cx="20" cy="31" r="4" fill="${INK}"/></svg>`;
const STAR = (on: boolean) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6l13 30 33 3-25 22 8 33-29-17-29 17 8-33L4 39l33-3z" fill="${on ? SUN : 'rgba(29,26,47,.45)'}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/></svg>`;
const mark = (good: boolean) => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="${good ? '#3fc7a0' : TOMATO}" stroke="${INK}" stroke-width="3"/><path d="${good ? 'M10 21l7 7 13-15' : 'M12 12l16 16M28 12L12 28'}" fill="none" stroke="${PAPER}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** `low` puts the horizon under people who stand in a row. */
const layers = (low = true) => [h('div.gremlin-layer', { class: `gremlin-layer ${low ? 'far' : ''}`, html: SKY_ART }), h('div.gremlin-layer.gremlin-dawn', { html: DAWN_ART }), h('div.gremlin-layer', { class: `gremlin-layer ${low ? 'low' : ''}`, html: GROUND_ART })];

function room({ id }: RoomView) {
  const { x, y, w, h: height } = PLAN[id];
  const cracks = h('span.gremlin-cracks');
  const people = h('div.gremlin-people');
  const el = h('div.gremlin-spot', { 'data-room': id, style: `left:${x}px;top:${y}px;width:${w}px;height:${height}px` },
    h('div.gremlin-pic', { html: roomArt(id) }), h('b.gremlin-name', {}, ROOMS[id].name), cracks, people);
  let shown = '';
  return {
    id, el,
    set(r: RoomView, worse: boolean, focus: boolean, dim: boolean) {
      const before = Number(el.dataset.cracks ?? r.cracks);
      if (before !== r.cracks || cracks.childElementCount !== r.cracks) {
        el.dataset.cracks = String(r.cracks);
        replace(cracks, ...Array.from({ length: r.cracks }, () => h('i', { html: CRACK })));
        if (r.cracks > before) replay(el, 'gremlin-hit');
      }
      el.classList.toggle('worse', worse);
      el.classList.toggle('focus', focus);
      el.classList.toggle('dim', dim);
      const key = `${r.people}/${r.failed}`;
      if (key === shown) return;
      const arrived = !shown.startsWith(`${r.people}/`);
      shown = key;
      const n = r.people ?? 0;
      const size = Math.min(76, (id === 'roof' ? 640 : w - 16) / Math.max(1, n));
      replace(people, ...Array.from({ length: n }, (_, i) => h('div.gremlin-porter', { style: `width:${size}px;animation-delay:${i * 0.12}s`, class: `gremlin-porter ${arrived ? 'in' : ''}` },
        h('i', { html: PORTER }), r.failed !== undefined && h('em', { html: mark(i < n - r.failed) }))));
    },
  };
}

const tally = (l: HourView | undefined) => [h('i', { html: mark(true) }), h('b', {}, l ? String(l.worked) : '-'), h('i', { html: mark(false) }), h('b', {}, l ? String(l.failed) : '-')];

function nightLog(state: TvState, log: HourView[], hour: number, locked?: string) {
  return HOURS.map((name, i) => {
    const inside = log[i] ? log[i].locked : i === hour ? locked : undefined;
    return h('div.gremlin-row', { class: `gremlin-row ${i === hour ? 'now' : i > hour ? 'later' : ''}` }, h('span', {}, name), ...tally(log[i]),
      h('div.gremlin-jail', {}, inside && avatar(byId(state, inside), 'sad'), inside && h('i', { html: LOCK })));
  });
}

function reportCard({ guest, text, fact }: ReportView) {
  const { name, excuse, wrongIn } = GUESTS[guest];
  return h('div.gremlin-report', {}, h('i', { html: guestArt(guest) }),
    h('div', {}, h('p.gremlin-quote', {}, `“${text}”`), h('p.gremlin-fact', {}, `${fact}.`), h('p.gremlin-guest', {}, `${name} ${excuse}. `, h('b', {}, `Wrong 1 time in ${wrongIn}.`))));
}

function headline(state: TvState, d: NightTv): [string, string] {
  const at = d.rooms.find((r) => r.id === d.focus);
  const locked = d.locked && byId(state, d.locked).name;
  switch (d.stage) {
    case 'hour': return [`${HOURS[d.hour]}`, d.hour ? 'More things break' : 'The night begins, and things break'];
    case 'choose': return ['Everybody, pick a room', locked ? `Each crack needs one good repair. ${locked} is locked in the pantry.` : 'In secret, on your phone. Each crack needs one good repair.'];
    case 'work': return ['Repair it!', 'A failed repair makes one more crack'];
    case 'results': {
      if (at?.failed !== undefined) {
        const good = at.people! - at.failed;
        if (!at.failed) return [`${ROOMS[at.id].name}: ${good === 1 ? 'it worked' : good === 2 ? 'both worked' : `all ${good} worked`}`, 'One crack fewer for each good repair'];
        return [`${ROOMS[at.id].name}: ${count(at.failed, 'repair')} failed`, good ? `${count(good, 'repair')} worked. Bad luck, or a gremlin?` : 'Bad luck, or a gremlin?'];
      }
      if (at) return [`${ROOMS[at.id].name}: ${count(at.people!, 'person').replace('persons', 'people')}`, 'Did the repairs work?'];
      if (d.focus === 'empty') return ['Nobody went there', `One more crack: ${names(d.worse.map((id) => ROOMS[id].name))}`];
      if (d.focus === 'pantry') {
        if (d.pantry?.chore === 'listen') return [`${locked} listened`, 'What did they hear at the door? Ask. They may even tell the truth.'];
        return d.pantry?.done ? [`${locked} made soup`, 'The hotel feels better: 1 health'] : [`${locked} burned the soup`, 'Too many potatoes left. No extra health.'];
      }
      if (d.change === undefined) return ['Inspection', 'How many went in, and how many repairs failed?'];
      return d.change ? [`The hotel loses ${-d.change}`, 'One health for every crack that is left'] : ['No damage at all', 'Not a single crack is left'];
    }
    case 'report': return [d.reports.length > 1 ? 'Two guests saw something' : 'A guest saw something', 'Guests make mistakes. They tell you how often.'];
    case 'talk': return ['Who was where?', 'Compare your stories. Tap when you are ready to vote.'];
    case 'morning': return ['5 am. It still stands!', 'But was there a gremlin?'];
    case 'collapse': return ['The hotel collapses!', 'But who did it?'];
  }
}

const night: Scene = (root, first) => {
  const start = first.view.data as NightTv;
  const rooms = start.rooms.map(room);
  const title = h('div.gremlin-title.display');
  const note = h('div.gremlin-note');
  const amount = h('div.gremlin-amount.display');
  const change = h('div.gremlin-change.display');
  const fill = h('i');
  const log = h('div.gremlin-log');
  const members = first.players.map((p) => {
    const face = avatar(p);
    return { id: p.id, face, el: h('div.gremlin-member', {}, face, h('i.gremlin-key', { html: LOCK }), h('b', {}, p.name)) };
  });
  const staff = h('div.gremlin-staff', { 'data-many': members.length > 6 }, ...members.map((m) => m.el));
  const side = h('div.gremlin-reports');
  const big = h('div.gremlin-big');
  const dust = h('div.gremlin-dust', {}, ...Array.from({ length: 9 }, (_, i) => h('i', { style: `left:${i * 135}px;animation-delay:${1.1 + (i % 4) * 0.15}s` })));
  root.append(...layers(false), title, note, h('div.gremlin-panel', {}, h('b', {}, 'Hotel health'), amount, change, h('div.gremlin-bar', {}, fill), log),
    h('div.gremlin-house', {}, ...rooms.map((r) => r.el)), dust, staff, side, big);
  const clock = timerBadge(root);
  let shown = '';
  let reported = '';
  let hurt: number | undefined;
  return (state) => {
    const d = state.view.data as NightTv;
    clock.set(state.view.timer);
    root.classList.toggle('gremlin-timed', Boolean(state.view.timer));
    root.dataset.stage = d.stage;
    const focused = ROOM_IDS.includes(d.focus as RoomId);
    for (const r of rooms) {
      const view = d.rooms.find((v) => v.id === r.id)!;
      r.set(view, d.worse.includes(r.id), d.focus === r.id, focused && d.focus !== r.id);
    }
    const [head, text] = headline(state, d);
    title.textContent = head;
    note.textContent = text;
    amount.textContent = String(d.health);
    fill.style.transform = `scaleX(${d.health / d.most})`;
    fill.className = d.health * 3 < d.most ? 'low' : '';
    if (hurt !== d.change) {
      hurt = d.change;
      change.textContent = hurt ? `${hurt > 0 ? '+' : ''}${hurt}` : '';
      change.classList.toggle('good', (hurt ?? 0) > 0);
      if (hurt) replay(change, 'pop');
      if (hurt && hurt < 0) replay(root, 'gremlin-quake');
    }
    const key = JSON.stringify([d.log, d.locked]);
    if (key !== shown) {
      shown = key;
      replace(log, ...nightLog(state, d.log, d.hour, d.locked));
    }
    const talking = d.stage === 'talk';
    staff.classList.toggle('hidden', talking && d.reports.length > 0);
    const waiting = Boolean(state.view.timer);
    for (const m of members) {
      const isReady = waiting && d.ready.includes(m.id);
      setMood(m.face, d.stage === 'collapse' ? 'panic' : d.stage === 'morning' || isReady ? 'happy' : 'idle');
      m.el.classList.toggle('ready', isReady);
      m.el.classList.toggle('locked', m.id === d.locked);
      m.el.classList.toggle('away', !byId(state, m.id).connected);
    }
    const now = `${talking}${JSON.stringify(d.reports)}`;
    if (now === reported) return;
    reported = now;
    replace(side, ...(talking ? d.reports.map(reportCard) : []));
    replace(big, ...(talking ? [] : d.reports.map(reportCard)));
  };
};

const roles: Scene = (root, first) => {
  const { most } = first.view.data as RolesTv;
  const members = first.players.map((p) => ({ id: p.id, face: avatar(p), name: p.name }));
  root.append(...layers(), h('h2.gremlin-head.display', {}, 'Read your secret staff card'),
    h('div.gremlin-sides', {},
      h('div.gremlin-side-card', {}, h('i', { html: PORTER }), h('div', {}, h('b.display', {}, 'Staff'), 'Keep the hotel standing until 5 am.')),
      h('div.gremlin-side-card', {}, h('i', { html: GREMLIN }), h('div', {}, h('b.display', {}, most > 1 ? '0, 1 or 2 gremlins' : '1 gremlin, or none'), 'Make it collapse, and do not get caught.'))),
    h('div.gremlin-maybe', {}, 'Nobody knows if there really is a gremlin. This hotel also breaks by itself.'),
    h('div.gremlin-crew', {}, ...members.map((m) => h('div', { 'data-id': m.id }, m.face, h('b', {}, m.name)))));
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    const { ready } = state.view.data as RolesTv;
    for (const m of members) {
      setMood(m.face, ready.includes(m.id) ? 'happy' : 'idle');
      (m.face.parentElement as HTMLElement).classList.toggle('ready', ready.includes(m.id));
    }
  };
};

const vote: Scene = (root, first) => {
  const start = first.view.data as VoteTv;
  const last = start.stood !== undefined;
  const title = h('h2.gremlin-head.display');
  const board = accuseBoard(first.players, { nobody: last ? 'No gremlin' : 'Nobody' });
  if (start.stood) root.classList.add('gremlin-day');
  root.append(...layers(), title, h('div.gremlin-strip', {}, ...nightLog(first, start.log, start.hour)), h('div.gremlin-facts', {}, ...start.facts.map((f) => h('div', {}, last && h('b', {}, `${HOURS[f.hour]} `), f.text, h('small', {}, `wrong 1 time in ${f.wrongIn}`)))), h('div.gremlin-court', {}, board.el));
  const clock = timerBadge(root);
  return (state) => {
    const d = state.view.data as VoteTv;
    clock.set(state.view.timer);
    root.classList.toggle('gremlin-timed', Boolean(state.view.timer));
    root.dataset.stage = d.stage;
    board.set(d.board, d.guilty);
    const [top] = d.guilty;
    const who = top && top !== 'nobody' ? byId(state, top).name : undefined;
    title.textContent = d.stage === 'vote' ? (last ? 'Who was the gremlin?' : 'Who goes to the pantry?') : d.stage === 'count' ? 'The votes'
      : last ? (who ? `You accuse ${who}` : top ? 'You say: no gremlin' : 'You cannot agree') : who ? `Locked up: ${who}` : top ? 'The pantry stays empty' : 'A tie. Nobody goes.';
  };
};

const reveal: Scene = (root) => {
  const title = h('h2.gremlin-verdict.display');
  const stage = h('div.gremlin-suspects');
  const note = h('div.gremlin-reason');
  root.append(...layers(), h('div.gremlin-light'), title, stage, note);
  let shown = '';
  return (state) => {
    const d = state.view.data as RevealTv;
    if (d.stage === shown) return;
    shown = d.stage;
    const named = d.accused && d.accused !== 'nobody' ? byId(state, d.accused) : undefined;
    const person = (id: string, evil: boolean) => h('div.gremlin-suspect', { class: `gremlin-suspect ${evil ? 'evil' : ''}` }, evil && h('i', { html: GREMLIN }), avatar(byId(state, id), evil ? 'happy' : d.stage === 'doubt' ? 'panic' : 'sad'), h('b', {}, byId(state, id).name));
    const riddle = (evil?: boolean) => h('div.gremlin-suspect', { class: `gremlin-suspect ${evil ? 'evil' : ''}` }, h('div.gremlin-riddle.display', {}, '?'));
    root.dataset.stage = d.stage;
    if (d.stage === 'doubt') {
      title.textContent = named ? `Is ${named.name} a gremlin?` : d.accused ? 'Was it only bad luck?' : 'You cannot agree...';
      replace(stage, named ? person(named.id, false) : riddle());
      note.textContent = '';
    } else if (d.stage === 'truth') {
      const none = d.accused === 'nobody' && d.right;
      title.textContent = d.right ? (named ? 'Yes! A gremlin!' : 'Right! No gremlin!') : named ? 'No. Honest staff!' : d.accused ? 'Wrong!' : 'So here is the truth';
      replace(stage, named ? person(named.id, Boolean(d.right)) : none ? h('div.gremlin-suspect', {}, h('i.gremlin-honest', { html: PORTER })) : riddle());
      note.textContent = none ? 'All of you are honest. The hotel is simply like this.' : '';
      if (d.right) confetti(root, 50);
    } else {
      const list = d.gremlins ?? [];
      title.textContent = list.length > 1 ? 'The gremlins!' : 'The gremlin!';
      replace(stage, ...list.map((id) => person(id, true)));
      note.textContent = `It was ${names(list.map((id) => byId(state, id).name))}, all night long`;
    }
  };
};

const recap: Scene = (root, first) => {
  const { hours, gremlins } = first.view.data as RecapTv;
  root.append(...layers(), h('h2.gremlin-head.display', {}, gremlins.length ? `What the gremlin${gremlins.length > 1 ? 's' : ''} really did` : 'There was no gremlin'),
    h('div.gremlin-diary', {}, ...hours.map(({ deeds, luck }, i) => h('div.gremlin-page', { style: `--i:${i}` }, h('b.display', {}, HOURS[i]),
      ...deeds.map((d) => h('div.gremlin-deed', { class: `gremlin-deed ${d.bad ? 'bad' : ''}` }, avatar(byId(first, d.by), d.bad ? 'happy' : 'idle'), h('span', {}, d.what))),
      h('div.gremlin-luck', {}, h('strong', {}, luck.length ? 'Honest failures' : 'No honest failures'), ...luck.slice(0, 3).map((l) => h('p', {}, l)), luck.length > 3 && h('p', {}, `and ${luck.length - 3} more`))))));
};

/** What is left of the hotel, in the distance. */
const farHouse = (stands: boolean) => h('div.gremlin-far', { 'data-stage': stands ? 'stands' : 'collapse' }, h('div.gremlin-house', {}, ...ROOM_IDS.map((id) => {
  const { x, y, w, h: height } = PLAN[id];
  return h('div.gremlin-spot', { 'data-room': id, 'data-cracks': stands ? 0 : 3, style: `left:${x}px;top:${y}px;width:${w}px;height:${height}px` }, h('div.gremlin-pic', { html: roomArt(id) }));
})));

const ENDINGS: Record<Outcome, [string, string]> = {
  triumph: ['The staff wins!', 'The hotel stands, and you knew the truth'],
  stands: ['The staff wins!', 'The hotel stands. You accused the wrong one, but who cares.'],
  draw: ['A draw!', 'The hotel is gone, but you found the gremlin'],
  gremlin: ['The gremlin wins!', 'The hotel is gone, and you never knew who did it'],
  ruin: ['The hotel wins!', 'It collapsed all by itself'],
};

const final: Scene = (root, first) => {
  const d = first.view.data as EndTv;
  const [title, text] = ENDINGS[d.outcome];
  if (d.stood) root.classList.add('gremlin-day');
  const won = (gremlin: boolean) => (gremlin ? d.outcome === 'gremlin' : d.stood);
  root.append(...layers(), farHouse(d.stood), h('h2.gremlin-verdict.display', {}, title), h('div.gremlin-ending', {}, text),
    h('div.gremlin-stars', {}, h('div', {}, h('i', { html: STAR(d.stood) }), h('i', { html: STAR(d.stood) }), h('b', {}, 'Hotel stands')),
      h('div', {}, h('i', { html: STAR(d.right) }), h('b', {}, 'Right about the gremlin'))),
    h('div.gremlin-team', { 'data-many': d.places.length > 6 }, ...d.places.map((p) => h('div.gremlin-one', { class: `gremlin-one ${p.gremlin ? 'evil' : ''}` },
      p.gremlin && h('i', { html: GREMLIN }), avatar(byId(first, p.id), won(p.gremlin) ? 'happy' : 'sad'), h('b', {}, byId(first, p.id).name), h('span', {}, p.gremlin ? `Gremlin: ${p.note}` : p.note)))));
  if (d.outcome !== 'ruin' && d.outcome !== 'draw') confetti(root);
};

export const gremlinScenes: Record<string, Scene> = {
  'gremlin:intro': introScene('Gremlin on the Night Shift', [
    ['Repair', 'Every hour, pick a broken room in secret, and fix it.'],
    ['Suspect', 'Some repairs fail. Bad luck, or a gremlin in uniform?'],
    ['Survive', 'Lock up a suspect, and keep the hotel standing until 5 am.'],
  ]),
  'gremlin:roles': roles,
  'gremlin:night': night,
  'gremlin:vote': vote,
  'gremlin:last': vote,
  'gremlin:reveal': reveal,
  'gremlin:recap': recap,
  'gremlin:final': final,
};
