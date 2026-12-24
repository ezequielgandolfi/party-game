import type { Knock } from '../../games/golf/physics.ts';
import { HOLES_PLAYED, MOST_STROKES, type GolfTv } from '../../games/golf/view.ts';
import type { Sfx } from '../../shared/protocol.ts';
import { BALL_COLORS, courseArt, golfBall } from '../lib/golf.ts';
import { h } from '../lib/dom.ts';
import * as audio from './audio.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './golf.css';

const SOUNDS: Record<Knock | 'putt', Sfx> = { putt: 'putt', wall: 'tock', post: 'boing', mole: 'warp', splash: 'splash', cup: 'cup' };

const hole: Scene = (root, first) => {
  const d = first.view.data as GolfTv;
  const clock = first.view.timer && timerBadge(root);
  const balls = d.balls.map((_, i) => golfBall(BALL_COLORS[i], (what) => audio.sfx(SOUNDS[what])));
  const rows = d.balls.map((b, i) => {
    const text = h('span');
    return { text, el: h('div.golf-row', {}, h('i', { style: `background:${BALL_COLORS[i]}` }), h('b', {}, byId(first, b.id).nick), text) };
  });
  root.append(
    h('div.golf-course', {}, h('div', { html: courseArt(d.map) }), ...balls.map((b) => b.el)),
    h('div.golf-title', {}, h('div.round-tag', {}, `Hole ${d.number} of ${HOLES_PLAYED}`), h('h2.display', {}, d.name), h('span', {}, `Par ${d.par}`)),
    h('div.golf-side', {}, ...rows.map((r) => r.el)));
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as GolfTv;
    if (now.stage === 'result') root.querySelector('.timer')?.remove();
    now.balls.forEach((b, i) => {
      // They all start at the same place, so they stand in a circle.
      const around = b.strokes || now.balls.length === 1 ? 0 : 2.6;
      const turn = (i / now.balls.length) * 2 * Math.PI;
      balls[i].set({ x: b.at.x + around * Math.cos(turn), y: b.at.y + around * Math.sin(turn) }, b.shot, b.holed);
      const { text, el } = rows[i];
      const strokes = b.strokes === 1 ? '1 stroke' : `${b.strokes} strokes`;
      text.textContent = now.stage === 'result' ? `+${b.gained}` : b.holed ? (b.strokes === 1 ? 'Hole in one!' : `In with ${b.strokes}`) : b.done ? 'Gave up' : b.strokes ? `${strokes} of ${MOST_STROKES}` : 'Ready';
      el.classList.toggle('golf-holed', b.holed);
      el.classList.toggle('away', !byId(state, b.id).connected);
    });
  };
};

export const golfScenes: Record<string, Scene> = {
  'golf:intro': introScene('Crazy Golf', [
    ['Pull', 'Drag back anywhere on your phone, like a slingshot.'],
    ['Let go', 'The further you pull, the harder you hit.'],
    ['Sink it', 'The fewer strokes, the more points. Water costs one more.'],
  ]),
  'golf:hole': hole,
  'golf:final': recordScene('The course is closed'),
};
