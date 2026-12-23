import type { OptionView, RevealView, ScoresTv } from '../../games/common/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { PIANO } from './art.ts';
import { byId, confetti, type Scene } from './scenes.ts';

export const introScene = (title: string, steps: [title: string, text: string][]): Scene => (root) =>
  void root.append(
    h('h1.game-title.display', {}, title),
    h('div.steps', {}, ...steps.map(([name, text], i) =>
      h('div.step', { style: `--i:${i + 1}` }, h('div.step-title.display', {}, name), h('div', {}, text)))),
  );

export const roundTag = (text: string, multiplier = 1) =>
  h('div.round-tag', {}, text, multiplier > 1 && h('b', {}, `${multiplier}x points`));

export const optionGrid = (options: OptionView[]) =>
  h('div.options', { 'data-count': options.length > 8 ? 'many' : 'few' },
    ...options.map((o, i) => h('div.option', { style: `--i:${i}` }, o.text)));

/** Shows one answer at a time: who picked it, whether it's true, and who wrote it. */
export function revealStage() {
  const root = h('div.reveal');
  let shown = '';
  return {
    root,
    update(state: TvState, r: RevealView | undefined) {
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
      const credit = (label: string, id: string, points: number) => {
        const p = byId(state, id);
        author.append(h('span', {}, label), avatar(p, points ? 'happy' : 'sad'), h('b', {}, p.nick));
        if (points) author.append(h('div.points', {}, `+${points}`));
      };
      if (answered && r.robot) author.append('Invented by Norbert himself');
      if (answered) for (const id of r.authors) credit('Written by ', id, r.points);
      if (answered && r.bonus) credit('Drawn by ', r.bonus.id, r.bonus.points);
      root.textContent = '';
      root.append(card, pickers, author);
      if (answered && r.truth) confetti(root, 40);
    },
  };
}

export const scoresScene = (title: string): Scene => (root, first) => {
  const { scores } = first.view.data as ScoresTv;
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
  root.append(h('h2.scene-title.display', {}, title), list);
  setTimeout(() => fills.forEach((f) => (f.fill.style.transform = `scaleX(${f.to})`)), 700);
};

function winnerTitle(names: string[]) {
  if (names.length === 1) return `${names[0]} wins!`;
  return names.length === 2 ? `${names[0]} and ${names[1]} win!` : `A tie between ${names.length}!`;
}

export const finalScene: Scene = (root, first) => {
  const { scores } = first.view.data as ScoresTv;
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
  const winners = scores.filter((s) => s.score === best).map((s) => byId(first, s.id).nick);
  root.append(h('h2.scene-title.display', {}, winnerTitle(winners)), row);
  confetti(root);
  return (state) => {
    const { falling, squashed } = state.view.data as ScoresTv;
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
