import type { AccusationPhone } from '../../games/common/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './accuse.css';

interface AccuseOptions {
  title: string;
  /** For players without a vote. */
  waiting: string;
  /** The button that accuses nobody. */
  nobody?: string;
  /** A short extra line for a suspect, such as "In the kitchen". */
  note?(id: string, state: PhoneState): string | undefined;
  /** Where the vote is in the data of the view. */
  from?(data: any): AccusationPhone;
}

/** Faces to accuse somebody of an `Accusation`. Sends the action `accuse` with an id, or with `nobody`. */
export const accuseScreen = ({ title, waiting, nobody = 'Nobody', note, from = (d) => d }: AccuseOptions): Screen => (root, first, ctx) => {
  const clock = timeBar(root);
  const { suspects, nobody: none } = from(first.view.data);
  document.body.classList.add('full');
  if (!suspects.length) {
    root.append(h('p.lead', {}, waiting));
    return (state) => clock.set(state.view.timer);
  }
  const head = h('h2', {}, title);
  const people = suspects.map((id) => first.players.find((p) => p.id === id)!);
  const buttons = people.map((p) => h('button.accuse-one', { onclick: () => ctx.act('accuse', p.id), 'data-id': p.id },
    avatar(p), h('span', {}, h('b', { 'data-long': p.name.length > 9 }, p.name), note?.(p.id, first) && h('small', {}, note(p.id, first)))) as HTMLButtonElement);
  const skip = none && h('button.accuse-none', { onclick: () => ctx.act('accuse', 'nobody'), 'data-id': 'nobody' }, nobody) as HTMLButtonElement;
  root.append(head, h('div.accuse-all', { 'data-many': people.length > 6, 'data-few': people.length < 5 }, ...buttons));
  if (skip) root.append(skip);
  fitScreen(root, '.accuse-all, .accuse-one');
  return (state) => {
    clock.set(state.view.timer);
    const { vote } = from(state.view.data);
    if (vote) head.textContent = 'You have decided. Waiting for the others.';
    for (const b of [...buttons, ...(skip ? [skip] : [])]) {
      b.disabled = Boolean(vote);
      b.classList.toggle('picked', b.dataset.id === vote);
    }
  };
};
