import type { CluesPhone } from '../../games/clues/view.ts';
import { MAX_GUESS } from '../../games/clues/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { draftParts, tileText } from '../lib/clues.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { finalScreen, introScreen, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './clues.css';

const data = (s: PhoneState) => s.view.data as CluesPhone;
const nameOf = (s: PhoneState, id: string | undefined) => s.players.find((p) => p.id === id)?.name ?? 'Somebody';

const choose: Screen = (root, first, ctx) => {
  const { choices } = data(first);
  if (!choices) {
    root.append(h('p.lead', {}, `${nameOf(first, data(first).knower)} is choosing a secret. Get your thumbs ready.`));
    return;
  }
  const clock = timeBar(root);
  const buttons = choices.map((c, i) =>
    h('button.choice', { onclick: () => ctx.act('choose', i) }, c.text, h('small', {}, c.category)));
  root.append(h('h2', {}, 'Which secret will you explain?'), h('div.choices', {}, ...buttons));
  document.body.classList.add('full');
  fitScreen(root, '.choices, .choice');
  return (state) => clock.set(state.view.timer);
};

function machine(root: HTMLElement, first: PhoneState, ctx: PhoneContext) {
  const clock = timeBar(root);
  const sentence = h('div.clues-sentence');
  const tiles = h('div.clues-tiles');
  const back = h('button.quiet', { onclick: () => ctx.act('back') }, 'Start over') as HTMLButtonElement;
  const tools = h('div.tool-row', {}, back, h('button.quiet', { onclick: () => ctx.act('shuffle') }, 'New tiles'));
  root.append(h('div.clues-top', {}, h('div.clues-mine', {}, 'Your secret: ', h('b', {}, data(first).machine!.secret)), sentence), tiles, tools);
  document.body.classList.add('full');
  const refit = fitScreen(root, '.clues-tiles, .clues-tile');
  let drawn = '';
  return (state: PhoneState) => {
    clock.set(state.view.timer);
    const m = data(state).machine;
    const key = JSON.stringify(m);
    if (!m || key === drawn) return;
    drawn = key;
    back.disabled = !m.draft;
    if (!m.left) {
      replace(sentence, 'The machine is out of paper. Now you can only hope.');
      replace(tiles);
      tools.remove();
      return;
    }
    replace(sentence, ...(m.draft ? draftParts(m.draft) : ['Pick how your clue starts']));
    replace(tiles, ...m.tiles.map((t) => h('button.clues-tile', { onclick: () => ctx.act('tile', t) }, tileText(t))));
    refit();
  };
}

function guesser(root: HTMLElement, first: PhoneState, ctx: PhoneContext) {
  const clock = timeBar(root);
  const input = h('input', { maxlength: MAX_GUESS, placeholder: 'What is it?', autocomplete: 'off', autocapitalize: 'off', enterkeyhint: 'send', 'aria-label': 'Your guess' }) as HTMLInputElement;
  const send = () => {
    if (input.value.trim()) ctx.act('guess', input.value);
    input.value = '';
    input.focus();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    send();
  });
  const missed = h('p.clues-missed', {}, 'Guess as often as you like');
  // Without this, tapping the button closes the keyboard, and the next guess has to open it again.
  const button = h('button.big', { onpointerdown: (e: Event) => e.preventDefault(), onmousedown: (e: Event) => e.preventDefault(), onclick: send }, 'Guess');
  const box = h('div.write', {}, input, button, missed);
  root.append(h('p.fact', {}, `${data(first).category}. Read the clues on the TV.`), box);
  let count = 0;
  let done = false;
  return (state: PhoneState) => {
    clock.set(state.view.timer);
    const d = data(state);
    if (done) return;
    if (d.points !== undefined) {
      done = true;
      replace(root, h('div.score', {}, h('p', {}, 'You got it!'), h('div.display', {}, `+${d.points}`), h('p', {}, 'Say nothing. Enjoy it quietly.')));
    } else if (d.missed && d.missed.count !== count) {
      count = d.missed.count;
      missed.textContent = `Not "${d.missed.text}"`;
      replay(missed, 'bad');
    }
  };
}

const play: Screen = (root, first, ctx) => (data(first).mine ? machine : guesser)(root, first, ctx);

const reveal: Screen = (root, first) => {
  const { points = 0, mine } = data(first);
  const text = mine ? 'Your clues were worth' : points ? 'You got it!' : 'Not this time';
  root.append(h('div.score', {}, h('p', {}, text), h('div.display', {}, `+${points}`)));
};

export const cluesScreens: Record<string, Screen> = {
  'clues:intro': introScreen,
  'clues:choose': choose,
  'clues:play': play,
  'clues:reveal': reveal,
  'clues:scores': scoresScreen('Nothing yet. The machine is sorry.'),
  'clues:final': finalScreen('The machine did not understand you either.'),
};
