import './dice.css';
import { FACES, isHigher, matches, nextBid, type Bid, type DiceFinalPhone, type DicePhone } from '../../games/dice/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { die } from '../lib/dice.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, timeBar, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';

const nick = (state: PhoneState, id: string) => state.players.find((p) => p.id === id)!.nick;

function hint(d: DicePhone, face: number) {
  const own = d.dice.filter((v) => matches(v, face)).length;
  const likely = Math.round(own + (d.total - d.dice.length) / 3);
  return h('p.dice-hint', {}, `You have ${own} of`, die(face), `counting stars. The whole table probably has about ${likely}.`);
}

function composer(d: DicePhone, ctx: PhoneContext, refit: () => void) {
  const smallest = (face: number) => (!d.bid ? 1 : face > d.bid.face ? d.bid.count : d.bid.count + 1);
  const first = nextBid(d.bid);
  const bid: Bid = { ...first };
  if (!d.bid) bid.face = [...FACES].sort((a, b) => d.dice.filter((v) => v === b).length - d.dice.filter((v) => v === a).length)[0];
  const el = h('div.dice-composer');
  const draw = () => {
    const can = isHigher(bid, d.bid) && bid.count <= d.total;
    const step = (by: number) => () => {
      bid.count += by;
      draw();
    };
    replace(el,
      d.junior && hint(d, bid.face),
      h('div.dice-stepper', {},
        h('button.quiet', { 'aria-label': 'Fewer dice', disabled: bid.count <= smallest(bid.face), onclick: step(-1) }, '-'),
        h('b', {}, `${bid.count}\u00a0×`, die(bid.face)),
        h('button.quiet', { 'aria-label': 'More dice', disabled: bid.count >= d.total, onclick: step(1) }, '+')),
      h('div.dice-faces', {}, ...FACES.map((face) =>
        h('button', { class: face === bid.face ? 'on' : '', 'aria-label': String(face), disabled: smallest(face) > d.total, onclick: () => {
          bid.face = face;
          bid.count = Math.max(bid.count, smallest(face));
          draw();
        } }, die(face)))),
      h('div.dice-buttons', {},
        d.bid && h('button.dice-call', { onclick: () => ctx.act('call') }, 'Liar!'),
        h('button.dice-raise', { disabled: !can, onclick: () => ctx.act('bid', bid) }, d.bid ? 'Raise' : 'Bid')));
    refit();
  };
  return { el, draw };
}

const lead = (text: string) => h('p.lead', {}, text);

function status(state: PhoneState, d: DicePhone, ctx: PhoneContext) {
  if (d.phase === 'call') {
    if (!d.out) return lead(`${nick(state, d.caller!)} calls it a lie. Look at the TV.`);
    const button = (value: boolean, text: string) =>
      h('button.choice', { class: `choice ${d.prediction === value ? 'picked' : ''}`, disabled: d.prediction !== undefined, onclick: () => ctx.act('predict', value) }, text);
    return h('div.dice-judge', {}, h('h2', {}, 'What do you think?'), button(true, 'The bid is true'), button(false, 'It is a lie'));
  }
  if (d.phase === 'reveal') return lead('Look at the TV. We count.');
  if (d.phase === 'verdict') {
    if (d.loses) return lead(d.loses === 1 ? 'You lose a die.' : `You lose ${d.loses} dice.`);
    if (d.out && d.prediction !== undefined) return lead(d.prediction === d.wasTrue ? 'You were right!' : 'You were wrong.');
    return lead(d.wasTrue ? 'The bid was true.' : 'It was a lie.');
  }
  return lead(d.out ? 'You are out. When somebody says liar, you can predict who is right.' : `${nick(state, d.turn!)} is thinking.`);
}

const table: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const box = h('div.dice-body');
  root.append(box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.dice-body, .dice-side, .dice-main, .dice-composer');
  let shown = '';
  return (state) => {
    const d = state.view.data as DicePhone;
    clock.set(state.view.timer);
    root.classList.toggle('dice-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    const bid = d.bid && h('p.dice-said', {}, `${d.bid.by === state.me.id ? 'You' : nick(state, d.bid.by)} said ${d.bid.count}\u00a0×`, die(d.bid.face));
    const side = h('div.dice-side', {},
      d.out ? h('p.dice-said', {}, `Right predictions: ${d.predictions}`) : h('div.dice-own', {}, ...d.dice.map((v) => die(v))),
      bid || h('p.dice-said', {}, `${d.total} dice on the table`));
    const mine = d.myTurn && composer(d, ctx, fit);
    replace(box, side, h('div.dice-main', {}, mine ? mine.el : status(state, d, ctx)));
    if (mine) mine.draw();
    else fit();
  };
};

const ORDINALS = ['', '1st', '2nd', '3rd'];
const final: Screen = (root, first, ctx) => {
  const { place, predictions } = first.view.data as DiceFinalPhone;
  root.append(h('div.score', {}, h('p', {}, 'You finished'), h('div.display', {}, ORDINALS[place] ?? `${place}th`),
    h('p', {}, place === 1 ? 'The best liar in the room' : predictions === 1 ? '1 right prediction' : `${predictions} right predictions`)));
  if (first.me.vip) root.append(toLobby(ctx));
};

export const diceScreens: Record<string, Screen> = {
  'dice:intro': introScreen,
  'dice:table': table,
  'dice:final': final,
};
