import type { Weapon } from '../../games/manor/content.ts';
import { across, canSee, inReach, ROOMS } from '../../games/manor/house.ts';
import { BONUS, STAFF, TRICKS, type ManorPhone, type StaffId, type Trick } from '../../games/manor/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar, avatarSvg } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { CLOVER, COUNT, EYE, EYE_SHUT, findArt, HOUSE_H, HOUSE_W, houseArt, ROOM_H, ROOM_W, roomX, roomY, staffArt, trickArt, weaponArt } from '../lib/manor.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './manor.css';

const nameOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)?.name ?? STAFF[id as StaffId];
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const inset = (svg: string, x: number, y: number, w: number, height: number) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${height}" `);
const starts = (text: string) => text[0].toUpperCase() + text.slice(1);

/** The house with everybody in it, and what is there for this player. */
function mapArt(state: PhoneState, d: ManorPhone) {
  const rooms = ROOMS.map((r, room) => {
    const [x, y] = [roomX(room), roomY(room)];
    const text = (dx: number, dy: number, size: number, words: string, fill = '#fff6e0') =>
      `<text x="${x + dx}" y="${y + dy}" font-family="Grandstander" font-weight="800" font-size="${size}" fill="${fill}" text-anchor="middle">${words}</text>`;
    const stop = d.next.indexOf(room);
    const here = [
      ...(d.count === room ? [inset(COUNT, 0, 0, 64, 118)] : []),
      ...d.staff.filter((s) => s.room === room).map((s) => inset(staffArt[s.id], 0, 0, 60, 113)),
      ...d.guests.filter((g) => g.room === room && g.id !== state.me.id).map((g) => inset(avatarSvg(state.players.find((p) => p.id === g.id)!.look), 0, 0, 68, 72)),
      ...(d.room === room ? [inset(avatarSvg(state.me.look), 0, 0, 86, 90)] : []),
    ];
    const step = Math.min(72, 236 / Math.max(1, here.length));
    const people = here.map((art, i) => {
      const height = Number(/height="(\d+)"/.exec(art)![1]);
      return `<g transform="translate(${x + 160 - (step * here.length) / 2 + step * i - 2} ${y + 216 - height})">${art}</g>`;
    }).join('');
    const weapon = d.weapons.find((w) => w.room === room);
    return `<rect x="${x + 10}" y="${y + 6}" width="${ROOM_W - 20}" height="52" fill="#140c22" opacity=".82"/>${text(160, 48, r.name.length > 10 ? 41 : 46, r.name)}
      ${inset(findArt[r.find], x + 14, y + 58, 58, 58)}${weapon ? `<circle cx="${x + 276}" cy="${y + 88}" r="34" fill="#fff6e0" stroke="#1d1a2f" stroke-width="5"/>${inset(weaponArt(weapon.id), x + 250, y + 63, 52, 50)}` : ''}
      ${stop < 0 ? '' : `<rect x="${x + 88}" y="${y + 58}" width="144" height="48" rx="24" fill="#ffc63a"/>${text(160, 95, 40, stop ? 'then' : 'next', '#1d1a2f')}`}${people}
      ${d.room === room ? `<rect x="${x + 10}" y="${y + 4}" width="${ROOM_W - 20}" height="${ROOM_H - 22}" fill="none" stroke="#3fc7a0" stroke-width="12"/>` : ''}`;
  }).join('');
  return houseArt(true).replace(/<\/svg>$/, `${rooms}</svg>`);
}

function foundText(d: ManorPhone) {
  const { found } = d;
  if (!found) return '';
  if (found.luck) return `You found ${found.luck} luck.`;
  if (found.weapons) return `You found: ${found.weapons.join(', ')}.`;
  return `You found: ${found.tricks!.map((t) => TRICKS[t].name).join(', ')}.`;
}

function about(state: PhoneState, d: ManorPhone, room: number, trick?: Trick) {
  const stop = trick === 'tea' ? (room === d.count ? 0 : -1) : d.next.indexOf(room);
  const watch = d.staff.filter((s) => canSee(s.next, room, trick === 'dark')).map((s) => STAFF[s.id]);
  const other = across(room);
  const weapon = d.weapons.find((w) => w.room === room);
  return [
    `Here you find ${{ luck: 'luck', weapon: 'a weapon', trick: 'a trick' }[ROOMS[room].find]}.`,
    stop === 0 ? 'The count will be here.' : stop > 0 ? 'The count comes later.' : '',
    watch.length ? `${starts(list(watch))} will see you.` : '',
    weapon ? `${weapon.name}: +${BONUS} here.` : '',
    other !== undefined && trick !== 'dark' ? `Seen from ${ROOMS[other].the}.` : 'Nobody can look in.',
  ].filter(Boolean).join(' ');
}

const move: Screen = (root, first, ctx) => {
  const start = first.view.data as ManorPhone;
  const clock = timeBar(root);
  let room: number | undefined;
  let trick: Trick | undefined;
  const map = mapPicker({
    width: HOUSE_W, height: HOUSE_H, art: mapArt(first, start), size: 200,
    places: ROOMS.map((r, id) => ({ id, x: roomX(id) + ROOM_W / 2, y: roomY(id) + ROOM_H / 2, label: r.name })),
    onPick(id) {
      room = id as number;
      draw(latest);
    },
  });
  const text = h('p.manor-tell');
  const tricks = h('div.manor-tricks');
  const go = h('button.manor-go', { onclick: () => room !== undefined && ctx.act('go', { room, trick }) }) as HTMLButtonElement;
  root.append(h('div.manor-plan', {}, map.el, h('div.manor-below', {}, pocket(start), text, tricks, go)));
  document.body.classList.add('full');
  const fit = fitScreen(root, '.manor-plan, .manor-below, .manor-tell, .manor-go, .manor-tricks');
  let latest = first;
  let shown = '';

  function draw(state: PhoneState) {
    const d = state.view.data as ManorPhone;
    const sent = d.goal !== undefined;
    if (sent) [room, trick] = [d.goal, d.trick];
    const can = sent ? [] : trick === 'passage' ? ROOMS.map((_, i) => i) : inReach(d.room);
    if (!sent && room !== undefined && !can.includes(room)) room = undefined;
    map.set({ can, picked: room });
    text.textContent = sent ? 'The others are still thinking.' : room !== undefined ? about(state, d, room, trick)
      : trick ? TRICKS[trick].text : foundText(d) || `The count goes to ${list(d.next.map((r) => ROOMS[r].the))}.`;
    replace(tricks, ...[...new Set(d.tricks)].map((t) => h('button', { class: t === trick ? 'chosen' : '', disabled: sent, onclick: () => {
      trick = trick === t ? undefined : t;
      draw(latest);
    } }, h('i', { html: trickArt[t] }), TRICKS[t].name)));
    tricks.hidden = !d.tricks.length;
    go.disabled = sent || room === undefined;
    go.textContent = room === undefined ? 'Tap a room' : sent ? `You go to ${ROOMS[room].the}` : room === d.room ? 'Stay here' : `Go to ${ROOMS[room].the}`;
    fit();
    map.resize();
  }
  return (state) => {
    clock.set(state.view.timer);
    latest = state;
    const key = JSON.stringify(state.view.data);
    if (key === shown) return;
    shown = key;
    draw(state);
  };
};

/** What this player has. */
const pocket = (d: ManorPhone) => h('div.manor-pocket', {},
  h('span', {}, h('i', { html: CLOVER }), String(d.luck)),
  ...d.weapons.map((w) => h('span', {}, h('i', { html: weaponArt(w.id) }), String(w.power))),
  d.grudge > 0 && h('span.manor-sore', {}, `Grudge ${d.grudge}`));

const chance: Screen = (root, first, ctx) => {
  const d = first.view.data as ManorPhone;
  const clock = timeBar(root);
  const strength = (w: Weapon) => w.power + (w.room === d.count ? BONUS : 0) + d.grudge + d.night;
  root.append(h('h2', {}, 'You are alone with the count. Nobody can see you.'),
    h('div.manor-arms', {}, ...[...d.weapons, d.push!].map((w) => h('button', { class: w.room === d.count ? 'right' : '', onclick: () => ctx.act('attempt', w.id) },
      h('i', { html: weaponArt(w.id) }), h('span', {}, w.name, w.room === d.count && h('small', {}, 'the right room')), h('b.display', {}, String(strength(w)))))),
    h('button.manor-leave', { onclick: () => ctx.act('leave') }, 'Not now'));
  document.body.classList.add('full');
  fitScreen(root, '.manor-arms, .manor-arms button');
  return (state) => clock.set(state.view.timer);
};

const luck: Screen = (root, first, ctx) => {
  const start = first.view.data as ManorPhone;
  const plot = start.plot!;
  const clock = timeBar(root);
  let give = 0;
  const number = h('b.display');
  const change = (by: number) => () => {
    give = Math.max(0, Math.min(start.luck, give + by));
    draw();
  };
  const less = h('button', { onclick: change(-1), 'aria-label': 'less' }, '-') as HTMLButtonElement;
  const more = h('button', { onclick: change(1), 'aria-label': 'more' }, '+') as HTMLButtonElement;
  const send = h('button.manor-go', { onclick: () => ctx.act('luck', give) }) as HTMLButtonElement;
  const left = h('p.manor-left');
  const helpers = first.players.length - 1;
  const box = h('div.manor-give', {}, h('div.manor-step', {}, less, h('div', {}, h('i', { html: CLOVER }), number), more), left);
  root.append(h('h2', {}, `${nameOf(first, plot.by)}: ${plot.weapon}`),
    h('div.manor-need', {}, h('b.display', {}, String(plot.strength)), h('span', {}, `luck is needed from the ${helpers} of you together. Less, and it works.`)), box, send);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.manor-give, .manor-need, .manor-go');
  let given: number | undefined;
  function draw() {
    number.textContent = String(give);
    less.disabled = given !== undefined || !give;
    more.disabled = given !== undefined || give >= start.luck;
    left.textContent = given === undefined ? `You have ${start.luck}. Whatever you spend is gone.` : 'Say nothing. Or lie.';
    send.disabled = given !== undefined;
    send.textContent = given !== undefined ? 'Done' : give ? `Spend ${give} luck` : 'Spend nothing';
    fit();
  }
  return (state) => {
    clock.set(state.view.timer);
    given = (state.view.data as ManorPhone).plot?.given;
    if (given !== undefined) give = given;
    draw();
  };
};

function status(state: PhoneState, d: ManorPhone): [title: string, note: string, eye?: boolean] {
  const mine = d.plot?.by === state.me.id;
  if (d.plot) {
    const { by, result, given } = d.plot;
    if (d.phase === 'plan') return mine ? ['Here goes', 'Look innocent.'] : [`${nameOf(state, by)} has a plan`, `You have ${d.luck} luck. You can use it soon.`];
    if (d.phase === 'luck') return ['They are choosing', 'Look at the others. Who is going to save him?'];
    if (d.phase === 'flip') return ['Look at the TV', mine ? 'Hope that they are mean.' : given ? `You spent ${given} luck.` : 'You spent nothing. Do not look so proud.'];
    if (result === 'gone') return mine ? ['You did it', 'And nobody saw anything.'] : ['The count is gone', 'It was not you. What a pity.'];
    return mine ? [result === 'angel' ? 'Almost' : 'He is still alive', `Your grudge is ${d.grudge} now. Your next plan is stronger.`] : ['The count is alive', `You have ${d.luck} luck left.`];
  }
  if (d.phase === 'chance' && d.alone !== state.me.id) return [`${nameOf(state, d.alone!)} is alone with the count`, `You have ${d.luck} luck. You may need it now.`];
  if (d.phase === 'trick') return ['Somebody is up to something', 'Look at the TV.'];
  if (d.phase === 'walk') return ['You are walking', `To ${ROOMS[d.room].the}.`];
  const seen = d.seenBy.length > 0;
  return [seen ? `${starts(list(d.seenBy.map((id) => nameOf(state, id))))} can see you` : 'Nobody can see you',
    `You are in ${ROOMS[d.room].the}${d.count === d.room ? ', with the count' : ''}. ${foundText(d)}`, seen];
}

const watch: Screen = (root) => {
  timeBar(root);
  const box = h('div.manor-status');
  const mine = h('div');
  root.append(mine, box);
  root.classList.add('manor-idle');
  document.body.classList.add('full');
  const fit = fitScreen(root, '.manor-status');
  let shown = '';
  return (state) => {
    const d = state.view.data as ManorPhone;
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    const [title, note, seen] = status(state, d);
    box.className = `manor-status ${seen === undefined ? '' : seen ? 'seen' : 'unseen'}`;
    replace(mine, pocket(d));
    replace(box, seen !== undefined ? h('i', { html: seen ? EYE : EYE_SHUT }) : h('i.manor-old', { html: COUNT }), h('b', {}, title), h('p', {}, note));
    fit();
  };
};

const words = (title: string): Screen => (root, first) => {
  root.append(h('div.manor-words', {}, avatar(first.me), h('p', {}, title), h('b', {}, (first.view.data as { text: string }).text)));
};

export const manorScreens: Record<string, Screen> = {
  'manor:intro': introScreen,
  'manor:motive': words('Why you want him gone:'),
  'manor:move': move,
  'manor:chance': chance,
  'manor:luck': luck,
  'manor:watch': watch,
  'manor:alibi': words('You told the detective:'),
  'manor:final': podiumScreen('You inherit everything. Nobody saw anything.'),
};
