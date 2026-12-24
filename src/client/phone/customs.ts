import {
  CONTRABAND, counted, FINE, GOODS, GUESS_PAYS, INFO, isLegal, LEGAL, MOST_BONUS, MOST_PACKED, MOST_SWAPS, SORRY, WANTED_REWARD, type CustomsCard,
  type CustomsPhone, type Good,
} from '../../games/customs/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { COIN } from '../lib/cash.ts';
import { good } from '../lib/customs.ts';
import { h, replace } from '../lib/dom.ts';
import { cashPicker } from './cash.ts';
import { finalScreen, introScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './customs.css';

/** What this player has chosen, but not sent. */
interface Draft {
  chosen: Set<number>;
  declaring: boolean;
}

type Part = Node | false;
const title = (text: string) => h('h2', {}, text);
/** One above the other, or side by side on a phone in landscape. */
const halves = (first: Part[], second: Part[]) => [h('div.customs-halves', {}, h('div', {}, ...first), h('div', {}, ...second))];
const hint = (text: string) => h('p.customs-hint', {}, text);
const button = (cls: string, text: string, onclick: () => void, disabled = false) => h('button', { class: `customs-button ${cls}`, onclick, disabled }, text);
const price = (g: Good) => h('em', { class: isLegal(g) ? '' : 'illegal' }, String(INFO[g].price));

/** Goods with how many there are of each. */
function pile(goods: Good[]) {
  const kinds = GOODS.filter((g) => goods.includes(g));
  return h('div.customs-pile', {}, ...kinds.map((g) => h('span', {}, good(g), `x${goods.filter((x) => x === g).length}`)));
}

function packing(d: CustomsPhone, draft: Draft, ctx: PhoneContext, redraw: () => void): Part[] {
  const hand = [...d.hand].sort((a, b) => GOODS.indexOf(a.good) - GOODS.indexOf(b.good));
  const most = d.swapped ? MOST_PACKED : MOST_SWAPS;
  const cards = [...draft.chosen];
  const count = cards.length;
  const card = (c: CustomsCard) => h('button', {
    class: `customs-card ${draft.chosen.has(c.id) ? 'on' : ''}`, 'aria-pressed': String(draft.chosen.has(c.id)),
    onclick: () => {
      if (draft.chosen.has(c.id)) draft.chosen.delete(c.id);
      else if (count < most) draft.chosen.add(c.id);
      redraw();
    },
  }, good(c.good), h('b', {}, INFO[c.good].label), price(c.good));
  const grid = () => h('div.customs-cards', {}, ...hand.map(card));

  if (!d.swapped) {
    return [title(`Swap up to ${MOST_SWAPS} cards?`), grid(), button('main', count ? `Swap ${count}` : 'Keep them all', () => ctx.act('swap', { cards }))];
  }
  if (!draft.declaring || !count) {
    return [title(`Pack 1 to ${MOST_PACKED} things`), grid(),
      button('main', count ? `Close the suitcase (${count})` : 'Choose something', () => { draft.declaring = true; redraw(); }, !count)];
  }
  const packed = hand.filter((c) => draft.chosen.has(c.id)).map((c) => c.good);
  return [title('What do you tell the officer?'), pile(packed),
    h('div.customs-claims', {}, ...LEGAL.map((kind) => h('button.customs-card', { onclick: () => ctx.act('pack', { cards, kind }) },
      good(kind), h('b', {}, counted(count, kind)), packed.every((g) => g === kind) && h('em.truth', {}, 'true')))),
    button('back', 'Pack something else', () => { draft.declaring = false; redraw(); })];
}

function wantedPoster(ctx: PhoneContext): Part[] {
  return [title('You are the customs officer. What do you look for?'),
    h('div.customs-claims', {}, ...CONTRABAND.map((g) => h('button.customs-card', { onclick: () => ctx.act('wanted', g) }, good(g), h('b', {}, INFO[g].label)))),
    hint(`Find it in a suitcase, and you get ${WANTED_REWARD} coins.`)];
}

const claim = (d: CustomsPhone, nameOf: (id: string) => string) =>
  h('div.customs-says', {}, good(d.bag!.kind), h('div', {}, `${nameOf(d.bag!.id)} says:`, h('b', {}, counted(d.bag!.count, d.bag!.kind))));

function judging(d: CustomsPhone, ctx: PhoneContext, nameOf: (id: string) => string): Part[] {
  const offer = d.offers!.received.find((o) => o.state === 'open');
  return halves([claim(d, nameOf),
    offer ? h('div.customs-offer', {}, h('p', {}, 'A secret offer:', h('i', { html: COIN }), h('b', {}, String(offer.amount))),
      h('div', {}, button('take', 'Take it', () => ctx.act('take', offer.id)), button('refuse', 'Not enough', () => ctx.act('refuse', offer.id))))
      : hint('No bribe yet. Ask questions, and look mean.')], [
    h('div.customs-decide', {}, button('open', 'Open it', () => ctx.act('open'), !d.heard), button('free', 'Let it through', () => ctx.act('free'), !d.heard)),
    hint(d.heard ? `Not honest: you get ${FINE} for each hidden thing. Honest: you pay ${SORRY * d.bag!.count}.` : 'Listen first. You can decide in a moment.')]);
}

function sweating(d: CustomsPhone, picker: HTMLElement, ctx: PhoneContext, nameOf: (id: string) => string): Part[] {
  const [last] = d.offers!.sent.slice(-1);
  const text = !last ? `Offer ${nameOf(d.officer)} a bribe in secret, or nothing.`
    : last.state === 'refused' ? `${last.amount} was not enough. Offer more?` : `${nameOf(d.officer)} sees your offer of ${last.amount}.`;
  return halves([title(`Talk! You said: ${counted(d.bag!.count, d.bag!.kind)}.`),
    h('div.customs-inside-list', {}, h('b', {}, 'Really inside'), pile(d.packed?.items ?? [])),
    h('p.customs-state', {}, text)], [picker,
    last?.state === 'open' && button('back', 'Take the offer back', () => ctx.act('offer', 0))]);
}

function guessing(d: CustomsPhone, ctx: PhoneContext, nameOf: (id: string) => string): Part[] {
  const option = (guess: 'yes' | 'no', text: string) => h('button', { class: `customs-button ${guess} ${d.guess === guess ? 'on' : ''}`, 'aria-pressed': String(d.guess === guess), onclick: () => ctx.act('guess', guess) },
    text, h('small', {}, `wins ${GUESS_PAYS[guess]}`));
  return halves([claim(d, nameOf),
    d.saw ? h('div.customs-saw', {}, good(d.saw), h('div', {}, 'You saw one thing in there:', h('b', {}, INFO[d.saw].label), h('small', {}, 'Tell everybody. Or lie.')))
      : hint(`${nameOf(d.bag!.peeker)} saw one thing in there. Ask what it was.`)], [
    title(`Will ${nameOf(d.officer)} find a lie?`), h('div.customs-decide', {}, option('yes', 'Yes'), option('no', 'No')),
    hint(d.guess ? 'You can still change it.' : 'If it stays closed, the answer is no.')]);
}

function news(d: CustomsPhone, me: string, nameOf: (id: string) => string) {
  const who = (id: string) => (id === me ? 'You' : nameOf(id));
  const lies = d.bag?.items.filter((g) => g !== d.bag!.kind).length ?? 0;
  switch (d.phase) {
    case 'pack': return d.role === 'officer' ? 'The poster is ready. Practise your cold stare.' : 'Your suitcase is closed. Look innocent.';
    case 'wanted': return `Wanted today: ${INFO[d.wanted!].label.toLowerCase()}.`;
    case 'verdict': return d.verdict === 'open' ? 'It will be opened. Look at the TV!' : d.verdict === 'bribe' ? `${who(d.bag!.id)} paid ${d.moves[0]?.amount ?? 0}. It stays closed.` : 'It goes through, closed.';
    case 'result': return lies ? `${lies} not declared. ${who(d.bag!.id)} ${d.bag!.id === me ? 'pay' : 'pays'}.` : `Honest! ${who(d.officer)} ${d.officer === me ? 'pay' : 'pays'}.`;
    case 'reward': return `${who(d.officer)} found the ${INFO[d.wanted!].one}.`;
    case 'guesses': return d.moves.some((m) => m.to === me) ? 'You guessed right.' : 'The guesses are settled.';
    case 'most': return `The most ${INFO[d.most!.good].many} wins ${MOST_BONUS} coins.`;
    default: return 'Look at the TV!';
  }
}

function waiting(d: CustomsPhone, me: string, nameOf: (id: string) => string): Part[] {
  const mine = d.packed && d.role !== 'officer' && (d.phase === 'pack' || d.phase === 'wanted' || d.queue.includes(me));
  return [h('p.customs-news', {}, news(d, me, nameOf)),
    !!mine && h('div.customs-inside-list', {}, h('b', {}, `Your suitcase. You say: ${counted(d.packed!.items.length, d.packed!.kind)}`), pile(d.packed!.items)),
    h('div.customs-inside-list', {}, h('b', {}, d.stock.length ? 'What you got through so far' : 'You got nothing through yet.'), d.stock.length > 0 && pile(d.stock))];
}

const hall: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const purse = h('div.customs-purse');
  const box = h('div.customs-body');
  root.append(purse, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.customs-body, .customs-halves, .customs-halves > div, .customs-cards, .customs-claims, .customs-card, .customs-button, .customs-says, .customs-pile, .customs-decide');
  const picker = cashPicker({ confirm: (amount) => (amount ? `Offer ${amount}` : 'Offer nothing'), send: (amount) => ctx.act('offer', amount), jump: 5 });
  let shown = '';
  let draft: Draft = { chosen: new Set(), declaring: false };
  let step = '';
  const body = (state: PhoneState, d: CustomsPhone, redraw: () => void): Part[] => {
    const me = state.me.id;
    const nameOf = (id: string) => state.players.find((p) => p.id === id)!.name;
    if (state.view.timer && d.phase === 'pack') {
      if (d.role === 'officer' && !d.chosen) return wantedPoster(ctx);
      if (d.role !== 'officer' && !d.packed) return packing(d, draft, ctx, redraw);
    }
    if (state.view.timer && d.phase === 'desk') {
      if (d.role === 'officer') return judging(d, ctx, nameOf);
      return d.role === 'passenger' ? sweating(d, picker.el, ctx, nameOf) : guessing(d, ctx, nameOf);
    }
    return waiting(d, me, nameOf);
  };
  return (state) => {
    const d = state.view.data as CustomsPhone;
    clock.set(state.view.timer);
    root.classList.toggle('customs-idle', !state.view.timer);
    const { coins } = d.seats.find((s) => s.id === state.me.id)!;
    const now = `${d.phase} ${d.round} ${d.bag?.id} ${d.swapped}`;
    if (now !== step) {
      draft = { chosen: new Set(), declaring: false };
      if (d.role === 'passenger' && d.phase === 'desk') picker.set({ max: coins, amount: 0 });
    }
    step = now;
    // Only what this phone shows, so that others don't redraw it while somebody taps.
    const { ready: _ready, seats: _seats, bag, ...own } = d;
    const key = JSON.stringify([own, bag && { ...bag, guessed: 0 }, coins]);
    if (key === shown) return;
    shown = key;
    replace(purse, h('i', { html: COIN }), h('b.display', {}, String(coins)), h('span', {}, d.phase === 'stall' || d.phase === 'most' ? 'The market' : `Round ${d.round} of ${d.rounds}`));
    const draw = () => {
      replace(box, ...body(state, d, draw));
      fit();
    };
    draw();
  };
};

export const customsScreens: Record<string, Screen> = {
  'customs:intro': introScreen,
  'customs:hall': hall,
  'customs:final': finalScreen('That is all of your money. Do not declare it.'),
};
