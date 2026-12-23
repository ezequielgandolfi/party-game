import type { BluffTv } from '../../games/bluff/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { finalScene, introScene, optionGrid, revealStage, roundTag, scoresScene } from './common.ts';
import { statusRow, timerBadge, voteCount, type Scene } from './scenes.ts';

const data = (s: TvState) => s.view.data as BluffTv;

function question(text: string, small = false) {
  const [before, after] = text.split('____');
  return h('div.question', { class: `question ${small ? 'small' : ''}` }, before, h('span.blank', {}, ''), after);
}

const tag = (d: BluffTv) => roundTag(`Question ${d.round} of ${d.rounds}`, d.multiplier);

const lie: Scene = (root, first) => {
  const status = statusRow(first);
  root.append(tag(data(first)), question(data(first).text), h('div.prompt', {}, 'Write a lie on your phone'), status.row);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    status.update(state, data(state).done);
  };
};

const vote: Scene = (root, first) => {
  const d = data(first);
  const count = voteCount();
  root.append(tag(d), question(d.text, true), optionGrid(d.options), count.el);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    count.set(data(state).done.length, state.players.length);
  };
};

const reveal: Scene = (root, first) => {
  const stage = revealStage();
  root.append(tag(data(first)), question(data(first).text, true), stage.root);
  return (state) => stage.update(state, data(state).reveal);
};

export const bluffScenes: Record<string, Scene> = {
  'bluff:intro': introScene('Bluff Facts', [
    ['Lie', 'Fill the gap with a fake answer that sounds real.'],
    ['Spot', 'Find the true answer among the lies.'],
    ['Gloat', '1000 points for the truth, 500 for each friend you fool.'],
  ]),
  'bluff:lie': lie,
  'bluff:vote': vote,
  'bluff:reveal': reveal,
  'bluff:scores': scoresScene('Best liars'),
  'bluff:final': finalScene,
};
