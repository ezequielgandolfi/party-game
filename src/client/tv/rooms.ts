import './rooms.css';
import type { RoomView, RoomsTv } from '../../games/rooms/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { COIN, MONSTER_NAMES, monster, treasure } from '../lib/rooms.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';

const DOOR_MS = 900;
const coins = (n: number | string) => h('span.rooms-coins', {}, h('i', { html: COIN }), String(n));

const pastRoom = (r: RoomView) =>
  h('div.rooms-tile', { class: `rooms-tile ${r.monster ? 'monster-tile' : ''}` },
    h('div.rooms-tile-art', { html: r.monster ? monster(r.monster) : treasure(r.value!) }),
    !!r.left && h('div.rooms-left', {}, coins(r.left)));

function openDoor(r: RoomView, again: boolean) {
  return h('div.rooms-door', { class: `rooms-door ${again ? 'again' : ''}` },
    h('div.rooms-inside', {},
      h('div.rooms-find', { html: r.monster ? monster(r.monster) : treasure(r.value!) }),
      r.monster ? h('div.rooms-label.display', {}, MONSTER_NAMES[r.monster]) : h('div.rooms-label.display', {}, coins(r.value!))),
    h('div.rooms-panel', {}, h('b')));
}

const explore: Scene = (root, first) => {
  const clock = timerBadge(root);
  const start = first.view.data as RoomsTv;
  const trail = h('div.rooms-trail');
  const door = h('div.rooms-current');
  const floor = h('div.rooms-floor');
  const row = h('div.rooms-crew', { style: `--n:${start.explorers.length}`, 'data-size': start.explorers.length > 7 ? 'many' : 'few' });
  const members = start.explorers.map(({ id }) => {
    const p = byId(first, id);
    const face = avatar(p);
    const sign = h('div.rooms-sign');
    const bag = h('div.rooms-bag');
    const total = h('div.rooms-total');
    const el = h('div.rooms-member', {}, sign, face, h('div.nick', {}, p.nick), bag, total);
    row.append(el);
    return { face, sign, bag, total, el };
  });
  root.append(h('div.round-tag', {}, `House ${start.house} of ${start.houses}: `, h('span.rooms-house', {}, start.name)), trail, door, floor, row);
  let shown = 0;
  let opening = 0;

  const count = (d: RoomsTv) => {
    const alarm = d.phase === 'choose' && new Set(d.rooms.map((r) => r.monster).filter(Boolean)).size;
    replace(floor, h('span', {}, 'On the floor '), coins(d.floor),
      d.phase === 'choose' && h('b', {}, alarm ? 'Leave, or risk one more room?' : 'Leave, or one more room?'));
    d.explorers.forEach((e, i) => {
      const m = members[i];
      m.el.className = `rooms-member ${e.inside ? 'inside' : 'home'} ${e.fate ?? ''}`;
      setMood(m.face, e.fate === 'scared' ? 'panic' : e.fate === 'leaves' ? 'happy' : 'idle');
      m.sign.textContent = e.fate === 'scared' ? 'Aaah!' : e.fate === 'leaves' ? 'Leaves' : e.fate === 'stays' ? 'Stays'
        : d.done.includes(e.id) ? 'Ready' : '';
      if (e.inside) replace(m.bag, h('small', {}, 'Bag'), coins(e.carried));
      else replace(m.bag, h('small', {}, 'Home with'), coins(e.saved ?? 0));
      replace(m.total, `Safe: ${e.total}`);
    });
  };

  return (state) => {
    const d = state.view.data as RoomsTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    clearTimeout(opening);
    if (d.rooms.length === shown) {
      count(d);
      return;
    }
    const current = d.rooms[d.rooms.length - 1];
    replace(door, openDoor(current, !!current.monster && d.rooms.filter((r) => r.monster === current.monster).length > 1));
    replace(trail, ...d.rooms.slice(0, -1).map(pastRoom));
    // The numbers would give away what is behind the door.
    if (shown) opening = window.setTimeout(() => count(d), DOOR_MS);
    else count(d);
    shown = d.rooms.length;
  };
};

export const roomsScenes: Record<string, Scene> = {
  'rooms:intro': introScene('One More Room', [
    ['Explore', 'Open a door. Everybody inside shares the treasure.'],
    ['Decide', 'Leave with your bag and what is on the floor, or open one more.'],
    ['Run', 'The same monster twice? All who are inside lose their bags.'],
  ]),
  'rooms:explore': explore,
  'rooms:scores': scoresScene('Treasure so far'),
  'rooms:final': finalScene,
};
