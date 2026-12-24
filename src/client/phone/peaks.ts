import { fits } from '../../games/peaks/deal.ts';
import { DEALS, type PeaksPhone } from '../../games/peaks/view.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { CARD, cardArt, cardName, placeOf, sizeOf } from '../lib/peaks.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './peaks.css';

const deal: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as PeaksPhone;
  const clock = first.view.timer && timeBar(root);
  const { width, height } = sizeOf(d.high);
  const map = mapPicker({ width, height, art: '', places: [], size: 0, onPick() {} });
  let now = d;
  const cards = d.me.cards.map((_, i) => {
    const { x, y } = placeOf(d.high, i);
    return h('button.peaks-card', {
      style: `left:${(100 * x) / width}%;top:${(100 * y) / height}%;width:${(100 * CARD.width) / width}%;height:${(100 * CARD.height) / height}%`,
      onclick: () => (fits(now.me.cards[i]!, now.me.top) ? ctx.act('take', i) : replay(cards[i], 'peaks-no')),
    });
  });
  map.el.firstElementChild!.append(...cards);
  const left = h('b.display');
  const stock = h('button.peaks-stock', { 'aria-label': 'Turn over a card', onclick: () => ctx.act('turn') }, h('div', { html: cardArt(null) }), left) as HTMLButtonElement;
  const mine = h('div.peaks-mine');
  const info = h('div.peaks-info');
  const over = h('div.peaks-over.display');
  root.append(h('div.peaks-body', {}, map.el, h('div.peaks-foot', {}, stock, mine, info)), over);

  const shown: (number | null | undefined)[] = [];
  return (state) => {
    clock?.set(state.view.timer);
    now = state.view.data as PeaksPhone;
    const { me } = now;
    const playing = now.stage === 'play' && me.state === 'climbing';
    cards.forEach((el, i) => {
      el.hidden = me.gone.includes(i);
      const card = me.cards[i];
      if (el.hidden || shown[i] === card) return;
      shown[i] = card;
      el.innerHTML = cardArt(card);
      el.classList.toggle('peaks-shut', card === null);
      if (card !== null) el.setAttribute('aria-label', cardName(card));
    });
    mine.innerHTML = cardArt(me.top);
    left.textContent = String(me.left);
    stock.disabled = !playing || !me.left;
    replace(info, h('b.display', {}, String(me.points)), me.streak > 1 ? `${me.streak} in a row` : `Deal ${now.round} of ${DEALS.length}`);
    over.textContent = playing ? '' : me.state === 'cleared' ? (me.first ? 'First!' : 'Cleared!') : me.state === 'stuck' ? 'Nothing fits' : 'Time is up';
    map.resize();
  };
};

export const peaksScreens: Record<string, Screen> = {
  'peaks:intro': introScreen,
  'peaks:deal': deal,
  'peaks:final': recordScreen('The view was nice'),
};
