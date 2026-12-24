import { placeFor } from '../../games/solitaire/table.ts';
import type { SolitairePhone } from '../../games/solitaire/view.ts';
import { h, replay } from '../lib/dom.ts';
import { cardName } from '../lib/peaks.ts';
import { cardArt, fan, slotArt } from '../lib/solitaire.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import './solitaire.css';

const GAP = 4;

/**
 * Where everything goes on a screen of this size. On its side, the homes and the stock stand next to the
 * columns, and a long column makes the cards smaller, so that their numbers stay readable.
 */
function layoutFor(width: number, height: number, longest: number) {
  const wide = width > height * 1.5;
  const across = wide ? 10 : 7;
  const card = Math.floor(Math.min((width - GAP * (across - 1) - (wide ? 16 : 0)) / across, height / (!wide ? 5.2 : longest > 6 ? 5 : 3), 84));
  const tall = Math.round(card * 1.4);
  const step = card + GAP;
  const left = Math.floor((width - across * step + GAP - (wide ? 16 : 0)) / 2);
  const first = left + (wide ? 2 * step + 8 : 0);
  return {
    card, tall, height,
    column: (i: number) => ({ x: first + i * step, y: wide ? 0 : tall + 8 }),
    home: (suit: number) => (wide ? { x: left + (suit % 2) * step, y: Math.floor(suit / 2) * (tall + 6) } : { x: left + suit * step, y: 0 }),
    stock: wide ? { x: first + 7 * step + 8, y: 0 } : { x: left + 6 * step, y: 0 },
    waste: wide ? { x: first + 7 * step + 8, y: tall + 6 } : { x: left + 5 * step, y: 0 },
  };
}

const deal: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = first.view.timer && timeBar(root);
  let now = first.view.data as SolitairePhone;
  const playing = () => now.stage === 'play' && now.me.state === 'playing';

  const cards = Array.from({ length: 52 }, (_, card) => h('button.solitaire-card', {
    html: cardArt(card), 'aria-label': cardName(card),
    onclick: () => {
      if (!playing()) return;
      const { columns, home, waste } = now.me;
      if (placeFor({ columns, home, top: waste[waste.length - 1] }, card) === undefined) replay(cards[card], 'solitaire-no');
      else ctx.act('tap', card);
    },
  }));
  const homes = [0, 1, 2, 3].map((suit) => h('div.solitaire-slot', { html: slotArt(suit) }));
  const holes = Array.from({ length: 8 }, () => h('div.solitaire-slot', { html: slotArt() }));
  const backs = Array.from({ length: 21 }, () => h('div.solitaire-slot', { html: cardArt(null) }));
  const stock = h('button.solitaire-stock', { 'aria-label': 'Turn over a card', onclick: () => playing() && ctx.act('draw') });
  const over = h('div.solitaire-over.display');
  const board = h('div.solitaire-table', {}, ...homes, ...holes, ...backs, stock, ...cards, over);

  const undo = h('button', { onclick: () => ctx.act('undo') }, 'Undo') as HTMLButtonElement;
  const points = h('b.display');
  let sure = false;
  const quit = h('button', { onclick: () => {
    if (sure) return ctx.act('quit');
    sure = true;
    quit.textContent = 'Really?';
    setTimeout(() => {
      sure = false;
      quit.textContent = 'Give up';
    }, 3000);
  } }, 'Give up') as HTMLButtonElement;
  root.append(board, h('div.solitaire-foot', {}, undo, points, quit));

  function draw() {
    const { me } = now;
    const l = layoutFor(board.clientWidth, board.clientHeight, Math.max(...me.columns.map(({ up }) => up.length)));
    board.style.setProperty('--card', `${l.card}px`);
    const put = (el: HTMLElement, { x, y }: { x: number; y: number }, z = 0) => {
      el.hidden = false;
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.zIndex = String(z);
    };
    const used = new Set<number>();
    const place = (card: number, at: { x: number; y: number }, z: number, playable: boolean) => {
      used.add(card);
      put(cards[card], at, z);
      cards[card].classList.toggle('solitaire-calm', !playable);
    };
    let back = 0;
    me.columns.forEach(({ down, up }, i) => {
      const { x, y } = l.column(i);
      put(holes[i], { x, y });
      const { shut, open } = fan(down, up.length, l.height - y, l.tall, 0.45);
      for (let k = 0; k < down; k++) put(backs[back++], { x, y: y + k * shut }, k + 1);
      up.forEach((card, k) => place(card, { x, y: y + down * shut + k * open }, 10 + k, true));
    });
    backs.slice(back).forEach((el) => (el.hidden = true));
    me.home.forEach((n, suit) => {
      put(homes[suit], l.home(suit));
      for (let rank = Math.max(0, n - 2); rank < n; rank++) place(suit * 13 + rank, l.home(suit), 1 + rank, rank === n - 1);
    });
    put(holes[7], l.waste);
    me.waste.forEach((card, i) => place(card, l.waste, 1 + i, i === me.waste.length - 1));
    put(stock, l.stock);
    stock.innerHTML = `${me.stock ? cardArt(null) : slotArt()}<b class="display">${me.stock || (me.waste.length ? '↻' : '')}</b>`;
    cards.forEach((el, card) => (el.hidden = !used.has(card)));
    points.textContent = String(me.points);
    board.classList.toggle('solitaire-shut', !playing());
    undo.disabled = !now.canUndo || !playing();
    quit.disabled = !playing();
    over.textContent = me.state === 'done' ? (me.first ? 'First!' : 'All home!') : me.state === 'quit' ? 'You gave up' : now.stage === 'over' ? 'Time is up' : '';
  }
  const watch = () => {
    if (!root.isConnected) return removeEventListener('resize', watch);
    board.classList.add('solitaire-still');
    draw();
    void board.offsetWidth;
    board.classList.remove('solitaire-still');
  };
  addEventListener('resize', watch);
  return (state) => {
    clock?.set(state.view.timer);
    now = state.view.data as SolitairePhone;
    draw();
  };
};

export const solitaireScreens: Record<string, Screen> = {
  'solitaire:intro': introScreen,
  'solitaire:deal': deal,
  'solitaire:final': recordScreen('Norbert would have won'),
};
