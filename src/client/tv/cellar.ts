import { CARDS } from '../../games/cellar/deck.ts';
import { CELLARS, type CellarSeat, type CellarTv } from '../../games/cellar/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { CARD_COLORS, cellarArt, HEART, weaponArt } from '../lib/cellar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './cellar.css';

const STATES: Record<CellarSeat['state'], string> = { in: '', dead: 'Eaten', out: 'Got out', late: 'Lights out' };

function shaft(state: TvState, first: CellarSeat, roomy: boolean) {
  const p = byId(state, first.id);
  const face = avatar(p);
  const rope = h('i.cellar-rope');
  const climber = h('div.cellar-climber', {}, rope, face);
  const verdict = h('div.cellar-verdict.display');
  const hearts = h('b.display');
  const fill = h('i');
  const weapon = h('div.cellar-weapon');
  const deed = h('div.cellar-deed');
  const points = h('b.cellar-points.display');
  const room = h('div.cellar-room');
  const el = h('div.cellar-shaft', {},
    h('div.cellar-hole', {}, climber, verdict, roomy && room),
    h('div.cellar-stats', {},
      h('div.cellar-who', {}, h('span', {}, p.nick), points),
      h('div.cellar-health', {}, h('span', { html: HEART }), h('div', {}, fill), hearts),
      weapon, deed));
  let told = 0;
  return {
    el,
    update(next: TvState, seat: CellarSeat) {
      el.classList.toggle('away', !byId(next, seat.id).connected);
      climber.style.transform = `translateY(${Math.round((seat.depth / CARDS.length) * 100)}%)`;
      hearts.textContent = String(seat.health);
      fill.style.transform = `scaleX(${seat.health / seat.most})`;
      points.textContent = String(seat.points);
      setMood(face, seat.state === 'out' ? 'happy' : seat.state === 'dead' ? 'sad' : seat.health < 6 ? 'panic' : 'idle');
      el.dataset.state = seat.state;
      verdict.textContent = STATES[seat.state];
      const { weapon: w } = seat;
      replace(weapon, ...(w ? [h('span', { html: weaponArt(w.name) }), h('b', {}, String(w.value)), h('small', {}, w.last ? `only below ${w.last}` : 'like new')] : [h('small', {}, 'No weapon')]));
      if (roomy) replace(room, ...(seat.state === 'in' ? seat.room.map((id) => h('div.cellar-mini', { style: `background:${CARD_COLORS[CARDS[id].kind]}` }, h('span', { html: cellarArt(id) }), h('b.display', {}, String(CARDS[id].value)))) : []));
      const d = seat.deed;
      if ((d?.n ?? 0) === told) return;
      told = d?.n ?? 0;
      replace(deed, d ? d.text : '', d?.hearts ? h('b', { class: d.hearts < 0 ? 'cellar-hurt' : 'cellar-heal' }, ` ${d.hearts > 0 ? '+' : ''}${d.hearts}`) : '');
      if (d) replay(deed, 'cellar-fresh');
      if (d && d.hearts < 0) replay(climber, 'cellar-shake');
    },
  };
}

const dive: Scene = (root, first) => {
  const d = first.view.data as CellarTv;
  const clock = first.view.timer && timerBadge(root);
  const n = d.seats.length;
  const shafts = d.seats.map((s) => shaft(first, s, n <= 3));
  root.append(
    h('div.cellar-top', {}, h('div.cellar-title.display', {}, d.mood.name), h('p', {}, `Cellar ${d.cellar} of ${CELLARS}. ${d.mood.text}`)),
    h('div.cellar-shafts', { 'data-count': n > 3 ? 'many' : n > 1 ? 'few' : 'one' }, ...shafts.map((s) => s.el)));
  return (state) => {
    clock?.set(state.view.timer);
    (state.view.data as CellarTv).seats.forEach((s, i) => shafts[i].update(state, s));
  };
};

export const cellarScenes: Record<string, Scene> = {
  'cellar:intro': introScene('The Cellar', [
    ['A room', 'Four cards. Deal with three of them, and the last one follows you.'],
    ['Fight', 'A weapon takes most of the hit, but each monster must be weaker than the last.'],
    ['Or run', 'You can leave a room, but not twice in a row. It will be back.'],
  ]),
  'cellar:dive': dive,
  'cellar:final': recordScene('You were in the cellar'),
};
