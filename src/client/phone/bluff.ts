import type { BluffPhone } from '../../games/bluff/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { Clock } from '../lib/clock.ts';
import { h, replace } from '../lib/dom.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';

const data = (s: PhoneState) => s.view.data as BluffPhone;

const lookUp = (text: string): Screen => (root) => void root.append(h('p.lead', {}, text));

export function timeBar(root: HTMLElement) {
  const fill = h('i');
  const bar = h('div.time-bar', {}, fill);
  root.append(bar);
  return new Clock(bar, (left, total) => {
    fill.style.transform = `scaleX(${left / total})`;
    bar.classList.toggle('hot', left < 10_000);
  });
}

const question = (text: string) => h('p.fact', {}, text.replace('____', '______'));

const lie: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const input = h('textarea', { maxlength: 40, rows: 2, placeholder: 'Your fake answer', autocomplete: 'off', 'aria-label': 'Your fake answer' }) as HTMLTextAreaElement;
  const send = () => input.value.trim() && ctx.act('lie', input.value);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      send();
    }
  });
  const form = h('div.write', {}, input, h('button.big', { onclick: send }, 'Send my lie'),
    h('button.quiet', { onclick: () => ctx.act('suggest') }, 'Norbert, write one for me'));
  root.append(question(data(first).text), form);
  let sent = false;
  return (state) => {
    clock.set(state.view.timer);
    const { submitted } = data(state);
    if (!submitted || sent) return;
    sent = true;
    replace(form, h('p.lead', {}, 'Your lie:'), h('div.answer', {}, submitted), h('p.lead', {}, 'Now act natural.'));
  };
};

const vote: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const buttons = data(first).options.map((o) =>
    ({ id: o.id, el: h('button.choice', { disabled: o.mine, onclick: () => ctx.act('vote', o.id) }, o.text, o.mine && h('small', {}, 'your lie')) as HTMLButtonElement }));
  root.append(question(data(first).text), h('h2', {}, 'Which one is true?'), h('div.choices', { class: `choices${buttons.length > 6 ? ' many' : ''}` }, ...buttons.map((b) => b.el)));
  document.body.classList.add('full');
  fitScreen(root, '.choices, .choice');
  return (state) => {
    clock.set(state.view.timer);
    const { voted } = data(state);
    if (voted === undefined) return;
    for (const b of buttons) {
      b.el.disabled = true;
      b.el.classList.toggle('picked', b.id === voted);
    }
  };
};

const ORDINALS = ['', '1st', '2nd', '3rd'];
const scores: Screen = (root, first) => {
  const d = data(first);
  root.append(h('div.score', {}, h('p', {}, `You are ${ORDINALS[d.rank] ?? `${d.rank}th`} with`), h('div.display', {}, String(d.score)),
    h('p', {}, d.gained ? `+${d.gained} this round` : 'Nothing this round. Lie better!')));
};

const final: Screen = (root, first, ctx) => {
  scores(root, first, ctx);
  if (!first.me.vip) return;
  root.append(h('button.big', { onclick: () => ctx.act('room:end') }, 'Back to the lobby'));
};

export const bluffScreens: Record<string, Screen> = {
  'bluff:intro': lookUp('Look at the TV. Norbert is explaining.'),
  'bluff:lie': lie,
  'bluff:vote': vote,
  'bluff:reveal': lookUp('Look at the TV!'),
  'bluff:scores': scores,
  'bluff:final': final,
};
