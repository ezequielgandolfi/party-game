import type { AlibiPhone } from '../../games/alibi/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar, writeForm } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './alibi.css';

const data = (s: PhoneState) => s.view.data as AlibiPhone;
const nameOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!.name;
const lead = (text: string) => h('p.lead', {}, text);

const plot: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = timeBar(root);
  document.body.classList.add('full');
  if (d.role === 'suspect') {
    const partner = nameOf(first, d.suspects.find((id) => id !== first.me.id)!);
    root.append(h('div.alibi-plot', {}, h('h2', {}, 'You are a suspect!'), h('p', {}, d.crime), h('p', {}, 'But you were ', h('b', {}, d.place), ` with ${partner}.`),
      h('p.alibi-tip', {}, `Find ${partner} and agree on the details: the food, the weather, the people, what went wrong.`)),
    h('button.big.alibi-send', { onclick: () => ctx.act('ready') }, 'We are both ready'));
    fitScreen(root, '.alibi-plot');
    return (state) => clock.set(state.view.timer);
  }
  let chosen: string[] = [];
  const send = h('button.big.alibi-send', { onclick: () => ctx.act('questions', chosen) }) as HTMLButtonElement;
  const options = d.options.map(({ id, text }) => ({ id, el: h('button.choice', { onclick: () => {
    chosen = chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id].slice(-d.picks);
    draw();
  } }, text) }));
  function draw() {
    const left = d.picks - chosen.length;
    for (const { id, el } of options) el.classList.toggle('picked', chosen.includes(id));
    send.disabled = left > 0;
    send.textContent = left ? `Pick ${left} more` : left === 0 && d.picks === 1 ? 'Ask this' : 'Ask these';
  }
  draw();
  root.append(h('h2.alibi-head', {}, 'What will they forget to agree on?'), h('div.choices', {}, ...options.map((o) => o.el)), send);
  fitScreen(root, '.choices, .choice');
  return (state) => {
    clock.set(state.view.timer);
    if (data(state).chosen && root.contains(send)) root.replaceChildren(root.firstChild!, lead('Good questions. Now watch the suspects closely.'));
  };
};

const ask: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = timeBar(root);
  if (d.role === 'detective') {
    root.append(lead('They are answering. Make sure that nobody whispers.'));
    return (state) => clock.set(state.view.timer);
  }
  const form = writeForm(ctx, { action: 'answer', label: 'Your answer', send: 'Send', maxlength: 40, rows: 1 });
  root.append(h('p.fact', {}, d.question), form.el);
  return (state) => {
    clock.set(state.view.timer);
    form.sent(data(state).answer, 'You said:', 'Hope that your partner remembers.');
  };
};

const compare: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = timeBar(root);
  document.body.classList.add('full');
  if (d.role === 'suspect' || !first.view.timer) {
    root.append(lead(d.role === 'suspect' ? 'Now they compare. Stay calm.' : 'Look at the TV.'));
    return (state) => clock.set(state.view.timer);
  }
  const buttons = ([[true, 'Same story'], [false, 'Contradiction']] as const).map(([value, text]) => ({ value, el: h('button.choice', { onclick: () => ctx.act('same', value) }, text) as HTMLButtonElement }));
  root.append(h('div.alibi-compare', {}, h('p', {}, d.question), ...d.answers!.map((a) => h('div.answer', {}, a))), h('div.alibi-buttons', {}, ...buttons.map((b) => b.el)));
  fitScreen(root, '.alibi-compare');
  return (state) => {
    clock.set(state.view.timer);
    const { same } = data(state);
    if (same === undefined) return;
    for (const b of buttons) {
      b.el.disabled = true;
      b.el.classList.toggle('picked', b.value === same);
    }
  };
};

const verdict: Screen = (root, first) => {
  const { points = 0 } = data(first);
  root.append(h('div.score', {}, h('p', {}, points ? 'This case brought you' : 'Nothing for you in this case'), h('div.display', {}, `+${points}`)));
};

export const alibiScreens: Record<string, Screen> = {
  'alibi:intro': introScreen,
  'alibi:plot': plot,
  'alibi:ask': ask,
  'alibi:compare': compare,
  'alibi:answer': message('Look at the TV!'),
  'alibi:verdict': verdict,
  'alibi:scores': scoresScreen('Nothing this time. Suspicious.'),
  'alibi:final': finalScreen('The case is closed.'),
};
