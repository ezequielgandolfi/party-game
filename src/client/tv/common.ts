import type { FinalTv, OptionView, PodiumTv, RevealView, ScoresTv } from '../../games/common/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { PIANO } from './art.ts';
import { byId, confetti, type Scene } from './scenes.ts';

/** Where the subtitles of Norbert start. */
const SPEECH_TOP = 890;

export const introScene = (title: string, steps: [title: string, text: string][]): Scene => (root) => {
  const cards = h('div.steps', {}, ...steps.map(([name, text], i) =>
    h('div.step', { style: `--i:${i + 1}` }, h('div.step-title.display', {}, name), h('div', {}, text))));
  const head = h('h1.game-title.display', {}, title);
  root.append(head, cards);
  const fit = () => {
    if (cards.offsetTop + cards.offsetHeight > SPEECH_TOP) [head, cards].forEach((el) => el.classList.add('tight'));
  };
  requestAnimationFrame(fit);
  document.fonts?.ready.then(fit);
};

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

/** Drops the piano on whoever is last, once the server says so. */
const pianoFall = (root: HTMLElement, members: { id: string; el: HTMLElement }[]) => (state: TvState) => {
  const { falling, squashed } = state.view.data as ScoresTv | PodiumTv;
  for (const { id, el } of members) {
    const face = el.firstChild as HTMLElement;
    if (id === falling && !el.querySelector('.piano')) {
      setMood(face, 'panic');
      const pedestal = el.lastElementChild as HTMLElement;
      el.append(h('div.piano', { html: PIANO, style: `bottom:${pedestal.offsetHeight - 6}px` }));
    }
    if (id === squashed && !el.classList.contains('squashed')) {
      el.classList.add('squashed');
      setMood(face, 'sad');
      root.classList.add('quake');
    }
  }
};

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
  return pianoFall(root, members);
};

/** For games that keep records. With 1 player there is no podium, only the score. */
export const recordScene = (soloTitle: string): Scene => (root, first, ...rest) => {
  const { scores, records } = first.view.data as FinalTv;
  if (scores.length > 1) {
    const update = finalScene(root, first, ...rest);
    const names = records.filter((r) => r.beaten).map((r) => byId(first, r.id).nick);
    if (names.length) root.querySelector('.scene-title')!.after(h('div.podium-line', {}, `New record: ${names.join(', ')}`));
    return update;
  }
  const [{ id, best, beaten, note }] = records;
  const p = byId(first, id);
  root.append(
    h('h2.scene-title.display', {}, beaten ? 'A new record!' : soloTitle),
    h('div.solo', {}, avatar(p, 'happy'),
      h('div', {}, h('div.solo-score.display', {}, String(scores[0].score)), h('p', {}, `${p.nick} ${note}`),
        h('p', {}, beaten ? 'Better than ever before' : `The record of ${p.name} is ${best}`))));
  confetti(root);
};

const ORDINALS = ['', '1st', '2nd', '3rd'];

/** Like `finalScene`, for games without points. */
export const podiumScene: Scene = (root, first) => {
  const { places, headline } = first.view.data as PodiumTv;
  const n = places.length;
  const row = h('div.finale', { style: `--n:${Math.max(4, n)}` });
  const members = places.map(({ id, place, note }) => {
    const p = byId(first, id);
    const won = place === 1;
    const el = h('div.finalist', { class: `finalist ${won ? 'winner' : ''}` }, avatar(p, won ? 'happy' : 'idle'),
      h('div.pedestal', { style: `height:${190 + (130 * (n - place)) / (n - 1)}px` },
        h('div.nick', {}, p.nick), h('div.real', {}, p.name), h('div.display', {}, ORDINALS[place] ?? `${place}th`),
        note && h('div.place-note', {}, note)));
    row.append(el);
    return { id, el };
  });
  const winners = places.filter((p) => p.place === 1).map((p) => byId(first, p.id).nick);
  root.append(h('h2.scene-title.display', {}, winnerTitle(winners)), h('div.podium-line', {}, headline), row);
  confetti(root);
  return pianoFall(root, members);
};

/** Places people around an oval table. The first seat is on the left, and the rest follow clockwise. */
export function seatAt(i: number, count: number) {
  const angle = Math.PI + (2 * Math.PI * i) / count;
  return `left:${960 + 750 * Math.cos(angle)}px;top:${450 + 290 * Math.sin(angle)}px`;
}
