import type { DoodleTv } from '../../games/doodle/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { picture } from '../lib/drawing.ts';
import { h } from '../lib/dom.ts';
import { finalScene, introScene, optionGrid, revealStage, roundTag, scoresScene } from './common.ts';
import { byId, statusRow, timerBadge, voteCount, type Scene } from './scenes.ts';

const data = (s: TvState) => s.view.data as DoodleTv;

const draw: Scene = (root, first) => {
  const status = statusRow(first);
  root.append(h('div.question', {}, 'Draw what your phone says.'),
    h('div.prompt', {}, 'No letters, no numbers, and no peeking at the others'), status.row);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    status.update(state, data(state).done);
  };
};

/** The drawing on the left, and whatever goes on around it on the right. */
function gallery(root: HTMLElement, state: TvState, animate = false) {
  const d = data(state);
  const artist = byId(state, d.artist!);
  const side = h('div.gallery-side', {}, roundTag(`Drawing ${d.drawing} of ${d.drawings}`, d.multiplier));
  root.append(h('div.hung', {}, picture(d.strokes, 720, animate)), side);
  return { side, artist };
}

const title: Scene = (root, first) => {
  const { side, artist } = gallery(root, first, true);
  side.append(h('div.gallery-title', {}, 'What on Earth is this?'),
    h('div.prompt', {}, 'Write a title that could fool the others'),
    h('div.credit', {}, avatar(artist), h('span', {}, 'A masterpiece by ', h('b', {}, artist.nick))));
  const count = h('div.vote-count');
  side.append(count);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    // The artist is always done, and doesn't write.
    count.textContent = `${data(state).done.length - 1} of ${state.players.length - 1} titles`;
  };
};

const vote: Scene = (root, first) => {
  const { side } = gallery(root, first);
  const count = voteCount();
  side.append(h('div.gallery-title.small', {}, 'Which title is the real one?'), optionGrid(data(first).options), count.el);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    count.set(data(state).done.length - 1, state.players.length - 1);
  };
};

const reveal: Scene = (root, first) => {
  const { side } = gallery(root, first);
  const stage = revealStage();
  side.append(stage.root);
  return (state) => stage.update(state, data(state).reveal);
};

export const doodleScenes: Record<string, Scene> = {
  'doodle:intro': introScene('Doodle Bluff', [
    ['Draw', 'Your phone tells you what to draw. Only you know.'],
    ['Lie', 'Invent a title for the drawings of the others.'],
    ['Spot', 'Find the real title. Good artists get points too.'],
  ]),
  'doodle:draw': draw,
  'doodle:title': title,
  'doodle:vote': vote,
  'doodle:reveal': reveal,
  'doodle:scores': scoresScene('Art critics'),
  'doodle:final': finalScene,
};
