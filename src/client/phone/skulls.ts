import { WINS, type Disc, type SkullsPhone } from '../../games/skulls/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { disc } from '../lib/skulls.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './skulls.css';

const nameOf = (s: PhoneState, id: string) => (id === s.me.id ? 'You' : s.players.find((p) => p.id === id)!.name);
const lead = (text: string) => h('p.lead', {}, text);

/** One button per kind of disc that is left in the hand. */
const chooser = (hand: Disc[], choose: (d: Disc) => void) => h('div.skulls-choices', {}, ...(['flower', 'skull'] as const)
  .map((kind) => ({ kind, count: hand.filter((d) => d === kind).length }))
  .filter(({ count }) => count)
  .map(({ kind, count }) => h('button.skulls-choice', { onclick: () => choose(kind) }, disc(kind), h('b', {}, kind === 'skull' ? 'Skull' : count > 1 ? `Flower, ${count} left` : 'Last flower'))));

function bidder(d: SkullsPhone, ctx: PhoneContext) {
  const lowest = (d.bid?.count ?? 0) + 1;
  let count = lowest;
  const number = h('b.display');
  const send = h('button.skulls-bid', { onclick: () => ctx.act('bid', count) });
  const less = h('button.quiet', { 'aria-label': 'Fewer', onclick: () => change(-1) }, '-') as HTMLButtonElement;
  const more = h('button.quiet', { 'aria-label': 'More', onclick: () => change(1) }, '+') as HTMLButtonElement;
  function change(by: number) {
    count += by;
    number.textContent = String(count);
    less.disabled = count <= lowest;
    more.disabled = count >= d.total;
    send.textContent = count === d.total ? 'Bid them all!' : d.bid ? 'Bid higher' : 'Bid';
  }
  change(0);
  return h('div.skulls-bidder', {}, h('p', {}, 'I can turn over this many flowers:'), h('div.skulls-stepper', {}, less, number, more),
    h('div.skulls-buttons', {}, d.bid && h('button.skulls-pass', { onclick: () => ctx.act('pass') }, 'Pass'), send));
}

function body(state: PhoneState, d: SkullsPhone, ctx: PhoneContext): (Node | false | undefined)[] {
  const mine = d.turn === state.me.id;
  if (d.out) return [lead('You have no discs left. Enjoy the show, and tell nobody what you see.')];
  if (d.phase === 'place') {
    if (d.mat.length) return [lead('It is on the table. Look innocent.')];
    return [d.lost && h('p.skulls-lost', {}, `You lost ${d.lost === 'skull' ? 'your skull' : 'a flower'}. Only you know.`), h('h2', {}, 'Put one down, in secret'), chooser(d.hand, (v) => ctx.act('lay', v))];
  }
  if (d.phase === 'turn') {
    if (!mine) return [lead(d.passed ? 'You passed. Watch them struggle.' : `${nameOf(state, d.turn!)} is thinking.`)];
    if (d.bid) return [h('h2', {}, `${nameOf(state, d.bid.by)} said ${d.bid.count}. And you?`), bidder(d, ctx)];
    return [d.hand.length > 0 && h('h2', {}, 'Add a disc, or start the bids'), d.hand.length > 0 && chooser(d.hand, (v) => ctx.act('lay', v)), bidder(d, ctx)];
  }
  if (d.targets.length) {
    return [h('h2', {}, `${d.bid!.count - d.flipped} more to find. Whose?`), h('div.skulls-targets', {}, ...d.targets.map((t) =>
      h('button.choice', { onclick: () => ctx.act('flip', t.id) }, nameOf(state, t.id), h('small', {}, `${t.left} face down`))))];
  }
  if (d.phase === 'lose' && mine) return [h('h2', {}, 'Your own skull. Which disc do you give up?'), chooser(d.hand, (v) => ctx.act('drop', v))];
  if (d.phase === 'fail' || d.phase === 'lose') return [lead(d.bid!.by === state.me.id ? 'A skull. You lose a disc.' : d.trap === state.me.id ? 'Your skull did that. Well done.' : 'A skull! Look at the TV.')];
  if (d.phase === 'success') return [lead(d.bid!.by !== state.me.id ? 'All flowers. Pity.' : d.wins >= WINS ? 'You did it!' : 'All flowers! One more like that and you win.')];
  return [lead('Look at the TV.')];
}

const table: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const own = h('div.skulls-own');
  const box = h('div.skulls-body');
  root.append(own, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.skulls-body, .skulls-choices, .skulls-bidder, .skulls-targets');
  let shown = '';
  return (state) => {
    const d = state.view.data as SkullsPhone;
    clock.set(state.view.timer);
    root.classList.toggle('skulls-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    replace(own, h('span', {}, d.mat.length ? 'Your stack' : `Bids won: ${d.wins} of ${WINS}`), ...d.mat.map((m) => disc(m)));
    replace(box, ...body(state, d, ctx));
    fit();
  };
};

export const skullsScreens: Record<string, Screen> = {
  'skulls:intro': introScreen,
  'skulls:table': table,
  'skulls:final': podiumScreen('Nerves of steel'),
};
