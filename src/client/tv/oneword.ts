import { VALUES, type WordView } from '../../games/oneword/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './oneword.css';

const word: Scene = (root, first) => {
  const d = first.view.data as WordView;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const note = h('div.one-note');
  const rows = VALUES.map((value) => {
    const parts = { clue: h('div.one-clue'), said: h('div.one-said') };
    return { ...parts, shown: '', el: h('div.one-row', {}, h('b.one-value.display', {}, String(value)), parts.clue, parts.said) };
  });
  const secret = h('div.one-secret');
  const seats = d.seats.map((s) => {
    const p = byId(first, s.id);
    const el = { id: s.id, face: avatar(p), doing: h('div.one-doing'), score: h('b.display') };
    return { ...el, el: h('div.one-seat', {}, el.face, h('div.one-who', {}, h('div.nick', {}, p.nick), el.doing), el.score) };
  });
  root.append(note, h('div.one-rows', {}, ...rows.map((r) => r.el)), secret, h('div', { class: `one-seats ${d.seats.length > 8 ? 'one-many' : ''}` }, ...seats.map((s) => s.el)));
  let known = '';
  return (state: TvState) => {
    const now = state.view.data as WordView;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    const nick = (id: string) => byId(state, id).nick;
    replace(note, h('b', {}, `Word ${now.round} of ${now.rounds}. `), now.speaker ? `${nick(now.speaker)} thinks of a clue` : now.stage === 'guess' ? 'What is the word?' : 'Let us see');
    note.hidden = now.stage === 'result';
    rows.forEach((row, i) => {
      const clue = now.clues[i];
      const turn = now.stage === 'clue' ? now.clues.length : now.clues.length - 1;
      row.el.classList.toggle('one-now', i === turn && now.stage !== 'result');
      row.el.classList.toggle('one-later', i > turn);
      const key = JSON.stringify([clue, i === turn && now.stage]);
      if (key === row.shown) return;
      row.shown = key;
      row.clue.textContent = clue ? (clue.text ?? '(no clue)') : i === turn ? '...' : '';
      row.clue.classList.toggle('one-none', !!clue && !clue.text);
      replace(row.said, ...(clue?.right ?? []).map((id) => h('span.one-right', {}, avatar(byId(state, id)))), ...(clue?.wrong ?? []).map((w) => h('span', {}, w.text)));
    });
    if (now.secret && now.secret !== known) {
      known = now.secret;
      replace(secret, h('div.display', {}, now.secret));
      secret.classList.add('one-up');
    }
    now.seats.forEach((s, i) => {
      const seat = seats[i];
      seat.score.textContent = String(s.score);
      seat.doing.textContent = now.stage === 'result' ? (s.gained ? `+${s.gained}` : 'Nothing') : s.gives ? 'Gives clues' : s.solved ? 'Knows it' : now.stage === 'guess' ? (s.done ? 'Has guessed' : 'Is guessing') : 'Waits';
      seat.el.classList.toggle('one-gives', s.gives);
      seat.el.classList.toggle('one-solved', s.solved);
      seat.el.classList.toggle('away', !byId(state, s.id).connected);
      setMood(seat.face, now.stage === 'result' ? (s.gained ? 'happy' : 'sad') : s.solved ? 'happy' : 'idle');
    });
  };
};

export const onewordScenes: Record<string, Scene> = {
  'oneword:intro': introScene('In One Word', [
    ['One secret', 'One of you sees a secret word on the phone.'],
    ['One clue', 'That player writes a clue. Only one word.'],
    ['One guess', 'Everybody else guesses once. Then comes the next clue, for fewer points.'],
  ]),
  'oneword:word': word,
  'oneword:final': recordScene('No more words'),
};
