import type { Control } from '../../games/ship/controls.ts';
import type { ShipPhone } from '../../games/ship/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replay } from '../lib/dom.ts';
import { timeBar } from './bluff.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';

const data = (s: PhoneState) => s.view.data as ShipPhone;

function controlPanel(c: Control, ctx: PhoneContext) {
  const use = (to: unknown) => ctx.act('use', { id: c.id, to });
  const segments = (values: (string | number)[]) =>
    values.map((v) => ({ v, el: h('button.seg', { onclick: () => use(v) }, String(v)) }));

  if (c.kind === 'button') {
    const el = h('button.push', { onclick: () => { replay(el, 'pressed'); use(true); } }, c.verb);
    return { el: h('div.control', {}, h('b', {}, c.name), el), sync: () => {} };
  }
  if (c.kind === 'switch') {
    let on = c.on;
    const el = h('button.switch', { onclick: () => use(!on) }, h('i'), h('span'));
    return {
      el: h('div.control', {}, h('b', {}, c.name), el),
      sync: (next: Control) => {
        on = (next as typeof c).on;
        el.classList.toggle('on', on);
        el.lastElementChild!.textContent = on ? 'ON' : 'OFF';
      },
    };
  }
  const parts = segments(c.kind === 'dial' ? Array.from({ length: c.max + 1 }, (_, i) => i) : c.choices);
  return {
    el: h('div.control.wide', {}, h('b', {}, c.name), h('div.segs', {}, ...parts.map((p) => p.el))),
    sync: (next: Control) => parts.forEach((p) => p.el.classList.toggle('on', p.v === (next as typeof c).value)),
  };
}

const fly: Screen = (root, first, ctx) => {
  const d = data(first);
  const text = h('div.order-text');
  const order = h('div.order', {}, h('small', {}, 'Shout this out!'), text);
  const clock = timeBar(order);
  const panels = d.controls.map((c) => controlPanel(c, ctx));
  // An odd narrow control would sit alone in half a row, so it gets the whole row.
  const narrow = panels.filter((p) => !p.el.classList.contains('wide'));
  if (narrow.length % 2) narrow[narrow.length - 1].el.classList.add('wide');
  const board = h('div.board', { class: `board twist-${d.twist}` }, ...panels.map((p) => p.el));
  const count = h('span');
  const shield = h('button.shield-tap', { onpointerdown: () => ctx.act('tap') }, h('b.display', {}, 'Meteors!'), 'Tap tap tap!', count);
  root.append(order, board, shield);
  document.body.classList.add('full');
  fitScreen(root, '.control, .push, .seg');
  let orderId = 0;
  let resultId = 0;
  return (state) => {
    const now = data(state);
    now.controls.forEach((c, i) => panels[i].sync(c));
    text.textContent = now.order?.text ?? 'Waiting for the crew';
    clock.set(now.order?.timer);
    if (now.order && now.order.id !== orderId) {
      orderId = now.order.id;
      replay(text, 'fresh');
    }
    if (now.lastResult && now.lastResult.id !== resultId) {
      resultId = now.lastResult.id;
      order.classList.remove('ok', 'bad');
      replay(order, now.lastResult.ok ? 'ok' : 'bad');
    }
    root.classList.toggle('meteors', Boolean(now.meteor));
    const left = now.tapsNeeded - now.taps;
    count.textContent = left > 0 ? String(left) : 'Shield up! Help the others!';
  };
};

const message = (text: string): Screen => (root) => void root.append(h('p.lead', {}, text));

const ending = (text: string, retry: boolean): Screen => (root, first, ctx) => {
  root.append(h('p.lead', {}, text));
  if (retry) root.append(h('button.big', { onclick: () => ctx.act('retry') }, `Retry sector ${data(first).sector}`));
  if (first.me.vip) root.append(h('button.quiet', { onclick: () => ctx.act('room:end') }, 'Back to the lobby'));
};

export const shipScreens: Record<string, Screen> = {
  'ship:intro': message('Look at the TV. Norbert is explaining.'),
  'ship:fly': fly,
  'ship:clear': message('Nice flying! New controls are coming.'),
  'ship:won': ending('You landed! High fives all around.', false),
  'ship:lost': ending('The ship is in pieces. Tiny ones.', true),
};
