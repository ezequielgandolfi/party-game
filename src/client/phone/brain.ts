import type { BrainPhone } from '../../games/brain/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScreen, introScreen, scoresScreen, timeBar, writeForm } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';

const data = (s: PhoneState) => s.view.data as BrainPhone;

const write: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = timeBar(root);
  const flip = d.kind === 'flip';
  const form = writeForm(ctx, {
    action: 'answer', label: flip ? 'Something unique' : 'What the others write', send: 'Send', maxlength: 24, rows: 1,
  });
  root.append(h('p.fact', {}, d.text), flip && h('p.flip-note', {}, 'Flip round: be the only one!') || '', form.el);
  return (state) => {
    clock.set(state.view.timer);
    form.sent(data(state).submitted, 'You wrote:', flip ? 'Hope that nobody else did.' : 'Hope that the others did too.');
  };
};

const sort: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const title = h('h2');
  const list = h('div.choices');
  const tools = h('div.tool-row');
  root.append(title, list, tools);
  document.body.classList.add('full');
  let selected: number | undefined;
  let latest = first;

  const draw = () => {
    const d = data(latest);
    const chosen = d.groups.find((g) => g.id === selected);
    if (!chosen) selected = undefined;
    title.textContent = chosen ? 'Now tap the one that means the same' : 'Do two mean the same? Tap both';
    list.classList.toggle('many', d.groups.length > 5);
    replace(list, ...d.groups.map((g) =>
      h('button.choice', { class: `choice ${g.id === selected ? 'picked' : ''} ${g.struck ? 'struck' : ''}`, onclick: () => tap(g.id) },
        g.texts.join(' / '), h('small', {}, g.objected ? 'you say nonsense' : g.mine ? 'yours' : ''))));
    replace(tools,
      chosen && chosen.texts.length > 1 && h('button.quiet', { onclick: () => ctx.act('split', chosen.id) }, 'Split it'),
      chosen && d.kind === 'flip' && !chosen.mine &&
        h('button.quiet', { onclick: () => { selected = undefined; ctx.act('object', chosen.id); } }, chosen.objected ? 'It is fine' : 'Nonsense!'),
      !chosen && h('button.big', { disabled: d.ready, onclick: () => ctx.act('ready') }, d.ready ? 'Waiting for the others' : 'Looks right'),
      chosen && h('button.quiet', { onclick: () => tap(chosen.id) }, 'Cancel'));
  };
  const tap = (id: number) => {
    if (selected !== undefined && selected !== id) {
      ctx.act('join', [selected, id]);
      selected = undefined;
    } else selected = selected === id ? undefined : id;
    draw();
  };
  draw();
  const refit = fitScreen(root, '.choices, .choice');
  let shown = '';
  return (state) => {
    clock.set(state.view.timer);
    latest = state;
    const key = JSON.stringify([data(state).groups, data(state).ready]);
    if (key === shown) return;
    shown = key;
    draw();
    refit();
  };
};

const result: Screen = (root, first) => {
  const d = data(first);
  const mine = d.groups.find((g) => g.mine);
  root.append(h('div.score', {}, h('p', {}, mine ? `You wrote ${mine.texts.join(' / ')}` : 'You wrote nothing'),
    h('div.display', {}, `+${mine?.points ?? 0}`)));
};

export const brainScreens: Record<string, Screen> = {
  'brain:intro': introScreen,
  'brain:write': write,
  'brain:sort': sort,
  'brain:reveal': result,
  'brain:scores': scoresScreen('Nothing lately. Think like the others!'),
  'brain:final': finalScreen('Nothing lately. Unique, but last.'),
};
