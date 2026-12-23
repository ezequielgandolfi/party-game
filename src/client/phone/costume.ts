import { COSTUMES, type CostumeId } from '../../games/costume/costumes.ts';
import { CLAIMS, type CostumePhone } from '../../games/costume/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { costumeSvg } from '../lib/costumes.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import './costume.css';

const data = (s: PhoneState) => s.view.data as CostumePhone;
const tellerName = (s: PhoneState) => s.players.find((p) => p.id === data(s).teller)!.name;
const card = (id: CostumeId, tag: string, props = {}) => h(`${tag}.costume-item`, props, h('i', { html: costumeSvg(id) }), h('b', {}, COSTUMES[id]));

const vision: Screen = (root, first) => {
  const d = data(first);
  document.body.classList.add('full');
  if (!d.mine) {
    root.append(h('p.lead', {}, `${tellerName(first)} is looking into the crystal ball. Watch that face.`));
    return;
  }
  root.append(h('h2', {}, 'Remember these! Show nobody'),
    h('div.costume-grid.costume-vision', { 'data-count': d.vision!.length > 4 ? 'many' : 'few' }, ...d.vision!.map((c) => card(c, 'div'))));
};

const claim: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = timeBar(root);
  document.body.classList.add('full');
  if (!d.mine) {
    root.append(h('p.lead', {}, `${tellerName(first)} will say which two costumes are dangerous. It may be a lie.`));
    return (state) => clock.set(state.view.timer);
  }
  let chosen: CostumeId[] = [];
  const send = h('button.big.costume-send', { disabled: true, onclick: () => ctx.act('claim', chosen) }) as HTMLButtonElement;
  const items = d.board.map((c) => {
    const el = card(c, 'button', { onclick: () => {
      chosen = chosen.includes(c) ? chosen.filter((other) => other !== c) : [...chosen, c].slice(-CLAIMS);
      draw();
    } });
    return { c, el };
  });
  function draw() {
    for (const { c, el } of items) el.classList.toggle('picked', chosen.includes(c));
    send.disabled = chosen.length !== CLAIMS;
    send.textContent = chosen.length === CLAIMS ? 'Tell everybody' : `Pick ${CLAIMS - chosen.length} more`;
  }
  draw();
  root.append(h('h2', {}, 'Say that you saw two. True or not'), h('div.costume-grid', {}, ...items.map((i) => i.el)), send);
  return (state) => {
    clock.set(state.view.timer);
    if (data(state).claimed) root.replaceChildren(root.firstChild!, h('p.lead', {}, 'Said. Now keep a straight face.'));
  };
};

const choose: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = timeBar(root);
  document.body.classList.add('full');
  if (d.mine) {
    root.append(h('p.lead', {}, 'They are choosing their costumes. You may talk. You may lie.'));
    return (state) => clock.set(state.view.timer);
  }
  const items = d.board.map((c) => {
    const el = card(c, 'button', { onclick: () => ctx.act('wear', c) }) as HTMLButtonElement;
    if (d.claims.includes(c)) el.append(h('small', {}, 'Seen?'));
    return { c, el };
  });
  root.append(h('h2', {}, `Your costume? ${d.seenCount} of 8 are dangerous`), h('div.costume-grid', {}, ...items.map((i) => i.el)));
  return (state) => {
    clock.set(state.view.timer);
    const { costume } = data(state);
    if (!costume) return;
    for (const { c, el } of items) {
      el.disabled = true;
      el.classList.toggle('picked', c === costume);
    }
  };
};

const caught: Screen = (root, first) => {
  const d = data(first);
  const text = d.mine ? (d.points ? 'You caught somebody' : 'You caught nobody')
    : !d.costume ? 'You came as yourself' : d.caught ? 'The crystal ball saw you!' : d.shared ? 'Safe, but not the only one' : 'Safe!';
  root.append(h('div.score', {}, h('p', {}, text), h('div.display', {}, `+${d.points ?? 0}`)));
};

export const costumeScreens: Record<string, Screen> = {
  'costume:intro': introScreen,
  'costume:vision': vision,
  'costume:claim': claim,
  'costume:choose': choose,
  'costume:arrive': (root, first) => {
    const { costume } = data(first);
    replace(root, h('p.lead', {}, 'Look at the TV!'));
    if (costume) root.append(h('div.costume-worn', { html: costumeSvg(costume) }));
  },
  'costume:caught': caught,
  'costume:scores': (root, first, ctx) => (data(first).score ? scoresScreen('Caught every time.') : message('No points yet. Look at the TV.'))(root, first, ctx),
  'costume:final': finalScreen('A bold outfit.'),
};
