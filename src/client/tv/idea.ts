import type { IdeaFinalTv, IdeaSeat, IdeaTv } from '../../games/idea/view.ts';
import { LEVELS, ROUNDS } from '../../games/idea/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { endingText, ideaPanel } from '../lib/idea.ts';
import '../lib/idea.css';
import * as audio from './audio.ts';
import { finalScene, introScene } from './common.ts';
import { byId, confetti, type Scene } from './scenes.ts';
import './idea.css';

const SPEEDS = ['Calm', 'Quick', 'Fast', 'Very fast', 'Silly', 'Double points'];

const arena: Scene = (root, first) => {
  const round = h('div.round-tag');
  const text = h('div.idea-shout.display');
  const fuse = h('i');
  const n = first.players.length;
  const row = h('div.idea-seats', { style: `--n:${Math.min(n, 5)}`, 'data-count': n > 5 ? 'many' : n > 3 ? 'some' : n > 1 ? 'few' : 'one' });
  root.append(round, text, h('div.idea-bar', {}, fuse), row);
  let shown = '';
  let kind = '';
  let seats: { panel: ReturnType<typeof ideaPanel>; mark: HTMLElement; score: HTMLElement; note: HTMLElement; el: HTMLElement }[] = [];

  const setUp = (state: TvState, d: IdeaTv) => {
    kind = `${d.round}${d.kind}`;
    seats = d.seats.map((s) => {
      const p = byId(state, s.id);
      const panel = ideaPanel(d.kind, p.look);
      const mark = h('div.idea-mark.display');
      const score = h('b');
      const note = h('div.idea-note');
      return { panel, mark, score, note, el: h('div.idea-seat', {}, panel.el, mark, h('div.idea-name', {}, h('span', {}, p.nick), score), note) };
    });
    replace(row, ...seats.map((s) => s.el));
  };
  const paint = (state: TvState, d: IdeaTv, seat: IdeaSeat, i: number) => {
    const { panel, mark, score, note, el } = seats[i];
    panel.show(seat.result, seat.ending, d.stage !== 'ready');
    el.classList.toggle('away', !byId(state, seat.id).connected);
    score.textContent = String(seat.score);
    note.textContent = seat.result ? endingText(d.kind, seat.result, seat.ending) : '';
    const { gained } = seat;
    mark.className = `idea-mark display ${seat.result ?? ''}`;
    mark.textContent = seat.result ? (gained ? `${gained > 0 ? '+' : ''}${gained}` : 'Ouch') : '';
  };

  return (state) => {
    const d = state.view.data as IdeaTv;
    if (kind !== `${d.round}${d.kind}`) setUp(state, d);
    const key = `${d.round}${d.stage}`;
    if (key !== shown) {
      shown = key;
      audio.tempo(1 + d.level * 0.07);
      replace(round, `${d.round} of ${ROUNDS}`, h('b', {}, SPEEDS[Math.min(d.level, LEVELS - 1)]));
      round.classList.toggle('jump', d.faster && d.stage === 'ready');
      if (text.textContent !== d.shout || d.stage === 'ready') {
        text.textContent = d.shout;
        replay(text, 'fresh');
      }
      fuse.style.transition = 'none';
      fuse.style.transform = d.stage === 'result' ? 'scaleX(0)' : 'scaleX(1)';
      if (state.view.timer) {
        void fuse.offsetWidth;
        fuse.style.transition = `transform ${state.view.timer.endsIn}ms linear`;
        fuse.style.transform = 'scaleX(0)';
      }
    }
    d.seats.forEach((s, i) => paint(state, d, s, i));
  };
};

const final: Scene = (root, first, ...rest) => {
  const { scores, bests } = first.view.data as IdeaFinalTv;
  if (scores.length > 1) {
    const update = finalScene(root, first, ...rest);
    const names = bests.filter((b) => b.beaten).map((b) => byId(first, b.id).nick);
    if (names.length) root.querySelector('.scene-title')!.after(h('div.podium-line', {}, `New record: ${names.join(', ')}`));
    return update;
  }
  const [best] = bests;
  const p = byId(first, best.id);
  root.append(
    h('h2.scene-title.display', {}, best.beaten ? 'A new record!' : 'You made it!'),
    h('div.idea-solo', {}, avatar(p, 'happy'),
      h('div', {}, h('div.idea-solo-score.display', {}, String(scores[0].score)), h('p', {}, `${p.nick} survived ${best.saved} of ${ROUNDS}`),
        h('p', {}, best.beaten ? 'Better than ever before' : `The record of ${p.name} is ${best.best}`))));
  confetti(root);
};

export const ideaScenes: Record<string, Scene> = {
  'idea:intro': introScene('It Seemed Like a Good Idea', [
    ['Look', 'Something silly is about to go wrong on your phone.'],
    ['Act', 'Tap, rub, drag or spin, before the fuse burns out.'],
    ['Or do not', 'If you are told not to touch it, do not touch it.'],
  ]),
  'idea:arena': arena,
  'idea:final': final,
};
