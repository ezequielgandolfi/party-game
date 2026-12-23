import { MOVE_KINDS, MOVES, ROLE_NAMES, TOO_RICH, type FriendsPhone, type MoveKind, type Role } from '../../games/friends/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { friendCard } from '../lib/friends.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './friends.css';

const lead = (text: string) => h('p.lead', {}, text);
const nameOf = (s: PhoneState, id: string) => (id === s.me.id ? 'you' : s.players.find((p) => p.id === id)!.name);
const coins = (count: number) => `${count} ${count === 1 ? 'coin' : 'coins'}`;

/** Only this player sees whether what they say would be true. */
const truth = (d: FriendsPhone, role?: Role) => role && h('em', { class: d.hand.includes(role) ? 'true' : 'lie' }, d.hand.includes(role) ? 'True' : 'A lie');

function turn(state: PhoneState, d: FriendsPhone, ctx: PhoneContext, redraw: () => void, chosen: { kind?: MoveKind }): Node[] {
  if (chosen.kind) {
    const kind = chosen.kind;
    return [h('h2', {}, kind === 'steal' ? 'Steal from whom?' : 'Who loses a friend?'), h('div.friends-list', {}, ...d.others.map((o) =>
      h('button.friends-move', { onclick: () => ctx.act('move', { kind, target: o.id }) }, h('b', {}, nameOf(state, o.id)), h('small', {}, `${o.friends} ${o.friends === 1 ? 'friend' : 'friends'}, ${coins(o.coins)}`))),
    h('button.friends-move.back', { onclick: () => { chosen.kind = undefined; redraw(); } }, h('b', {}, 'Back')))];
  }
  return [h('h2', {}, d.coins >= TOO_RICH ? 'You are too rich. Send a friend away!' : 'Your turn. What do you do?'), h('div.friends-list', {}, ...MOVE_KINDS.map((kind) => {
    const { label, effect, role, target } = MOVES[kind];
    return h('button.friends-move', { disabled: !d.moves.includes(kind), onclick: () => {
      if (!target) return ctx.act('move', { kind });
      chosen.kind = kind;
      redraw();
    } }, h('b', {}, label, truth(d, role)), h('small', {}, effect));
  }))];
}

function news(state: PhoneState, d: FriendsPhone) {
  const { kind, by, target } = d.move!;
  if (d.block) return `${nameOf(state, d.block.by)} says: I know the ${ROLE_NAMES[d.block.role]}. That stops it!`;
  const { role } = MOVES[kind];
  const whom = target ? nameOf(state, target) : '';
  const effect = { work: '', gift: 'takes a gift of 2 coins', tax: 'gets 3 coins', steal: `steals 2 coins from ${whom}`, scandal: `prints a scandal, and ${whom} will lose a friend`, swap: 'swaps friends', exile: '' }[kind];
  return `${nameOf(state, by)} ${effect}${role ? `, and says: I know the ${ROLE_NAMES[role]}` : ''}.`;
}

function body(state: PhoneState, d: FriendsPhone, ctx: PhoneContext, redraw: () => void, chosen: { kind?: MoveKind }): Node[] {
  if (!d.hand.length) return [lead('You have no friends left. You may still make faces.')];
  const mine = d.turn === state.me.id;
  if (d.moves.length) return turn(state, d, ctx, redraw, chosen);
  if (d.phase === 'lose' && d.loser === state.me.id) {
    return [h('h2', {}, 'You lose a friend. Who has to go?'), h('div.friends-pick', {}, ...d.hand.map((role) => h('button', { onclick: () => ctx.act('drop', role) }, friendCard(role), h('b', {}, ROLE_NAMES[role]))))];
  }
  if (d.phase === 'swap' && mine) {
    const kept = new Set<number>();
    const send = h('button.big', { onclick: () => ctx.act('keep', [...kept]) }) as HTMLButtonElement;
    const cards = d.hand.map((role, i) => h('button', { onclick: () => {
      if (!kept.delete(i)) kept.add(i);
      while (kept.size > d.keep) kept.delete([...kept][0]);
      draw();
    } }, friendCard(role), h('b', {}, ROLE_NAMES[role])));
    const draw = () => {
      cards.forEach((card, i) => card.classList.toggle('picked', kept.has(i)));
      send.disabled = kept.size < d.keep;
      send.textContent = kept.size < d.keep ? `Keep ${d.keep - kept.size} more` : 'Keep these';
    };
    draw();
    return [h('h2', {}, `Keep ${d.keep === 1 ? 'one' : 'two'}. The others go.`), h('div.friends-pick', {}, ...cards), send];
  }
  if ((d.canDoubt || d.canBlock.length) && !d.accepted) {
    return [h('p.friends-news', {}, news(state, d)), h('div.friends-react', {},
      ...d.canBlock.map((role) => h('button.friends-move', { onclick: () => ctx.act('block', role) }, h('b', {}, `Stop it: I know the ${ROLE_NAMES[role]}`, truth(d, role)))),
      d.canDoubt && h('button.friends-move.doubt', { onclick: () => ctx.act('doubt') }, h('b', {}, 'I do not believe it!'), h('small', {}, 'If you are wrong, you lose a friend')),
      h('button.friends-move.fine', { onclick: () => ctx.act('accept') }, h('b', {}, 'Fine')))];
  }
  if (d.phase === 'react' && mine) return [lead('Look honest. They are thinking about it.')];
  if (d.phase === 'turn') return [lead(`${nameOf(state, d.turn)} is thinking.`)];
  return [lead(d.accepted && state.view.timer ? 'You let it happen.' : 'Look at the TV.')];
}

const table: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const own = h('div.friends-hand');
  const box = h('div.friends-body');
  root.append(own, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.friends-body, .friends-list, .friends-react, .friends-pick, .friends-move');
  const chosen: { kind?: MoveKind } = {};
  let shown = '';
  return (state) => {
    const d = state.view.data as FriendsPhone;
    clock.set(state.view.timer);
    root.classList.toggle('friends-idle', !state.view.timer);
    const key = JSON.stringify([d, !!state.view.timer]);
    if (key === shown) return;
    shown = key;
    if (!d.moves.length) chosen.kind = undefined;
    const choosing = (d.phase === 'swap' && d.turn === state.me.id) || (d.phase === 'lose' && d.loser === state.me.id);
    own.hidden = choosing || !d.hand.length;
    replace(own, ...d.hand.map((role) => h('span', {}, friendCard(role), ROLE_NAMES[role])), h('b.friends-purse', {}, coins(d.coins)));
    const draw = () => {
      replace(box, ...body(state, d, ctx, draw, chosen));
      fit();
    };
    draw();
  };
};

export const friendsScreens: Record<string, Screen> = {
  'friends:intro': introScreen,
  'friends:table': table,
  'friends:final': podiumScreen('Very well connected'),
};
