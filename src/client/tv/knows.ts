import type { KnowsTv } from '../../games/knows/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, crewMember, statusRow, timerBadge, type Scene } from './scenes.ts';
import './knows.css';

const data = (s: TvState) => s.view.data as KnowsTv;

const answer: Scene = (root, first) => {
  const status = statusRow(first);
  root.append(h('div.question', {}, 'Answer the questions about yourself'), h('div.prompt', {}, 'They are on your phone. Be honest, and tell nobody'), status.row);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    status.update(state, data(state).done);
  };
};

const guess: Scene = (root, first) => {
  const ask = data(first).ask!;
  const star = byId(first, ask.star);
  const face = avatar(star);
  const gain = h('div.knows-gain');
  const options = ask.options.map((text, i) => h('div.option', { style: `--i:${i}` }, text, h('div.picks')));
  const count = h('div.knows-count');
  root.append(
    h('div.round-tag', {}, `Question ${ask.number} of ${ask.of}`),
    h('div.knows-star', {}, face, h('div.nick', {}, star.nick), h('div.real', {}, star.name), gain),
    h('div.knows-main', {}, h('div.knows-text', { 'data-size': ask.text.length > 45 ? 'long' : 'short' }, ask.text),
      h('div.options.knows-options', {}, ...options), count));
  const clock = timerBadge(root);
  let picked = false;
  let shown = false;
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    if (!d.picks) {
      count.textContent = `${d.done.length - (d.done.includes(ask.star) ? 1 : 0)} of ${state.players.length - 1} have guessed`;
      return;
    }
    if (!picked) {
      picked = true;
      count.textContent = '';
      for (const p of d.picks) {
        const el = crewMember(byId(state, p.id));
        if (p.sure) el.append(h('div.knows-sure', {}, 'Sure!'));
        options[p.option].querySelector('.picks')!.append(el);
      }
    }
    if (d.answer === undefined || shown) return;
    shown = true;
    options.forEach((el, i) => el.classList.add(i === d.answer ? 'right' : 'wrong'));
    for (const p of d.picks) {
      const el = root.querySelector(`.picks [data-id=${p.id}]`)!;
      setMood(el.firstChild as HTMLElement, p.option === d.answer ? 'happy' : 'sad');
      if (p.points) el.append(h('div.knows-points', { class: `knows-points ${p.points < 0 ? 'minus' : ''}` }, p.points > 0 ? `+${p.points}` : String(p.points)));
    }
    setMood(face, d.starPoints ? 'happy' : 'sad');
    gain.textContent = d.starPoints ? `+${d.starPoints}` : 'A mystery';
    if (d.starPoints >= 1000) confetti(root, 40);
  };
};

export const knowsScenes: Record<string, Scene> = {
  'knows:intro': introScene('How Well Do You Know Us?', [
    ['Answer', 'Your phone asks about you. Tell it the truth, in secret.'],
    ['Guess', 'What did the others say about themselves?'],
    ['Be sure', 'Once per game, double your points. If you are wrong, you lose some.'],
  ]),
  'knows:answer': answer,
  'knows:guess': guess,
  'knows:scores': scoresScene('Who knows whom'),
  'knows:final': finalScene,
};
