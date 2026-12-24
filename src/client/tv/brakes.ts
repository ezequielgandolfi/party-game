import { slide, type Move } from '../../games/brakes/ice.ts';
import { LEVELS, SLIDE_MS, type BrakesTv } from '../../games/brakes/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { floorArt, pieces } from '../lib/brakes.ts';
import { h, replace } from '../lib/dom.ts';
import * as audio from './audio.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './brakes.css';

const floor: Scene = (root, first) => {
  const d = first.view.data as BrakesTv;
  const clock = first.view.timer && timerBadge(root);
  const team = pieces(d.puzzle);
  const board = h('div.brakes-floor', {}, h('div', { html: floorArt(d.puzzle) }), ...team.els);
  const note = h('p.brakes-note');
  const rows = d.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const best = h('b.display');
    const gain = h('span');
    return { face, best, gain, el: h('div.brakes-row', {}, face, h('div.brakes-name', {}, p.nick), best, gain) };
  });
  root.append(board, h('div.brakes-side', {},
    h('div.round-tag', {}, `${d.round} of ${LEVELS.length}`), h('h2.display', {}, d.place), note,
    h('div.brakes-rows', { 'data-count': rows.length > 5 ? 'many' : 'few' }, ...rows.map((r) => r.el))));

  let replayed = false;
  const replay = (route: Move[]) => {
    replayed = true;
    let at = d.puzzle.start;
    team.set(at, true);
    route.forEach((move, i) => setTimeout(() => {
      if (!root.isConnected) return;
      at = slide(d.puzzle, at, move);
      team.set(at);
      audio.sfx('skid');
      if (i === route.length - 1) setTimeout(() => root.isConnected && (audio.sfx('door'), board.classList.add('brakes-out')), 500);
    }, 900 + i * SLIDE_MS));
  };
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as BrakesTv;
    const over = now.stage === 'replay';
    if (over && !replayed) {
      root.querySelector('.timer')?.remove();
      replay(now.shortest!);
    }
    replace(note, over ? `The shortest way out: ${now.shortest!.length} moves` : d.puzzle.start.length > 1 ? 'The goose slides too. Use it.' : 'Get Norbert to stop at the green door');
    now.seats.forEach((s, i) => {
      const { face, best, gain, el } = rows[i];
      best.textContent = s.best ? String(s.best) : '';
      gain.textContent = over ? `+${s.gained}` : s.done ? 'done' : s.best ? 'moves' : 'looking...';
      el.classList.toggle('brakes-first', s.id === now.first);
      el.classList.toggle('away', !byId(state, s.id).connected);
      setMood(face, over ? (s.gained ? 'happy' : 'sad') : s.done ? 'happy' : 'idle');
    });
  };
};

export const brakesScenes: Record<string, Scene> = {
  'brakes:intro': introScene('No Brakes', [
    ['Swipe', 'Norbert slides that way until something stops him.'],
    ['Arrive', 'He has to stop exactly at the green door.'],
    ['Improve', 'Fewer moves, more points. Keep looking for a shorter way.'],
  ]),
  'brakes:floor': floor,
  'brakes:final': recordScene('The floor is dry again'),
};
