import { CHANGES } from '../../games/spot/rooms.ts';
import { MOST_TROUBLES, type MorningTv, type SpotTv } from '../../games/spot/view.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { roomArt } from '../lib/spot.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './spot.css';

const watch: Scene = (root, first) => {
  const d = first.view.data as SpotTv;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const room = h('div.spot-room');
  const noise = h('div.spot-static');
  const label = h('span');
  const notice = h('div.spot-notice');
  const lamps = h('div.spot-lamps', {}, ...Array.from({ length: MOST_TROUBLES }, () => h('i')));
  const wrong = h('div', {}, h('p', {}, 'Wrong right now'), lamps);
  const hint = h('p.spot-tour', {}, 'Remember everything. The night has not started.');
  const rows = d.seats.map((s) => {
    const p = byId(first, s.id);
    const text = h('span');
    return { text, el: h('div.spot-row', {}, avatar(p), h('b', {}, p.nick), text) };
  });
  root.append(
    h('div.spot-screen', {}, room, h('div.spot-dark'), h('div.spot-lines'), h('div.spot-label.display', {}, h('i'), label), notice, noise),
    h('div.spot-side', {}, wrong, hint, ...rows.map((r) => r.el)));

  let cut = -1;
  let shown = d.notice?.n ?? 0;
  return (state) => {
    const now = state.view.data as SpotTv;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    if (now.cut !== cut) {
      cut = now.cut;
      room.innerHTML = roomArt(now.room, now.things);
      label.textContent = `Camera ${now.camera + 1}: ${now.room.name}`;
      replay(noise, 'on');
    }
    const night = now.stage === 'night';
    wrong.style.display = night ? '' : 'none';
    hint.style.display = night ? 'none' : '';
    [...lamps.children].forEach((lamp, i) => lamp.classList.toggle('on', i < now.troubles));
    lamps.classList.toggle('spot-alarm', now.troubles >= MOST_TROUBLES - 1);
    now.seats.forEach((s, i) => {
      rows[i].text.textContent = `${s.score} points`;
      rows[i].el.classList.toggle('away', !byId(state, s.id).connected);
    });
    if (now.notice && now.notice.n > shown) {
      const { n, who, room: where, change, right } = now.notice;
      shown = n;
      const { nick } = byId(state, who);
      replace(notice, h('span', {}, right ? `${where}: ${CHANGES[change]}. Fixed by ${nick}` : `${where}: ${CHANGES[change]}? No, ${nick}`));
      notice.classList.toggle('spot-right', right);
      replay(notice, 'on');
    }
  };
};

const morning: Scene = (root, first) => {
  const { survived, fixed, missed } = first.view.data as MorningTv;
  root.append(
    h('h2.scene-title.display', {}, survived ? 'It is morning!' : 'The night won'),
    h('p.spot-sum', {}, `${fixed} fixed${missed.length ? `, ${missed.length} still wrong:` : '. Nothing is wrong any more.'}`),
    h('div.spot-missed', {}, ...missed.map((m) => h('div', {}, h('b', {}, m.room), m.text))));
};

export const spotScenes: Record<string, Scene> = {
  'spot:intro': introScene('Something Is Different', [
    ['Remember', 'First you see all 5 rooms, as they should be.'],
    ['Watch', 'At night, things change where nobody is looking.'],
    ['Report', `Say on your phone where and what. ${MOST_TROUBLES} open changes end the night.`],
  ]),
  'spot:watch': watch,
  'spot:morning': morning,
  'spot:final': recordScene('Your shift is over'),
};
