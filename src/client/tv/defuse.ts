import './defuse.css';
import { KIND_NAMES, type DefuseEnd, type DefuseTv } from '../../games/defuse/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { Clock } from '../lib/clock.ts';
import { kindIcon } from '../lib/defuse.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { introScene, roundTag } from './common.ts';
import { byId, confetti, crewMember, timerBadge, type Scene } from './scenes.ts';

const data = (state: TvState) => state.view.data as DefuseTv;

const sticks = `<svg viewBox="0 0 1060 600">${[0, 1, 2, 3, 4].map((i) => `
  <g transform="translate(0 ${i * 112 + 22})"><rect width="1060" height="106" rx="22" fill="#c9301f"/>
  <rect y="12" width="1060" height="18" fill="#f2553d"/><rect y="84" width="1060" height="22" rx="11" fill="#94200f"/>
  <rect width="30" height="106" rx="14" fill="#e8c998"/><rect x="1030" width="30" height="106" rx="14" fill="#e8c998"/></g>`).join('')}
  <rect x="120" y="8" width="44" height="584" rx="8" fill="#1d1a2f"/><rect x="896" y="8" width="44" height="584" rx="8" fill="#1d1a2f"/>
  </svg>`;

const spikes = Array.from({ length: 32 }, (_, i) => {
  const r = i % 2 ? 270 : 390 + (i % 3) * 50;
  const angle = (i / 32) * Math.PI * 2;
  return `${500 + r * Math.cos(angle)},${500 + r * Math.sin(angle)}`;
}).join(' ');
const blast = `<svg viewBox="0 0 1000 1000"><polygon points="${spikes}" fill="#f2553d"/>
  <polygon points="${spikes}" fill="#ffc63a" transform="rotate(9 500 500) translate(120 120) scale(.76)"/>
  <polygon points="${spikes}" fill="#fff6e0" transform="rotate(20 500 500) translate(250 250) scale(.5)"/></svg>`;

const lamps = (count: number, on: number) => Array.from({ length: count }, (_, i) => h('i', { class: i < on ? 'on' : '' }, '✖'));

const progress = (d: DefuseTv, safe: number) =>
  h('div.df-levels', {}, ...Array.from({ length: d.levels }, (_, i) => h('span', { class: i < safe ? 'on' : i === d.level - 1 ? 'now' : '' }, i < safe ? '✔' : String(i + 1))));

const explosions = (d: DefuseTv) => `${d.explosions} of ${d.maxExplosions} explosions`;

const brief: Scene = (root, first) => {
  const d = data(first);
  const defuser = byId(first, d.defuser);
  root.append(
    h('h2.scene-title.display', {}, `Bomb ${d.level} of ${d.levels}`),
    h('div.df-brief', {}, h('div.df-holder', {}, avatar(defuser, 'panic'), h('div.nick', {}, defuser.nick), h('div.real', {}, defuser.name)),
      h('div.df-orders', {},
        h('p', {}, h('b', {}, `${defuser.name} has the bomb. `), 'Describe it.'),
        h('p', {}, h('b', {}, 'Everybody else has the manual. '), 'Say what to do.'),
        h('p', {}, 'Nobody looks at another phone.'),
        d.explosions > 0 && h('p.df-count', {}, explosions(d)))));
};

const bomb: Scene = (root, first) => {
  const d = data(first);
  const digits = h('div.df-clock.display');
  const strikes = h('div.df-tv-strikes');
  const plates = d.modules.map((m) => h('div.df-plate', {}, kindIcon(m.kind), h('b', {}, KIND_NAMES[m.kind])));
  const people = h('div.df-people');
  const body = h('div.df-bomb', {}, h('div.df-sticks', { html: sticks }),
    h('div.df-box', {}, h('div.df-box-top', {}, digits, strikes), h('div.df-plates', {}, ...plates)));
  // The badge isn't visible, but it ticks through the last seconds.
  const badge = timerBadge(root);
  root.append(h('div.df-tag', {}, roundTag(`Bomb ${d.level} of ${d.levels}`), d.explosions > 0 && h('div.round-tag', {}, explosions(d))), body, people);
  root.classList.add('df-bomb-scene');
  const clock = new Clock(digits, (left) => {
    const seconds = Math.ceil(left / 1000);
    digits.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    body.classList.toggle('hot', seconds <= 30);
  });
  let before = d.strikes;
  let shown = '';
  return (state) => {
    const now = data(state);
    badge.set(state.view.timer);
    clock.set(state.view.timer);
    replace(strikes, ...lamps(now.maxStrikes, now.strikes));
    if (now.strikes > before) replay(body, 'struck');
    before = now.strikes;
    now.modules.forEach((m, i) => plates[i].classList.toggle('solved', m.solved));
    const key = JSON.stringify([now.defuser, now.experts, state.players.map((p) => p.connected)]);
    if (key === shown) return;
    shown = key;
    const person = (id: string, role: string, extra = '') => {
      const p = byId(state, id);
      return h('div.df-person', { class: `df-person ${extra} ${p.connected ? '' : 'away'}` }, avatar(p, extra ? 'panic' : 'idle'), h('div', {}, h('b', {}, p.name), h('span', {}, role)));
    };
    replace(people, person(now.defuser, 'has the bomb', 'holder'),
      ...now.experts.map((e) => person(e.id, e.pages.length ? e.pages.join(', ') : 'helps')));
  };
};

const safe: Scene = (root, first) => {
  const d = data(first);
  root.append(h('h2.game-title.display', {}, 'Defused!'), progress(d, d.level),
    h('div.pickers.roomy', {}, ...first.players.map((p) => crewMember(p, 'happy'))));
  confetti(root, 40);
};

const boom: Scene = (root, first) => {
  const d = data(first);
  root.classList.add('quake');
  root.append(h('div.df-blast', { html: blast }), h('h2.df-boom.display', {}, 'BOOM!'),
    h('div.df-after', {}, h('b', {}, explosions(d)), d.explosions < d.maxExplosions ? 'Same level, new bomb.' : 'That was the last one.'));
};

const final: Scene = (root, first) => {
  const d = first.view.data as DefuseEnd;
  root.append(h('h2.game-title.display', {}, d.won ? 'All safe!' : 'All gone'),
    h('div.rating.missions', {}, ...[0, 1, 2].map((i) => h('span', { class: i < d.stars ? 'on' : '', style: `--i:${i}` }, '★'))),
    h('div.vote-count', {}, `${d.defused} of ${d.levels} bombs defused`),
    h('div.pickers.roomy', {}, ...first.players.map((p) => crewMember(p, d.won ? 'happy' : 'sad'))));
  if (d.won) confetti(root);
};

export const defuseScenes: Record<string, Scene> = {
  'defuse:intro': introScene('Defuse It', [
    ['Look', 'One of you has the bomb on their phone, and says what it looks like.'],
    ['Read', 'The others have the manual, and say what to do. No looking!'],
    ['Survive', 'Three mistakes or no time left, and it explodes. There are 5 bombs.'],
  ]),
  'defuse:brief': brief,
  'defuse:bomb': bomb,
  'defuse:safe': safe,
  'defuse:boom': boom,
  'defuse:final': final,
};
