import type { BrainTv, GroupView } from '../../games/brain/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScene, introScene, roundTag, scoresScene } from './common.ts';
import { byId, confetti, statusRow, timerBadge, type Scene } from './scenes.ts';

const data = (s: TvState) => s.view.data as BrainTv;

const tag = (d: BrainTv) => {
  const el = roundTag(`Question ${d.round} of ${d.rounds}`, d.multiplier);
  if (d.kind === 'flip') el.append(h('b', {}, 'Flip round'));
  return el;
};
const goal = (d: BrainTv) => (d.kind === 'flip' ? 'Write something NOBODY else will write' : 'Write what the OTHERS will write');

const write: Scene = (root, first) => {
  const d = data(first);
  const status = statusRow(first);
  root.classList.toggle('flip-round', d.kind === 'flip');
  root.append(tag(d), h('div.question', {}, d.text), h('div.prompt', {}, goal(d)), status.row);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    status.update(state, data(state).done);
  };
};

function card(state: TvState, g: GroupView, i: number, revealed: boolean) {
  const texts = g.texts.join(' / ');
  const mood = !revealed ? 'idle' : g.points ? 'happy' : 'sad';
  return h('div.answer-card', { 'data-id': g.id, class: `answer-card ${revealed && g.points ? 'scored' : ''} ${g.struck ? 'struck' : ''}`, style: `--i:${i}` },
    h('div.answer-text', { 'data-size': texts.length > 48 ? 'small' : texts.length > 20 ? 'medium' : 'big' }, texts),
    h('div.answer-people', {}, ...g.members.map((id) => avatar(byId(state, id), mood))),
    g.struck && h('div.answer-note', {}, 'Nonsense!'),
    revealed && !g.struck && h('div.answer-note', {}, g.points ? `+${g.points}${g.members.length > 1 ? ' each' : ''}` : 'Nothing'));
}

const cards = (d: BrainTv) => h('div.answer-cards', { style: `--cols:${d.groups.length <= 4 ? Math.max(2, d.groups.length) : d.groups.length <= 8 ? 4 : 5}` });

const sort: Scene = (root, first) => {
  const d = data(first);
  const grid = cards(d);
  const count = h('div.vote-count');
  root.append(tag(d), h('div.question.small', {}, d.text), grid, count);
  const clock = timerBadge(root);
  let shown = '';
  return (state) => {
    const now = data(state);
    clock.set(state.view.timer);
    count.textContent = `Same thing in other words? Join them on your phone. ${now.done.length} of ${state.players.length} agree`;
    const key = JSON.stringify(now.groups);
    if (key === shown) return;
    const known = new Set([...grid.children].map((c) => (c as HTMLElement).dataset.id));
    replace(grid, ...now.groups.map((g, i) => {
      const el = card(state, g, i, false);
      if (shown && known.has(String(g.id))) el.classList.add('still');
      return el;
    }));
    shown = key;
  };
};

const reveal: Scene = (root, first) => {
  const d = data(first);
  const grid = cards(d);
  grid.append(...d.groups.map((g, i) => card(first, g, i, true)));
  root.append(tag(d), h('div.question.small', {}, d.text), grid);
  if (!d.groups.length) root.append(h('div.nobody.empty-room', {}, 'Nobody wrote anything'));
  if (d.groups.some((g) => g.points)) confetti(root, 30);
};

export const brainScenes: Record<string, Scene> = {
  'brain:intro': introScene('Same Brain', [
    ['Think', 'Answer the question the way everybody else would.'],
    ['Match', 'The more players share your answer, the more points you get.'],
    ['Flip', 'In flip rounds, only answers that nobody else gave score.'],
  ]),
  'brain:write': write,
  'brain:sort': sort,
  'brain:reveal': reveal,
  'brain:scores': scoresScene('Shared brain cells'),
  'brain:final': finalScene,
};
