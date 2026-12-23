import type { AlibiTv } from '../../games/alibi/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './alibi.css';

const data = (s: TvState) => s.view.data as AlibiTv;

function board(state: TvState, d: AlibiTv): Node[] {
  const name = (id: string) => byId(state, id).name;
  const [a, b] = d.suspects;
  if (d.stage === 'plot') {
    return [h('div.alibi-big.display', {}, 'Make up a story'), h('div.alibi-text', {}, `${name(a)} and ${name(b)}: whisper, or leave the room. Agree on every detail.`),
      h('div.alibi-text', {}, 'Detectives, choose your questions.')];
  }
  if (d.stage === 'verdict') {
    const same = d.asked.filter((q) => q.same).length;
    return [h('div.alibi-verdict.display', { class: `alibi-verdict display ${d.innocent ? 'good' : 'bad'}` }, d.innocent ? 'Innocent!' : 'Guilty!'),
      h('div.alibi-text', {}, `${same} of ${d.asked.length} answers were the same.`)];
  }
  const current = d.asked[d.asked.length - 1];
  const nodes: Node[] = [h('div.alibi-by', {}, `${name(current.by)} asks`), h('div.alibi-question', {}, current.question)];
  if (current.answers) {
    nodes.push(h('div.alibi-answers', {}, ...current.answers.map((text, i) => h('div.alibi-answer', {}, h('small', {}, name(d.suspects[i])), text))));
    if (d.stage === 'answer') nodes.push(h('div.alibi-result.display', { class: `alibi-result display ${current.same ? 'good' : 'bad'}` }, current.same ? 'Same story' : 'Contradiction!'));
    else nodes.push(h('div.alibi-text', {}, state.view.timer ? 'Detectives: is that the same story?' : ' '));
  } else nodes.push(h('div.alibi-text', {}, 'No talking. Suspects, answer on your phones.'));
  return nodes;
}

const round: Scene = (root, first) => {
  const start = data(first);
  const mugs = start.suspects.map((id, i) => {
    const p = byId(first, id);
    const face = avatar(p);
    const state = h('div.alibi-state');
    return { id, face, state, el: h('div.alibi-mug', { class: `alibi-mug ${i ? 'right' : 'left'}` }, h('div.alibi-lines', {}, face), h('div.alibi-plate', {}, h('b', {}, p.name), h('span', {}, p.nick)), state) };
  });
  const center = h('div.alibi-board');
  const tally = h('div.alibi-tally');
  root.append(h('div.round-tag', {}, `Case ${start.number} of ${start.of}`), h('div.alibi-crime', {}, start.crime),
    h('div.alibi-place', {}, 'They say that they were ', h('b', {}, start.place)), ...mugs.map((m) => m.el), center, tally);
  const clock = timerBadge(root);
  let shown = '';
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const key = JSON.stringify([d.stage, d.asked, !!state.view.timer]);
    if (key !== shown) {
      if (d.innocent && d.stage === 'verdict') confetti(root, 50);
      shown = key;
      replace(center, ...board(state, d));
      replace(tally, ...Array.from({ length: d.total }, (_, i) => {
        const same = d.asked[i]?.same;
        return h('i', { class: same === undefined ? '' : same ? 'good' : 'bad' }, same === undefined ? '?' : same ? '✓' : '✗');
      }));
    }
    const current = d.asked[d.asked.length - 1];
    for (const { id, face, state: note, el } of mugs) {
      note.textContent = d.stage === 'ask' ? (d.done.includes(id) ? 'Has answered' : 'Is thinking') : '';
      setMood(face, d.stage === 'verdict' ? (d.innocent ? 'happy' : 'sad') : d.stage === 'answer' ? (current.same ? 'happy' : 'panic') : 'idle');
      el.classList.toggle('jailed', d.stage === 'verdict' && !d.innocent);
    }
  };
};

export const alibiScenes: Record<string, Scene> = {
  'alibi:intro': introScene('Get Your Story Straight', [
    ['Plot', 'Two suspects get a minute to invent an alibi, in secret.'],
    ['Question', 'Both answer the same questions, each on their own phone.'],
    ['Compare', 'Same story, or a contradiction? Then somebody goes to jail. Perhaps.'],
  ]),
  'alibi:round': round,
  'alibi:scores': scoresScene('The police files'),
  'alibi:final': finalScene,
};
