import { LEVELS, WORD_MS, type LettersTv } from '../../games/letters/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { tiles } from '../lib/letters.ts';
import * as audio from './audio.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './letters.css';

const word: Scene = (root, first) => {
  const d = first.view.data as LettersTv;
  const clock = first.view.timer && timerBadge(root);
  const ladder = h('div.letters-ladder.letters-ask', {}, tiles(d.from), h('p', {}, 'into'), tiles(d.to));
  const note = h('p.letters-note');
  const height = Math.min(100, Math.floor(620 / d.seats.length) - 7);
  const rows = d.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const best = h('b.display');
    const gain = h('small');
    return { face, best, gain, el: h('div.letters-row', { style: `height:${height}px` }, face, h('span', {}, p.nick), best, gain) };
  });
  root.append(ladder, h('div.letters-side', {}, h('div.round-tag', {}, `Word ${d.round} of ${LEVELS.length}`), note, ...rows.map((r) => r.el)));

  let replayed = false;
  const replay = (route: string[]) => {
    replayed = true;
    const words = [d.from, ...route];
    ladder.classList.remove('letters-ask');
    ladder.style.fontSize = `${Math.min(110, Math.floor(800 / words.length / 1.4))}px`;
    const steps = words.map((w, i) => tiles(w, words[i - 1]));
    steps.slice(1, -1).forEach((el) => (el.style.visibility = 'hidden'));
    replace(ladder, ...steps);
    steps.slice(1).forEach((el, i) => setTimeout(() => {
      if (!root.isConnected) return;
      el.style.visibility = '';
      el.classList.add('letters-step');
      audio.sfx('card');
    }, 900 + i * WORD_MS));
  };
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as LettersTv;
    if (now.over && !replayed) {
      root.querySelector('.timer')?.remove();
      replay(now.shortest!);
    }
    note.textContent = now.over ? `One of the shortest ways has ${now.shortest!.length} steps` : 'Change one letter at a time. Every step has to be a word.';
    now.seats.forEach((s, i) => {
      const { face, best, gain, el } = rows[i];
      best.textContent = s.best ? String(s.best) : '';
      gain.textContent = now.over ? `+${s.gained}` : s.done ? 'done' : s.best ? 'steps' : 'thinking...';
      el.classList.toggle('letters-first', s.id === now.first);
      el.classList.toggle('away', !byId(state, s.id).connected);
      setMood(face, now.over ? (s.gained ? 'happy' : 'sad') : s.done ? 'happy' : 'idle');
    });
  };
};

export const lettersScenes: Record<string, Scene> = {
  'letters:intro': introScene('One Letter Off', [
    ['Tap', 'Choose a letter of your word, and then another one for it.'],
    ['Arrive', 'Every step has to be a word. You go on until you have the last one.'],
    ['Improve', 'Fewer steps, more points. Keep looking for a shorter way.'],
  ]),
  'letters:word': word,
  'letters:final': recordScene('The dictionary is closed'),
};
