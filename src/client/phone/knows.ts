import type { KnowsPhone } from '../../games/knows/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './knows.css';

const data = (s: PhoneState) => s.view.data as KnowsPhone;

const choices = (options: string[], choose: (i: number) => void) =>
  options.map((text, i) => h('button.choice', { onclick: () => choose(i) }, text) as HTMLButtonElement);

const answer: Screen = (root, first, ctx) => {
  const { own } = data(first);
  const clock = timeBar(root);
  const box = h('div.choices', {}, ...choices(own!.options, (i) => ctx.act('answer', i)));
  root.append(h('h2', {}, own!.of > 1 ? `About you, ${own!.number} of ${own!.of}` : 'About you'), h('p.fact', {}, own!.text), box);
  document.body.classList.add('full');
  fitScreen(root, '.choices, .choice');
  return (state) => {
    clock.set(state.view.timer);
    if (data(state).own?.answered === undefined) return;
    root.replaceChildren(root.firstChild!, h('p.lead', {}, 'That is everything. Now wait for the others, and look innocent.'));
  };
};

const guess: Screen = (root, first, ctx) => {
  const { ask, mine, truth, canBeSure } = data(first);
  const clock = timeBar(root);
  const star = first.players.find((p) => p.id === ask!.star)!;
  document.body.classList.add('full');
  let sure = false;
  let buttons: HTMLButtonElement[] = [];
  if (mine) {
    root.append(h('p.fact', {}, ask!.text), h('p.lead', {}, 'You said:'), h('div.answer', {}, ask!.options[truth!]), h('p.lead', {}, 'Do not help them. Not even with your face.'));
  } else {
    buttons = choices(ask!.options, (option) => ctx.act('pick', { option, sure }));
    const toggle = h('button.knows-toggle', { 'aria-pressed': 'false', onclick: () => {
      sure = !sure;
      toggle.setAttribute('aria-pressed', String(sure));
      toggle.textContent = sure ? 'Sure! 2000 or -500' : 'I am sure (once per game)';
    } }, 'I am sure (once per game)');
    root.append(h('h2', {}, `What did ${star.name} say?`), h('p.fact', {}, ask!.text), h('div.choices', {}, ...buttons));
    if (canBeSure) root.append(toggle);
    fitScreen(root, '.choices, .choice');
  }
  let shown = false;
  return (state) => {
    clock.set(state.view.timer);
    const d = data(state);
    if (d.picked !== undefined) {
      root.querySelector('.knows-toggle')?.remove();
      buttons.forEach((b, i) => {
        b.disabled = true;
        b.classList.toggle('picked', i === d.picked);
      });
    }
    if (d.points === undefined || shown) return;
    shown = true;
    const text = mine ? (d.points ? 'They know you' : 'Nobody knows you') : d.points > 0 ? 'You were right' : d.picked === undefined ? 'You said nothing' : 'Not right';
    replace(root, h('div.score', {}, h('p', {}, text), h('div.display', {}, d.points > 0 ? `+${d.points}` : String(d.points))));
  };
};

export const knowsScreens: Record<string, Screen> = {
  'knows:intro': introScreen,
  'knows:answer': answer,
  'knows:guess': guess,
  'knows:scores': (root, first, ctx) => (data(first).score ? scoresScreen('Keep listening.') : message('No points yet. Look at the TV.'))(root, first, ctx),
  'knows:final': finalScreen('Have you all met?'),
};
