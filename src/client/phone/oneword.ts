import { MAX_CLUE, MAX_GUESS, VALUES, type WordPhone } from '../../games/oneword/view.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './oneword.css';

const word: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const secret = h('div.one-secret');
  const swap = h('button.one-swap', { onclick: () => ctx.act('swap') }, 'Another word');
  const clues = h('div.one-clues');
  const title = h('h2.one-title');
  const input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send' }) as HTMLInputElement;
  const form = h('form.one-form', { onsubmit: (e: Event) => {
    e.preventDefault();
    if (input.value.trim()) ctx.act(gives ? 'clue' : 'guess', input.value);
  } }, input, h('button', { type: 'submit' }, 'Send'));
  root.append(h('div.one-body', {}, secret, clues, title, form, swap));
  const fit = fitScreen(root, '.one-body, .one-secret, .one-clues');
  let { gives } = first.view.data as WordPhone;
  let question = '';
  return (state) => {
    const d = state.view.data as WordPhone;
    ({ gives } = d);
    const name = (id: string) => state.players.find((p) => p.id === id)?.name ?? 'Somebody';
    clock.set(state.view.timer);
    bar.style.visibility = state.view.timer ? '' : 'hidden';
    // Only a new question empties the box, so nobody loses what they are typing.
    const asks = `${d.stage}${d.turn}`;
    if (d.asked && asks !== question) {
      question = asks;
      input.value = '';
      input.maxLength = gives ? MAX_CLUE : MAX_GUESS;
      input.placeholder = gives ? 'One word' : 'Your guess';
      input.setAttribute('aria-label', input.placeholder);
      form.hidden = false;
      input.focus();
    }
    form.hidden = !d.asked;
    replace(secret, d.secret && h('small', {}, d.stage === 'result' ? 'The word was' : 'The secret word'), d.secret && h('b', {}, d.secret));
    secret.hidden = !d.secret;
    swap.hidden = !d.canSwap || !d.asked;
    replace(clues, ...d.clues.map((c) => h('span', {}, c)));
    clues.hidden = !d.clues.length;
    const worth = VALUES[Math.min(d.turn, VALUES.length - 1)];
    title.textContent = d.stage === 'result' ? (d.gained ? `+${d.gained} points` : 'No points this time')
      : d.asked ? (gives ? `Clue ${d.turn + 1} of ${VALUES.length}. One word.` : `What is it? ${worth} points`)
        : d.solved ? 'You know it! Do not say it.' : gives ? (d.stage === 'clue' ? `${name(d.speaker)} writes the next clue` : 'They are guessing')
          : d.stage === 'clue' ? `${name(d.speaker)} thinks of a clue` : d.guess ? `You said ${d.guess}` : 'Look at the TV';
    fit();
  };
};

export const onewordScreens: Record<string, Screen> = {
  'oneword:intro': introScreen,
  'oneword:word': word,
  'oneword:final': recordScreen('Words failed you'),
};
