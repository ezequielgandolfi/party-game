import { QUESTIONS, THINGS } from '../../games/thinking/things.ts';
import type { ThinkingPhone } from '../../games/thinking/view.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './thinking.css';

const ANSWERS = { yes: 'Yes', no: 'No', maybe: 'It depends' };
const NAMES = THINGS.map((t) => t.id).sort((a, b) => a.localeCompare(b));

/** First what starts with it, then what has a word that does, then anything with these letters. */
function matches(typed: string) {
  const text = typed.trim().toLowerCase();
  if (!text) return [];
  const rank = (name: string) => {
    const n = name.toLowerCase();
    return n === text ? 0 : n.startsWith(text) ? 1 : n.includes(` ${text}`) ? 2 : n.includes(text) ? 3 : 4;
  };
  return NAMES.map((name) => ({ name, r: rank(name) })).filter((x) => x.r < 4).sort((a, b) => a.r - b.r).slice(0, 8).map((x) => x.name);
}

const think: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const title = h('h2');
  const middle = h('div.thinking-middle');
  const know = h('button.thinking-know', { onclick: () => open(true) }) as HTMLButtonElement;
  const input = h('input', { type: 'text', maxlength: 24, placeholder: 'What is it?', autocomplete: 'off', 'aria-label': 'What is it?' }) as HTMLInputElement;
  const found = h('div.thinking-found');
  const body = h('div.thinking-body', {}, title, middle, know);
  const guess = h('div.thinking-guess', {}, h('div.thinking-bar', {}, input, h('button', { onclick: () => open(false) }, 'Back')), found);
  root.append(body, guess);
  const fit = fitScreen(root, '.thinking-body, .thinking-middle, .thinking-middle button');
  let guessing = false;
  let shown = '';

  function look() {
    const names = matches(input.value);
    replace(found, ...names.map((name) => h('button', { onclick: () => {
      ctx.act('guess', name);
      open(false);
    } }, name)), !names.length && h('p', {}, input.value.trim() ? 'Norbert does not know that word.' : 'Type the first letters, then tap it.'));
    while (found.children.length > 1 && found.scrollHeight > found.clientHeight + 1) found.lastElementChild!.remove();
  }
  function open(yes: boolean) {
    guessing = yes;
    root.classList.toggle('thinking-guessing', yes);
    if (yes) {
      input.value = '';
      look();
      input.focus();
    } else {
      input.blur();
      fit();
    }
  }
  input.addEventListener('input', look);
  const watch = () => (root.isConnected ? guessing && look() : removeEventListener('resize', watch));
  addEventListener('resize', watch);

  return (state) => {
    const d = state.view.data as ThinkingPhone;
    clock.set(state.view.timer);
    bar.style.visibility = state.view.timer && !(d.stage === 'last' && (d.solved || d.choice)) ? '' : 'hidden';
    const canGuess = (d.stage === 'ask' || d.stage === 'answer') && !d.solved && !d.missed && d.asked.length > 0;
    if (guessing && !canGuess) open(false);
    know.style.display = d.stage === 'ask' || d.stage === 'answer' ? '' : 'none';
    know.disabled = !canGuess;
    know.textContent = d.solved ? 'You know it. Say nothing.' : d.missed ? `It is not: ${d.missed}` : `I know it! (${d.worth} points)`;
    const key = [d.round, d.stage, d.asked.length, d.offers?.join(), d.solved, d.missed, d.choice].join('|');
    if (key === shown) return;
    shown = key;
    const last = d.asked[d.asked.length - 1];
    const latest = last && h('div.thinking-latest', {}, h('p', {}, QUESTIONS[last.q]), h('b', { class: `thinking-${last.answer}` }, ANSWERS[last.answer]));
    const wait = (text: string) => h('p.thinking-text', {}, text);
    middle.className = 'thinking-middle';
    if (d.stage === 'start') {
      title.textContent = `Thing ${d.round + 1}`;
      replace(middle, wait('Norbert is thinking. It takes a while.'));
    } else if (d.offers) {
      title.textContent = 'What do you ask?';
      middle.classList.add('thinking-grid');
      replace(middle, ...d.offers.map((q) => h('button', { onclick: () => ctx.act('ask', q) }, QUESTIONS[q])));
    } else if (d.stage === 'last' && !d.solved && !d.choice) {
      title.textContent = 'Last chance. It is one of these:';
      middle.classList.add('thinking-grid');
      replace(middle, ...d.options!.map((name) => h('button', { onclick: () => ctx.act('choose', name) }, name)));
    } else if (d.stage === 'reveal') {
      title.textContent = d.points ? `${d.points} points` : 'No points';
      replace(middle, wait('He was thinking of this:'), h('div.thinking-thing.display', {}, d.thing!));
    } else {
      title.textContent = d.stage === 'last' ? 'Wait for the others' : d.stage === 'answer' ? `Question ${d.asked.length}` : 'The next question is coming';
      replace(middle, d.stage === 'last' ? wait(d.solved ? 'You already know it.' : `You said: ${d.choice}`) : latest || wait('Somebody asks the first question.'));
    }
    fit();
  };
};

export const thinkingScreens: Record<string, Screen> = {
  'thinking:intro': introScreen,
  'thinking:think': think,
  'thinking:final': recordScreen('You read nothing at all'),
};
