import { TILES } from '../../games/town/plan.ts';
import { TURNS, type GoalView, type TownSeat, type TownTv } from '../../games/town/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { pairArt, TILE_NAMES, TILE_RULES, tileArt, townArt } from '../lib/town.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './town.css';

const goalCard = (state: TvState, { who, text, points, by }: GoalView) =>
  h('div.town-goal', { class: `town-goal ${by.length ? 'met' : ''}` }, h('b.display', {}, String(points[by.length ? 1 : 0])),
    h('div', {}, h('small', {}, `${who}:`), h('p', {}, text), h('div.town-by', {}, ...by.map((b) => avatar(byId(state, b.id), 'happy')))));

function townCard(state: TvState, seat: TownSeat) {
  const p = byId(state, seat.id);
  const face = avatar(p);
  const map = h('div.town-map');
  const points = h('b.display');
  let drawn = '';
  const el = h('div.town-card', {}, map, h('div.town-label', {}, face, h('div', {}, h('b.town-name', {}, seat.name), h('small', {}, p.nick)), points));
  return {
    el,
    update(next: TvState, s: TownSeat) {
      if (drawn !== s.town) {
        map.innerHTML = townArt(s.town, { fresh: s.fresh });
        if (drawn) replay(map, 'town-shake');
        drawn = s.town;
      }
      points.textContent = String(s.worth + s.goals);
      setMood(face, s.done ? 'happy' : 'idle');
      el.classList.toggle('town-done', s.done);
      el.classList.toggle('away', !byId(next, s.id).connected);
    },
  };
}

const towns: Scene = (root, first) => {
  const d = first.view.data as TownTv;
  const show = d.stage === 'show';
  const clock = first.view.timer && timerBadge(root);
  const offers = h('div.town-offers');
  const round = h('div.round-tag');
  const goals = h('div.town-goals');
  const cards = d.seats.map((s) => townCard(first, s));
  const n = cards.length;
  root.append(
    show ? h('h2.scene-title.display', {}, n > 1 ? 'The grand openings' : 'The grand opening') : h('div.town-top', {}, h('div', {}, round, offers), goals),
    h('div.town-cards', { 'data-count': n > 5 ? 'many' : n > 3 ? 'some' : 'few', 'data-stage': d.stage }, ...cards.map((c) => c.el)));
  if (n === 1 && !show) {
    root.append(h('div.town-help', {}, ...TILES.map((t) => h('div', {}, h('i', { html: tileArt(t) }), h('p', {}, h('b', {}, `${TILE_NAMES[t]}: `), TILE_RULES[t])))));
  }
  let shown = '';
  return (state) => {
    const now = state.view.data as TownTv;
    clock?.set(state.view.timer);
    now.seats.forEach((s, i) => cards[i].update(state, s));
    if (show) return;
    const key = JSON.stringify([now.offers, now.goals]);
    if (key === shown) return;
    shown = key;
    replace(round, `Turn ${now.turn} of ${TURNS}. Build one of these:`);
    replace(offers, ...now.offers.map((pair) => h('div.town-pair', { html: pairArt(pair) })));
    replace(goals, ...now.goals.map((g) => goalCard(state, g)));
  };
};

export const townScenes: Record<string, Scene> = {
  'town:intro': introScene('Terrible Town Planning', [
    ['Choose', 'Everybody gets the same two pieces. Pick one.'],
    ['Build', 'Turn it, and put it anywhere in your town. Neighbours matter.'],
    ['Please', 'Three goals from the residents. The first to reach one gets more.'],
  ]),
  'town:build': towns,
  'town:show': towns,
  'town:final': recordScene('The town is finished'),
};
