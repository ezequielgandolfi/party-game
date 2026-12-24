import { cardOf, describe, isBetter, ITEMS, nameOfCard, styleOf } from '../../games/stairs/cards.ts';
import { damageOf, REST } from '../../games/stairs/climb.ts';
import { FOES } from '../../games/stairs/foes.ts';
import type { StairsView } from '../../games/stairs/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { cardArt, foeArt, HEART, intentOf, itemArt, MEANING, SHIELD, statusChips } from '../lib/stairs.ts';
import { introScreen, recordScreen } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './stairs.css';

const viewOf = (state: PhoneState) => state.view.data as StairsView;

function health(body: StairsView['me']) {
  return h('span.stairs-health', {}, h('i', { html: HEART }), h('b.display', {}, `${Math.max(0, body.health)}`),
    body.cover > 0 && h('i', { html: SHIELD }), body.cover > 0 && h('b.display', {}, String(body.cover)));
}

const fight: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  let now = viewOf(first);
  const face = h('div.stairs-face');
  const foe = h('div.stairs-foe-line');
  const next = h('p.stairs-next');
  const me = h('div.stairs-me-line');
  const hand = h('div.stairs-hand');
  const energy = h('b.stairs-energy.display');
  const help = h('div.stairs-help', { hidden: true, onclick: () => (help.hidden = true) }, ...Object.entries(MEANING).map(([word, text]) => h('p', {}, h('b', {}, word), ` ${text}`)));
  const end = h('button.stairs-end', { onclick: () => ctx.act('end') }, 'End the turn') as HTMLButtonElement;
  root.append(h('div.stairs-top', {}, face, h('div.stairs-lines', {}, foe, next, me)), hand,
    h('div.stairs-foot', {}, energy, end, h('button.stairs-what', { 'aria-label': 'What do the words mean?', onclick: () => (help.hidden = false) }, '?')), help);
  const fit = fitScreen(root, '.stairs-hand, .stairs-top, .stairs-tap');
  let shown = '';
  let hearts = now.me.health;
  return (state) => {
    now = viewOf(state);
    const { fight: f } = now;
    replace(me, h('span', {}, 'You'), health(now.me), ...statusChips(now.me));
    if (now.me.health < hearts) replay(me, 'stairs-ouch');
    hearts = now.me.health;
    const playing = now.stage === 'play';
    end.disabled = !playing;
    if (!f) {
      replace(hand, h('p.stairs-wait', {}, 'Look at the TV'));
      return;
    }
    if (!face.firstChild) face.innerHTML = foeArt(f.id);
    replace(foe, h('span', {}, FOES[f.id].name), health(f.foe), ...statusChips(f.foe));
    next.textContent = playing ? `Next: ${intentOf(f.move, (n) => damageOf(n, f.foe, now.me))}` : now.stage === 'foe' ? 'It moves...' : now.stage === 'won' ? 'It fell down the stairs' : '';
    energy.textContent = String(f.energy);
    const key = `${now.n} ${now.stage}`;
    if (key === shown) return;
    shown = key;
    if (!playing) {
      replace(hand, h('p.stairs-wait', {}, now.stage === 'won' ? 'You won!' : 'Look at the TV'));
      return;
    }
    hand.dataset.count = f.hand.length > 6 ? 'many' : 'few';
    const { n } = now;
    const others = f.hand.length - 1;
    const canPlay = (id: string) => (cardOf(id)?.cost ?? 99) <= f.energy;
    replace(hand, ...f.hand.map((id, index) => {
      const c = cardOf(id);
      const text = describe(id, (hit) => damageOf(hit, now.me, f.foe), others) + (f.extra && styleOf(id) === 'attack' ? ', and the duck helps' : '');
      return h('button.stairs-tap', { 'data-style': styleOf(id), disabled: !canPlay(id), onclick: () => ctx.act('play', { index, n }) },
        h('b.stairs-price.display', {}, String(c?.cost ?? '✕')), h('i', { html: cardArt(id) }), h('span.stairs-what-name', {}, nameOfCard(id)), h('small', {}, text));
    }));
    end.classList.toggle('stairs-ready', !f.hand.some(canPlay));
    fit();
  };
};

const offer: Screen = (root, first, ctx) => {
  const d = viewOf(first);
  const isItem = d.stage === 'item';
  root.append(h('h2', {}, isItem ? 'Take one thing' : 'Take a card for your deck'), h('div.stairs-choices', {}, ...d.offer!.map((id) =>
    h('button.stairs-choice', { onclick: () => ctx.act('take', id) }, h('i', { html: isItem ? itemArt(id) : cardArt(id) }),
      h('span', {}, h('b', {}, isItem ? ITEMS[id].name : nameOfCard(id)), h('small', {}, isItem ? ITEMS[id].text : `${cardOf(id)!.cost} energy. ${describe(id)}`))))),
  isItem ? '' : h('button.quiet', { onclick: () => ctx.act('take') }, 'Take nothing'));
};

const landing: Screen = (root, first, ctx) => {
  const d = viewOf(first);
  const menu = h('div');
  /** The deck, to choose a card from. */
  const list = (title: string, action: string, can: (id: string) => boolean, text: (id: string) => string) => replace(menu, h('h2', {}, title),
    ...d.deck.map((id, index) => ({ id, index })).filter(({ id, index }) => can(id) && d.deck.indexOf(id) === index).map(({ id, index }) =>
      h('button.stairs-choice', { onclick: () => ctx.act(action, index) }, h('i', { html: cardArt(id) }), h('span', {}, h('b', {}, nameOfCard(id)), h('small', {}, text(id))))),
    h('button.quiet', { onclick: start }, 'Back'));
  const costs = (id: string) => `${cardOf(id)!.cost} energy. ${describe(id)}`;
  function start() {
    replace(menu, h('h2', {}, `A quiet landing. You have ${d.me.health} of ${d.me.most} health.`),
      h('button.big', { onclick: () => ctx.act('rest') }, `Rest: heal ${Math.min(REST, d.me.most - d.me.health)}`),
      h('button.big', { onclick: () => list('Which card do you practise?', 'practise', (id) => !isBetter(id), (id) => `Will be: ${costs(`${id}+`)}`) }, 'Practise a card'),
      h('button.big', { disabled: d.deck.length <= 5, onclick: () => list('Which card do you throw away?', 'drop', () => true, costs) }, 'Throw a card away'));
  }
  start();
  root.append(menu);
};

export const stairsScreens: Record<string, Screen> = {
  'stairs:intro': introScreen,
  'stairs:fight': fight,
  'stairs:offer': offer,
  'stairs:landing': landing,
  'stairs:final': recordScreen('Your knees remember it'),
};
