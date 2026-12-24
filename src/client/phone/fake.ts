import { ARTISTS } from '../../games/fake/paintings.ts';
import type { FakePhone, HandCard } from '../../games/fake/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { cash } from '../lib/cash.ts';
import { h, replace } from '../lib/dom.ts';
import { bare, KIND_TEXT, kindIcon, mark } from '../lib/fake.ts';
import { cashPicker } from './cash.ts';
import { finalScreen, introScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import '../lib/cash.css';
import './fake.css';

type Parts = (Node | false)[];
interface Drawn { parts: Parts; update?(d: FakePhone): void }

const data = (s: PhoneState) => s.view.data as FakePhone;
const news = (text: string) => h('p.fake-news-line', {}, text);
const title = (text: string) => h('h2', {}, text);
const secret = (forged: boolean) => (forged ? 'Forged' : 'Real');

function picture(d: FakePhone, extra?: Node | false) {
  const p = d.painting!;
  return h('div.fake-lot', {}, bare(p), h('div.fake-lot-text', {}, h('b', {}, p.title), h('span.fake-by', {}, mark(p.artist, ARTISTS[p.artist].color), ARTISTS[p.artist].name), extra));
}

const worthNow = (worth: number) => h('span.fake-worth', {}, ...(worth ? ['Now worth about ', cash(worth)] : ['Now worth nothing']));

function chooser(d: FakePhone, ctx: PhoneContext, redraw: () => void, chosen: { card?: HandCard }): Drawn {
  const { card } = chosen;
  if (card) {
    return { parts: [
      h('div.fake-lot', {}, bare(card), h('div.fake-lot-text', {}, h('b', {}, card.title), h('span.fake-by', {}, mark(card.artist, ARTISTS[card.artist].color), ARTISTS[card.artist].name),
        worthNow(card.worth))),
      h('p.fake-how', {}, kindIcon(card.kind), h('span', {}, h('b', {}, `${KIND_TEXT[card.kind].name}. `), KIND_TEXT[card.kind].how)),
      h('p.fake-secret', {}, h('b', {}, `${secret(card.forged)}. `), card.forged ? 'Say nothing. The expert costs you double.' : 'If somebody calls the expert, you earn more.'),
      h('div.fake-answers', {}, h('button.fake-yes', { onclick: () => ctx.act('sell', card.id) }, 'Sell this'), h('button.fake-no', { onclick: () => { chosen.card = undefined; redraw(); } }, 'Another one')),
    ] };
  }
  return { parts: [title('You sell. Choose a painting.'), h('div.fake-hand', { 'data-n': d.hand.length }, ...d.hand.map((c) =>
    h('button.fake-tile', { 'aria-label': c.title, style: `--artist:${ARTISTS[c.artist].color}`, onclick: () => { chosen.card = c; redraw(); } },
      bare(c), h('span.fake-tile-info', {}, kindIcon(c.kind), cash(c.worth)), h('span.fake-tag-line', {}, secret(c.forged)))))] };
}

function bidding(d: FakePhone, me: string, ctx: PhoneContext, junior: boolean): Drawn {
  const kind = d.painting!.kind;
  const seller = d.seller === me;
  const tip = Math.min(d.money, Math.round(d.worth * 0.6));
  const hint = h('div', {}, worthNow(d.worth), junior && !seller && tip > 0 && h('span.fake-worth', {}, 'A good price: up to ', cash(tip)));
  const head = [picture(d, hint)];
  if (kind === 'sealed') {
    if (d.answer !== undefined) return { parts: [...head, news(d.answer ? `Your secret bid: ${d.answer}` : 'You do not want it. Very wise.')] };
    const picker = cashPicker({ confirm: (n) => (n ? `Bid ${n} in secret` : 'No, thank you'), send: (n) => ctx.act('answer', n) });
    picker.set({ max: d.money });
    return { parts: [...head, news('One bid. Nobody sees it.'), picker.el] };
  }
  if (kind === 'fixed') {
    if (seller) return { parts: [...head, news(`You asked for ${d.price}. If nobody wants it, you buy it yourself.`)] };
    if (d.answer !== undefined) return { parts: [...head, news(d.answer ? 'You said yes. Fingers crossed.' : 'You said no.')] };
    const poor = d.money < d.price!;
    return { parts: [...head, h('div.fake-answers', {},
      h('button.fake-yes', { disabled: poor, onclick: () => ctx.act('answer', 1) }, poor ? 'Too expensive for you' : `Yes, buy it for ${d.price}`),
      h('button.fake-no', { onclick: () => ctx.act('answer', 0) }, 'No, thank you'))] };
  }
  if (kind === 'clock') {
    const take = h('button.fake-take', { onclick: () => ctx.act('take') }) as HTMLButtonElement;
    return { parts: [...head, take], update: (n) => {
      take.disabled = n.money < (n.price ?? 0);
      replace(take, h('span', {}, take.disabled ? 'Too expensive for you' : 'Buy it for'), cash(n.price ?? 0));
    } };
  }
  const status = news('');
  const picker = cashPicker({ confirm: (n) => `Bid ${n}`, send: (n) => ctx.act('bid', n) });
  const leave = h('button.fake-leave', { onclick: () => ctx.act('out') }, 'I am out') as HTMLButtonElement;
  return { parts: [...head, status, picker.el, leave], update: (n) => {
    const winning = n.high === me;
    const least = (n.price ?? 0) + 1;
    const poor = n.money < least;
    status.textContent = winning ? `Your ${n.price} is the highest bid!` : n.out ? 'You are out.' : poor ? 'You do not have enough money.' : n.price ? `The highest bid is ${n.price}.` : 'No bids yet.';
    picker.set({ min: poor ? 0 : least, max: poor ? 0 : n.money, locked: winning || n.out || poor });
    leave.disabled = winning || n.out;
  } };
}

function draw(state: PhoneState, d: FakePhone, ctx: PhoneContext, chosen: { card?: HandCard }, redraw: () => void): Drawn {
  const me = state.me.id;
  const nameOf = (id: string) => state.players.find((p) => p.id === id)!.name;
  const mine = d.seller === me;
  const seller = nameOf(d.seller);
  const walls = d.bought.length > 0 && h('div.fake-mine', {}, h('b', {}, 'You bought'), h('div', {}, ...d.bought.map((b) => h('span', {}, bare(b.painting), cash(b.worth)))));
  const own = d.hand.length > 0 && h('div.fake-mine', {}, h('b', {}, 'You can still sell'), h('div', {}, ...d.hand.map((c) => h('span', {}, bare(c), secret(c.forged)))));

  switch (d.phase) {
    case 'choose': return mine ? chooser(d, ctx, redraw, chosen) : { parts: [news(`${seller} chooses a painting.`), walls, own] };
    case 'pitch': {
      if (!mine) return { parts: [picture(d, worthNow(d.worth)), news(`Listen to ${seller}. Is it real?`), h('p.fake-how', {}, kindIcon(d.painting!.kind), h('span', {}, KIND_TEXT[d.painting!.kind].how))] };
      const head = [picture(d, h('span.fake-worth', {}, 'Only you know: ', h('b', {}, secret(d.forged!)))), news('Say out loud why it is a masterpiece!')];
      if (d.painting!.kind !== 'fixed') return { parts: [...head, h('button.fake-yes', { onclick: () => ctx.act('go') }, 'Start the auction')] };
      const picker = cashPicker({ confirm: (n) => `Ask for ${n}`, send: (n) => ctx.act('go', n) });
      picker.set({ min: Math.min(1, d.money), max: d.money, amount: Math.max(1, Math.round(d.worth * 0.6)) });
      return { parts: [...head, picker.el, h('p.fake-small', {}, 'If nobody wants it, you must buy it.')] };
    }
    case 'bid': return bidding(d, me, ctx, state.me.junior);
    case 'show': return { parts: [picture(d), news('Look at the TV!')] };
    case 'sold':
    case 'doubt': {
      const { buyer, price, own: kept } = d.sale!;
      if (d.phase === 'doubt' && buyer === me && d.stake) {
        return { parts: [picture(d), title(`You paid ${price}. Do you trust ${seller}?`), h('div.fake-answers', {},
          h('button.fake-yes', { onclick: () => ctx.act('trust') }, 'Yes, keep it'),
          h('button.fake-no', { onclick: () => ctx.act('expert') }, 'Call the expert', h('small', {}, `Forged: +${price + d.stake}. Real: -${d.stake}.`)))] };
      }
      const line = buyer === me ? (price ? `You bought it for ${price}.` : 'Nobody wanted it. It is yours, for free.')
        : kept ? `${seller} keeps it.` : d.phase === 'doubt' ? `${nameOf(buyer)} thinks about calling the expert.` : `Sold to ${nameOf(buyer)} for ${price}.`;
      return { parts: [picture(d), news(line)] };
    }
    case 'expert': return { parts: [picture(d), news(mine ? 'The expert is looking. Stay calm.' : 'The expert is looking. Watch the TV!')] };
    case 'verdict': {
      const caught = d.verdict === 'forged';
      const line = d.sale!.buyer === me ? (caught ? 'You were right! You got your money back, and more.' : 'It is real. You paid for the insult.')
        : mine ? (caught ? 'They caught you. You paid for it.' : 'They did not trust you, and you earned more.') : caught ? 'It was forged!' : 'It was real!';
      return { parts: [picture(d), news(line)] };
    }
    case 'season': return d.gained === undefined ? { parts: [news('The season is over. Look at the TV!'), walls] }
      : { parts: [h('div.score', {}, h('p', {}, 'Your paintings paid'), h('div.display', {}, d.gained ? `+${d.gained}` : '0'), h('p', {}, `Now you have ${d.money}.`))] };
    case 'count': return { parts: [h('div.score', {}, h('p', {}, 'You finish with'), h('div.display', {}, String(d.money)), h('p', {}, 'Look at the TV!'))] };
  }
}

const floor: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const purse = h('div.fake-purse');
  const box = h('div.fake-body');
  root.append(purse, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.fake-body, .fake-hand, .fake-tile, .fake-lot, .fake-lot-text, .fake-answers, .fake-answers button');
  const chosen: { card?: HandCard } = {};
  let shown = '';
  let update: Drawn['update'];
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('fake-idle', !state.view.timer);
    if (purse.dataset.money !== String(d.money)) {
      purse.dataset.money = String(d.money);
      replace(purse, h('b', {}, 'Your money'), cash(d.money));
    }
    const { price, high, out, ...rest } = d;
    const key = JSON.stringify(rest);
    if (key !== shown) {
      shown = key;
      chosen.card = undefined;
      const redraw = () => {
        const drawn = draw(state, d, ctx, chosen, redraw);
        update = drawn.update;
        replace(box, ...drawn.parts);
        box.classList.toggle('fake-split', !!box.querySelector('.fake-lot') && box.childElementCount > 1);
        update?.(d);
        fit();
      };
      redraw();
    } else update?.(d);
  };
};

export const fakeScreens: Record<string, Screen> = {
  'fake:intro': introScreen,
  'fake:floor': floor,
  'fake:final': finalScreen('All of it from terrible art.'),
};
