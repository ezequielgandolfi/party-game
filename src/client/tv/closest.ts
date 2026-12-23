import { showNumber, withUnit, type ClosestTv } from '../../games/closest/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, statusRow, timerBadge, type Scene } from './scenes.ts';
import './closest.css';

const data = (s: TvState) => s.view.data as ClosestTv;

const round: Scene = (root, first) => {
  const d0 = data(first);
  const title = h('div.closest-title');
  const board = h('div.closest-board');
  const answer = h('div.closest-answer.display');
  const people = h('div.closest-people');
  root.append(h('div.round-tag', {}, `Question ${d0.number} of ${d0.of}`), title,
    h('div.closest-question', { 'data-long': d0.text.length > 85 ? '' : undefined }, d0.text), board, answer, people);
  const clock = timerBadge(root);
  const status = statusRow(first);
  people.append(status.row);
  let shown = '';
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    status.update(state, d.done);
    if (d.stage === shown) return;
    shown = d.stage;
    root.dataset.stage = d.stage;
    title.textContent = { guess: 'Type your guess', bet: 'Bet two chips on the closest guess', drumroll: 'And the answer is...', answer: 'The answer is' }[d.stage];
    const widest = Math.max(1, ...d.board.map((g) => showNumber(g.value, d.unit).length));
    board.style.setProperty('--n', String(d.board.length));
    board.style.setProperty('--size', `${Math.min(76, Math.floor((Math.min(300, 1740 / Math.max(1, d.board.length)) - 40) / (widest * 0.68)))}px`);
    replace(board, ...d.board.map((g, i) => h('div.closest-card', { class: `closest-card${g.closest ? ' won' : d.stage === 'answer' ? ' lost' : ''}`, style: `--i:${i}` },
      h('div.closest-by', {}, ...g.by.map((id) => avatar(byId(state, id)))),
      h('b.display', {}, showNumber(g.value, d.unit)),
      h('small', {}, `Pays ${g.pays}`),
      h('div.closest-chips', {}, ...(g.chips ?? []).map((id) => h('i.closest-chip', {}, avatar(byId(state, id))))))));
    if (d.stage !== 'answer') return;
    answer.textContent = withUnit(d.answer!, d.unit);
    replace(people, ...(d.won!.length ? d.won!.map(({ id, points }) => {
      const p = byId(state, id);
      return h('div.closest-winner', {}, avatar(p, 'happy'), h('div', {}, h('span', {}, p.name), h('b.display', {}, `+${points}`)));
    }) : [h('div.closest-none', {}, 'No points for anybody')]));
    if (d.board.some((g) => g.value === d.answer)) confetti(root, 50);
  };
};

export const closestScenes: Record<string, Scene> = {
  'closest:intro': introScene('Closest Wins', [
    ['Guess', 'Every answer is a number. Nobody knows it. Guess anyway.'],
    ['Bet', 'See all the guesses, and put two chips on the best ones.'],
    ['Win', 'The closest guess wins, and so does everybody who bet on it.'],
  ]),
  'closest:round': round,
  'closest:scores': scoresScene('Closest so far'),
  'closest:final': finalScene,
};
