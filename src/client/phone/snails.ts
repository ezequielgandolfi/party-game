import {
  coins, ENVELOPES, freeSpaces, PIECE_PAYS, PRICES, SECOND, SNAILS, TRACK, WAIT_PAYS, WRONG,
  type Choice, type PieceKind, type RaceBet, type SnailsPhone,
} from '../../games/snails/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { COLORS, face, garden, snail } from '../lib/snails.ts';
import { finalScreen, introScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './snails.css';

type Tab = 'main' | 'race' | 'garden';

/** From the first to the last. */
const order = (d: SnailsPhone) => d.track.reduce<number[]>((all, stack) => all.concat(stack), []).reverse();
const spaceOf = (d: SnailsPhone, s: number) => d.track.findIndex((stack) => stack.includes(s));

interface Ui { tab: Tab; kind: PieceKind; open(tab: Tab): void; use(kind: PieceKind): void; send(choice: Choice): void }

function ticketRow(d: SnailsPhone, s: number, ui: Ui) {
  const price = PRICES[d.sold[s]];
  const mine = d.tickets.filter((t) => t.snail === s);
  return h('button.snails-buy', { disabled: !price, style: `--c:${COLORS[s]}`, onclick: () => ui.send({ do: 'ticket', snail: s }) },
    face(s),
    h('span', {}, h('b', {}, SNAILS[s]), h('small', {}, `On ${spaceOf(d, s)}, ${d.waiting.includes(s) ? 'still to crawl' : 'has crawled'}`)),
    mine.length > 0 && h('em', {}, `Yours: ${mine.map((t) => t.pays).join(', ')}`),
    h('u', {}, price ? `Pays ${price}` : 'Sold out'));
}

function main(d: SnailsPhone, me: string, ui: Ui) {
  const placed = d.pieces.some((p) => p.by === me);
  const left = ENVELOPES - d.bets.length;
  return h('div.snails-main', {},
    h('div.snails-half', {}, h('h2', {}, 'Who leads after this leg?'), h('div.snails-buys', {}, ...order(d).map((s) => ticketRow(d, s, ui)))),
    h('div.snails-others', {},
      h('button', { disabled: !left, onclick: () => ui.open('race') }, h('b', {}, 'Race bet'), h('small', {}, left ? `Pays ${d.racePays}` : 'All 3 used')),
      h('button', { disabled: placed || !freeSpaces(d.track, d.pieces).length, onclick: () => ui.open('garden') }, h('b', {}, 'Garden'), h('small', {}, placed ? 'Used in this leg' : 'Lettuce or salt')),
      h('button', { onclick: () => ui.send({ do: 'wait' }) }, h('b', {}, 'Wait'), h('small', {}, `+${coins(WAIT_PAYS)}`))));
}

const back = (ui: Ui) => h('button.snails-back', { onclick: () => ui.open('main') }, 'Back');

function raceTab(d: SnailsPhone, ui: Ui) {
  const left = ENVELOPES - d.bets.length;
  return h('div.snails-tab', {},
    h('div.snails-head', {}, h('p', {}, h('b', {}, 'Secret bet on the whole race. '), `Right pays ${d.racePays}, wrong costs ${WRONG}. ${left} of ${ENVELOPES} left.`), back(ui)),
    h('div.snails-buys', {}, ...order(d).map((s) => {
      const bet = d.bets.find((b) => b.snail === s);
      const on = (where: RaceBet['on'], text: string) => h('button', { onclick: () => ui.send({ do: 'race', snail: s, on: where }) }, text);
      return h('div.snails-bet', { style: `--c:${COLORS[s]}` }, face(s), h('b', {}, SNAILS[s]),
        ...(bet ? [h('em', {}, `You said: ${bet.on === 'first' ? 'wins' : 'last'}`)] : [on('first', 'Wins'), on('last', 'Is last')]));
    })));
}

function gardenTab(d: SnailsPhone, ui: Ui) {
  const free = freeSpaces(d.track, d.pieces);
  const kind = (k: PieceKind, name: string, what: string) => h('button', { 'aria-pressed': String(ui.kind === k), onclick: () => ui.use(k) }, garden(k), h('span', {}, h('b', {}, name), h('small', {}, what)));
  return h('div.snails-tab.wide', {},
    h('div.snails-side', {},
      h('div.snails-head', {}, h('p', {}, `${coins(PIECE_PAYS)} each time a snail lands on it. Tap a free space.`), back(ui)),
      h('div.snails-kinds', {}, kind('lettuce', 'Lettuce', '1 ahead'), kind('salt', 'Salt', '1 back'))),
    h('div.snails-map', {}, ...Array.from({ length: TRACK }, (_, i) => {
      const n = i + 1;
      const piece = d.pieces.find((p) => p.space === n);
      return h('button', { disabled: !free.includes(n), 'aria-label': `Space ${n}`, onclick: () => ui.send({ do: 'garden', kind: ui.kind, space: n }) },
        h('span', {}, String(n)), piece && garden(piece.kind), d.track[n].length > 0 && h('div', {}, ...d.track[n].map((s) => h('i', { style: `background:${COLORS[s]}` }))));
    })));
}

function did(d: SnailsPhone) {
  const c = d.chosen;
  if (!c) return d.late ? 'Too slow! Nothing for you this time.' : 'Look at the TV.';
  if (c.do === 'ticket') return `A ticket for ${SNAILS[c.snail]}.`;
  if (c.do === 'race') return `Sealed: ${SNAILS[c.snail]} ${c.on === 'first' ? 'wins' : 'is last'}.`;
  if (c.do === 'garden') return `${c.kind === 'lettuce' ? 'Lettuce' : 'Salt'} on space ${c.space}.`;
  return `You waited. +${coins(WAIT_PAYS)}.`;
}

function news(d: SnailsPhone) {
  const [first] = order(d);
  if (d.phase === 'pay') return d.tickets.length ? `Your tickets: ${d.gained! >= 0 ? '+' : ''}${d.gained}` : `${SNAILS[first]} leads. You had no tickets.`;
  if (d.phase === 'over') return `${SNAILS[first]} wins the race!`;
  if (d.phase === 'finish') return d.bets.length ? 'Your envelopes are being opened.' : 'You made no race bets.';
  return did(d);
}

/** What this player has: tickets of this leg, race bets that nobody else sees, and garden stuff. */
function bets(d: SnailsPhone, me: string) {
  const piece = d.pieces.find((p) => p.by === me);
  const c = d.phase === 'choose' ? d.chosen : undefined;
  const tickets = c?.do === 'ticket' ? [...d.tickets, { snail: c.snail, pays: PRICES[d.sold[c.snail]], won: undefined }] : d.tickets;
  const sealed = c?.do === 'race' ? [...d.bets, { snail: c.snail, on: c.on, pays: d.racePays }] : d.bets;
  const right = (b: RaceBet) => d.first === undefined ? '' : (b.on === 'first' ? d.first : d.last) === b.snail ? 'good' : 'bad';
  return h('div.snails-mine', {},
    d.phase !== 'finish' && h('p', {}, `Tickets: 1st pays the price, 2nd ${SECOND}, others cost ${WRONG}`),
    d.phase !== 'finish' && h('div', {}, ...(tickets.length
      ? tickets.map((t) => h('span', { class: t.won === undefined ? '' : t.won > 0 ? 'good' : 'bad', style: `--c:${COLORS[t.snail]}` }, face(t.snail), t.won === undefined ? String(t.pays) : `${t.won > 0 ? '+' : ''}${t.won}`))
      : [h('small', {}, 'None in this leg')])),
    h('p', {}, 'Your secret race bets'),
    h('div', {}, ...(sealed.length ? sealed.map((b) => h('span', { class: right(b), style: `--c:${COLORS[b.snail]}` }, face(b.snail), `${b.on === 'first' ? 'wins' : 'last'}: ${b.pays}`)) : [h('small', {}, 'None yet')])),
    piece && d.phase !== 'finish' && h('p', {}, `Your ${piece.kind} is on space ${piece.space}`));
}

const race: Screen = (root, first, ctx: PhoneContext) => {
  const clock = timeBar(root);
  const purse = h('div.snails-coins');
  const box = h('div.snails-body');
  root.append(purse, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.snails-body, .snails-main, .snails-half, .snails-buys, .snails-buy, .snails-buy span, .snails-bet, .snails-tab, .snails-head, .snails-side, .snails-others, .snails-others button, .snails-map, .snails-kinds, .snails-wait, .snails-mine');
  let state: PhoneState = first;
  let shown = '';
  let readyAt = 0;
  let asked = '';
  const draw = () => {
    const d = state.view.data as SnailsPhone;
    const choosing = d.phase === 'choose' && !d.chosen;
    const { id } = state.me;
    replace(purse, h('b', {}, coins(d.coins)), h('span', {}, d.phase === 'finish' ? 'Race over' : `Leg ${d.leg}`));
    const settled = d.phase === 'over' || d.phase === 'pay' || d.phase === 'finish';
    const last = settled ? order(d)[0] : d.chosen?.do === 'ticket' ? d.chosen.snail : d.chosen?.do === 'race' ? d.chosen.snail : order(d)[0];
    replace(box, !choosing ? h('div.snails-wait', {}, h('div', {}, snail(last), h('p.lead', {}, news(d))), bets(d, id))
      : ui.tab === 'race' ? raceTab(d, ui) : ui.tab === 'garden' ? gardenTab(d, ui) : main(d, id, ui));
    fit();
  };
  const ui: Ui = {
    tab: 'main',
    kind: 'lettuce',
    open(tab) { ui.tab = tab; draw(); },
    use(kind) { ui.kind = kind; draw(); },
    // A tap that was meant for the previous screen should not buy anything.
    send(choice) { if (Date.now() > readyAt) ctx.act('choose', choice); },
  };
  return (next) => {
    state = next;
    const d = next.view.data as SnailsPhone;
    clock.set(next.view.timer);
    root.classList.toggle('snails-idle', !next.view.timer);
    const turn = d.phase === 'choose' ? `${d.leg},${d.waiting.length}` : '';
    if (turn && turn !== asked) {
      ui.tab = 'main';
      readyAt = Date.now() + 400;
    }
    asked = turn;
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    draw();
  };
};

export const snailsScreens: Record<string, Screen> = {
  'snails:intro': introScreen,
  'snails:race': race,
  'snails:final': finalScreen('All of it earned with slime'),
};
