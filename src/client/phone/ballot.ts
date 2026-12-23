import type { BallotPhone } from '../../games/common/view.ts';
import { h } from '../lib/dom.ts';
import { timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './ballot.css';

const MEDALS = ['gold', 'silver'];

/**
 * Buttons for a `Ballot`: tap the favourite first, then the second one. A single favourite is sent with one tap.
 * Without a vote, it shows `waiting`.
 */
export const ballotScreen = (title: string, waiting: string, mine = 'yours'): Screen => (root, first, ctx) => {
  const clock = timeBar(root);
  const { options, medals } = first.view.data as BallotPhone;
  document.body.classList.add('full');
  if (!medals) {
    root.append(h('p.lead', {}, waiting));
    return (state) => clock.set(state.view.timer);
  }
  let picked: number[] = [];
  let given = false;
  const head = h('h2', {}, title);
  const buttons = options.map((o) => ({ ...o, el: h('button.choice.ballot-choice', { disabled: o.mine, onclick: () => choose(o.id) },
    o.text, o.mine && h('small', {}, mine)) as HTMLButtonElement }));
  const send = h('button.big.ballot-send', { onclick: () => ctx.act('vote', picked) }, 'Give the medals') as HTMLButtonElement;
  root.append(head, h('div.choices', { class: `choices ${buttons.length > 6 ? 'many' : buttons.length > 4 ? 'some' : ''}` }, ...buttons.map((b) => b.el)));
  if (medals > 1) root.append(send);
  fitScreen(root, '.choices, .choice');

  function draw() {
    for (const { id, el, mine: own } of buttons) {
      const at = picked.indexOf(id);
      el.classList.toggle('picked', at >= 0);
      el.dataset.medal = medals > 1 && at >= 0 ? MEDALS[at] : '';
      el.disabled = own || given;
    }
    send.disabled = given || picked.length < medals;
    if (given) head.textContent = 'Thank you. Waiting for the others.';
    else if (medals > 1) head.textContent = picked.length === 1 ? 'And your second favourite?' : title;
  }
  function choose(id: number) {
    if (medals === 1) {
      ctx.act('vote', [id]);
      return;
    }
    if (picked.includes(id)) picked = picked.filter((p) => p !== id);
    else if (picked.length < medals) picked = [...picked, id];
    draw();
  }
  draw();
  return (state) => {
    clock.set(state.view.timer);
    const sent = (state.view.data as BallotPhone).given;
    if (!sent || given) return;
    given = true;
    picked = sent;
    draw();
  };
};
