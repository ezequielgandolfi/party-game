import type { FinalPhone, PodiumPhone, ScorePhone, VotePhone } from '../../games/common/view.ts';
import { Clock } from '../lib/clock.ts';
import { h, replace } from '../lib/dom.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';

export const message = (text: string): Screen => (root) => void root.append(h('p.lead', {}, text));

export const introScreen = message('Look at the TV. Norbert is explaining.');

export function timeBar(root: HTMLElement) {
  const fill = h('i');
  const bar = h('div.time-bar', {}, fill);
  root.append(bar);
  return new Clock(bar, (left, total) => {
    fill.style.transform = `scaleX(${left / total})`;
    bar.classList.toggle('hot', left < 10_000);
  });
}

interface WriteOptions {
  action: string;
  label: string;
  send: string;
  maxlength: number;
  rows?: number;
  /** Text of the button that lets Norbert write it. */
  suggest?: string;
}

/** A text box with a send button. Call `sent` with what the server accepted. */
export function writeForm(ctx: PhoneContext, { action, label, send, maxlength, rows = 2, suggest }: WriteOptions) {
  const input = h('textarea', { maxlength, rows, placeholder: label, autocomplete: 'off', 'aria-label': label }) as HTMLTextAreaElement;
  const submit = () => input.value.trim() && ctx.act(action, input.value);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  });
  const el = h('div.write', {}, input, h('button.big', { onclick: submit }, send),
    suggest && h('button.quiet', { onclick: () => ctx.act('suggest') }, suggest));
  let done = false;
  return {
    el,
    sent(text: string | undefined, before: string, after: string) {
      if (!text || done) return;
      done = true;
      replace(el, h('p.lead', {}, before), h('div.answer', {}, text), h('p.lead', {}, after));
    },
  };
}

/** Buttons for a `LieRound` vote. */
export const voteScreen = (title: string, head?: (state: Parameters<Screen>[1]) => HTMLElement): Screen => (root, first, ctx) => {
  const clock = timeBar(root);
  const { options } = first.view.data as VotePhone;
  const buttons = options.map((o) =>
    ({ id: o.id, el: h('button.choice', { disabled: o.mine, onclick: () => ctx.act('vote', o.id) }, o.text, o.mine && h('small', {}, 'your lie')) as HTMLButtonElement }));
  if (head) root.append(head(first));
  root.append(h('h2', {}, title), h('div.choices', { class: `choices${buttons.length > 6 ? ' many' : ''}` }, ...buttons.map((b) => b.el)));
  document.body.classList.add('full');
  fitScreen(root, '.choices, .choice');
  return (state) => {
    clock.set(state.view.timer);
    const { voted } = state.view.data as VotePhone;
    if (voted === undefined) return;
    for (const b of buttons) {
      b.el.disabled = true;
      b.el.classList.toggle('picked', b.id === voted);
    }
  };
};

const ORDINALS = ['', '1st', '2nd', '3rd'];
export const scoresScreen = (nothing: string): Screen => (root, first) => {
  const d = first.view.data as ScorePhone;
  root.append(h('div.score', {}, h('p', {}, `You are ${ORDINALS[d.rank] ?? `${d.rank}th`} with`), h('div.display', {}, String(d.score)),
    h('p', {}, d.gained ? `+${d.gained} this round` : nothing)));
};

export const toLobby = (ctx: PhoneContext) => h('button.big', { onclick: () => ctx.act('room:end') }, 'Back to the lobby');

export const finalScreen = (nothing: string): Screen => (root, first, ctx) => {
  scoresScreen(nothing)(root, first, ctx);
  if (first.me.vip) root.append(toLobby(ctx));
};

/** For games that keep records, also for 1 player. */
export const recordScreen = (nothing: string): Screen => (root, first, ctx) => {
  const { record, alone, score } = first.view.data as FinalPhone;
  if (alone) root.append(h('div.score', {}, h('p', {}, record.beaten ? 'A new record' : 'You finished with'), h('div.display', {}, String(score))));
  else scoresScreen(nothing)(root, first, ctx);
  root.append(h('p.lead', {}, `You ${record.note}.${record.beaten && !alone ? ' Your new record!' : record.best > score ? ` Your record is ${record.best}.` : ''}`));
  if (first.me.vip) root.append(toLobby(ctx));
};

/** For games without points. The winner sees `praise`. */
export const podiumScreen = (praise: string): Screen => (root, first, ctx) => {
  const { place, note } = first.view.data as PodiumPhone;
  root.append(h('div.score', {}, h('p', {}, 'You finished'), h('div.display', {}, ORDINALS[place] ?? `${place}th`),
    h('p', {}, place === 1 ? praise : note)));
  if (first.me.vip) root.append(toLobby(ctx));
};
