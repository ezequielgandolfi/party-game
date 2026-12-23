import type { BluffTv } from '../../games/bluff/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { PIANO } from './art.ts';
import { byId, confetti, statusRow, timerBadge, type Scene } from './scenes.ts';

const data = (s: TvState) => s.view.data as BluffTv;

function question(text: string) {
  const [before, after] = text.split('____');
  return h('div.question', {}, before, h('span.blank', {}, ''), after);
}

const roundTag = (d: BluffTv) =>
  h('div.round-tag', {}, `Question ${d.round} of ${d.rounds}`, d.multiplier > 1 && h('b', {}, `${d.multiplier}x points`));

const optionGrid = (d: BluffTv) =>
  h('div.options', { 'data-count': d.options.length > 8 ? 'many' : 'few' },
    ...d.options.map((o, i) => h('div.option', { style: `--i:${i}` }, o.text)));

export const bluffIntro: Scene = (root) => {
  const step = (n: number, title: string, text: string) =>
    h('div.step', { style: `--i:${n}` }, h('div.step-title.display', {}, title), h('div', {}, text));
  root.append(
    h('h1.game-title.display', {}, 'Bluff Facts'),
    h('div.steps', {},
      step(1, 'Lie', 'Fill the gap with a fake answer that sounds real.'),
      step(2, 'Spot', 'Find the true answer among the lies.'),
      step(3, 'Gloat', '1000 points for the truth, 500 for each friend you fool.'),
    ),
  );
};

export const bluffLie: Scene = (root, first) => {
  const status = statusRow(first);
  root.append(roundTag(data(first)), question(data(first).text), h('div.prompt', {}, 'Write a lie on your phone'), status.row);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    status.update(state, data(state).done);
  };
};

export const bluffVote: Scene = (root, first) => {
  const d = data(first);
  const count = h('div.vote-count');
  const q = question(d.text);
  q.classList.add('small');
  root.append(roundTag(d), q, optionGrid(d), count);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    count.textContent = `${data(state).done.length} of ${state.players.length} have chosen`;
  };
};

export const bluffReveal: Scene = (root, first) => {
  const q = question(data(first).text);
  q.classList.add('small');
  const stage = h('div.reveal');
  root.append(roundTag(data(first)), q, stage);
  let shown = '';
  return (state) => {
    const r = data(state).reveal;
    if (!r) return;
    const key = `${r.id}${r.stage}`;
    if (key === shown) return;
    const sameCard = shown.startsWith(`${r.id}p`);
    shown = key;

    const answered = r.stage === 'answer';
    const card = h('div.reveal-card', { class: `reveal-card ${sameCard ? 'still' : ''} ${answered && r.truth ? 'is-truth' : ''}` }, r.text);
    if (answered) card.append(h('div.stamp.display', { class: `stamp display ${r.truth ? 'truth' : ''}` }, r.truth ? 'Truth!' : 'Lie!'));

    const pickers = h('div.pickers', { class: `pickers ${r.pickers.length <= 4 ? 'roomy' : ''}` },
      ...r.pickers.map((id) => {
        const p = byId(state, id);
        return h('div.member', {}, avatar(p, !answered ? 'idle' : r.truth ? 'happy' : 'sad'), h('div.nick', {}, p.nick),
          answered && r.truth && h('div.points', {}, `+${r.points}`));
      }),
      !r.pickers.length && answered && h('div.nobody', {}, 'Nobody found it'),
    );
    const author = h('div.author');
    if (answered && !r.truth) {
      if (r.robot) author.append('Invented by Norbert himself');
      for (const id of r.authors) {
        const p = byId(state, id);
        author.append(h('span', {}, 'Written by '), avatar(p, 'happy'), h('b', {}, p.nick), h('div.points', {}, `+${r.points}`));
      }
    }
    stage.textContent = '';
    stage.append(card, pickers, author);
    if (answered && r.truth) confetti(stage, 40);
  };
};

export const bluffScores: Scene = (root, first) => {
  const { scores } = data(first);
  const top = Math.max(1, ...scores.map((s) => s.score));
  const width = (points: number) => Math.max(0.02, points / top);
  const list = h('div.bars', { style: `--rows:${Math.max(4, scores.length)}` });
  const fills = scores.map((s) => {
    const p = byId(first, s.id);
    const fill = h('div.fill', { style: `transform:scaleX(${width(s.score - s.gained)})` });
    list.append(
      h('div.bar', {}, avatar(p, s.gained ? 'happy' : 'idle'), h('div.bar-name', {}, p.nick), h('div.track', {}, fill),
        h('div.bar-score.display', {}, String(s.score)), h('div.bar-gain', {}, s.gained ? `+${s.gained}` : '')),
    );
    return { fill, to: width(s.score) };
  });
  root.append(h('h2.scene-title.display', {}, 'Best liars'), list);
  setTimeout(() => fills.forEach((f) => (f.fill.style.transform = `scaleX(${f.to})`)), 700);
};

export const bluffFinal: Scene = (root, first) => {
  const { scores } = data(first);
  const best = scores[0].score;
  const row = h('div.finale', { style: `--n:${Math.max(4, scores.length)}` });
  const members = scores.map((s) => {
    const p = byId(first, s.id);
    const won = s.score === best;
    const el = h('div.finalist', { class: `finalist ${won ? 'winner' : ''}` },
      avatar(p, won ? 'happy' : 'idle'),
      h('div.pedestal', { style: `height:${60 + 240 * (s.score / Math.max(1, best))}px` },
        h('div.nick', {}, p.nick), h('div.real', {}, p.name), h('div.display', {}, String(s.score))));
    row.append(el);
    return { id: s.id, el };
  });
  root.append(h('h2.scene-title.display', {}, `${byId(first, scores[0].id).nick} wins!`), row);
  confetti(root);
  return (state) => {
    const { falling, squashed } = data(state);
    for (const { id, el } of members) {
      const face = el.firstChild as HTMLElement;
      if (id === falling && !el.querySelector('.piano')) {
        face.dataset.mood = 'panic';
        const pedestal = el.lastElementChild as HTMLElement;
        el.append(h('div.piano', { html: PIANO, style: `bottom:${pedestal.offsetHeight - 6}px` }));
      }
      if (id === squashed && !el.classList.contains('squashed')) {
        el.classList.add('squashed');
        face.dataset.mood = 'sad';
        root.classList.add('quake');
      }
    }
  };
};
