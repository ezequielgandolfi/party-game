import { CHIPS, MOST_DIGITS, showNumber, withUnit, type ClosestPhone } from '../../games/closest/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScreen, introScreen, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './closest.css';

const data = (s: PhoneState) => s.view.data as ClosestPhone;

const guess: Screen = (root, first, ctx) => {
  const { text, unit } = data(first);
  const clock = timeBar(root);
  document.body.classList.add('full');
  let typed = '';
  const display = h('output.closest-typed.display');
  const send = h('button.closest-key.closest-ok', { onclick: () => typed && ctx.act('guess', Number(typed)) }, 'OK') as HTMLButtonElement;
  const draw = () => {
    display.textContent = typed ? withUnit(Number(typed), unit) : '?';
    display.dataset.size = (display.textContent ?? '').length > 13 ? 'small' : '';
    send.disabled = !typed;
  };
  const key = (label: string, press: () => void, name = label) =>
    h('button.closest-key', { 'aria-label': name, onclick: () => { press(); draw(); } }, label);
  const digit = (n: number) => key(String(n), () => { if (typed.length < MOST_DIGITS) typed = String(Number(typed + n)); });
  const pad = h('div.closest-pad', {}, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit), key('⌫', () => { typed = typed.slice(0, -1); }, 'Delete'), digit(0), send);
  draw();
  root.append(h('div.closest-ask', {}, h('p.fact', {}, text), display), pad);
  fitScreen(root, '.closest-ask, .closest-pad');
  return (state) => {
    clock.set(state.view.timer);
    const { guess: sent } = data(state);
    if (sent !== undefined && root.contains(pad)) {
      root.replaceChildren(root.firstChild!, h('p.lead', {}, 'Your guess:'), h('div.answer', {}, withUnit(sent, unit)), h('p.lead', {}, 'Confident. I like that. It will not help.'));
    }
  };
};

const bet: Screen = (root, first, ctx) => {
  const { board, unit, guess: own } = data(first);
  const clock = timeBar(root);
  document.body.classList.add('full');
  let bets: number[] = [];
  const head = h('h2');
  const send = h('button.big.closest-send', { onclick: () => ctx.act('bet', bets) }, 'Place the bets') as HTMLButtonElement;
  const options = board.map(({ value, by, pays }) => {
    const chips = h('i');
    const names = by.map((id) => first.players.find((p) => p.id === id)!.name).join(', ');
    const el = h('button.closest-option', { onclick: () => {
      bets = bets.length < CHIPS ? [...bets, value] : [bets[1], value];
      draw();
    } }, h('b', {}, showNumber(value, unit)), h('span', {}, value === own ? 'You' : names), h('small', {}, `Pays ${pays}`), chips) as HTMLButtonElement;
    return { value, el, chips };
  });
  function draw() {
    const left = CHIPS - bets.length;
    head.textContent = left ? `Which is closest? ${left} chip${left > 1 ? 's' : ''} left` : 'Tap again to move a chip';
    send.disabled = left > 0;
    for (const { value, el, chips } of options) {
      const count = bets.filter((b) => b === value).length;
      el.classList.toggle('picked', count > 0);
      replace(chips, ...Array.from({ length: count }, () => h('em')));
    }
  }
  draw();
  root.append(head, h('div.closest-options', { 'data-many': board.length > 5 ? '' : undefined }, ...options.map((o) => o.el)), send);
  fitScreen(root, '.closest-options, .closest-option');
  return (state) => {
    clock.set(state.view.timer);
    const placed = data(state).bets;
    if (!placed) return;
    bets = placed;
    draw();
    head.textContent = 'Your chips are on the table';
    send.remove();
    for (const o of options) o.el.disabled = true;
  };
};

const reveal: Screen = (root) => {
  const box = h('div.score', {}, h('p.lead', {}, 'Look at the TV!'));
  root.append(box);
  return (state) => {
    const { points, answer, unit } = data(state);
    if (points === undefined) return;
    replace(box, h('p', {}, `The answer: ${withUnit(answer!, unit)}`), h('div.display', {}, `+${points}`),
      h('p', {}, points ? 'Money well placed.' : 'Your chips are gone.'));
  };
};

export const closestScreens: Record<string, Screen> = {
  'closest:intro': introScreen,
  'closest:guess': guess,
  'closest:bet': bet,
  'closest:reveal': reveal,
  'closest:scores': scoresScreen('Nothing this round.'),
  'closest:final': finalScreen('Close. In spirit.'),
};
