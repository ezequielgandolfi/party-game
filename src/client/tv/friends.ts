import { MOVES, ROLE_NAMES, type FriendsTv, type Role } from '../../games/friends/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { friendCard } from '../lib/friends.ts';
import { introScene, podiumScene, seatAt } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './friends.css';

function middle(state: TvState, d: FriendsTv): Node[] {
  const name = (id: string) => byId(state, id).name;
  const say = (text: string) => h('div.friends-say', {}, text);
  const note = (text: string) => h('div.friends-note', {}, text);
  const claim = (role: Role, text: string, sub: string) => [h('div.friends-claim', {}, friendCard(role), h('div', {}, say(text), note(sub)))];
  const { move, block, doubt, loser } = d;
  if (doubt && d.phase === 'doubt') {
    return claim(doubt.role, doubt.honest ? `${name(doubt.against)} told the truth!` : `${name(doubt.against)} lied!`,
      doubt.honest ? `${name(doubt.by)} should have believed it, and loses a friend` : `No ${ROLE_NAMES[doubt.role]} here. That costs a friend`);
  }
  if (loser) return [say(`${name(loser)} loses a friend`), note(d.phase === 'lose' ? 'Which one? That is a hard choice.' : 'Goodbye, and thank you for everything')];
  if (block) return claim(block.role, `${name(block.by)}: no! I know the ${ROLE_NAMES[block.role]}`, d.phase === 'result' ? 'Nobody dares to doubt it. It does not happen.' : 'Does anybody doubt that?');
  if (!move) return [say(`It is ${name(d.turn)}'s turn`), note('What will it be?')];
  const rule = MOVES[move.kind];
  const target = move.target && name(move.target);
  const effect = { work: 'gets 1 coin', gift: 'takes a gift of 2 coins', tax: 'gets 3 coins', steal: `steals from ${target}`, scandal: `prints a scandal about ${target}`, swap: 'swaps friends', exile: `sends away a friend of ${target}` }[move.kind];
  if (d.phase === 'react') {
    return rule.role
      ? claim(rule.role, `${name(move.by)}: I know the ${ROLE_NAMES[rule.role]}`, `${name(move.by)} ${effect}. Really?`)
      : [say(`${name(move.by)} ${effect}`), note(`Does anybody know the ${ROLE_NAMES[rule.blockers[0]]}, to stop it?`)];
  }
  return [say(`${name(move.by)} ${effect}`), note(d.phase === 'swap' ? 'Out with the old, in with the new' : ' ')];
}

const table: Scene = (root, first) => {
  const start = first.view.data as FriendsTv;
  const clock = timerBadge(root);
  const center = h('div.friends-center');
  root.append(h('div.friends-table'), center);
  const seats = start.seats.map(({ id }, i) => {
    const p = byId(first, id);
    const face = avatar(p);
    const cards = h('div.friends-cards');
    const coins = h('span.friends-coins');
    const ok = h('div.friends-ok', {}, 'Fine');
    const el = h('div.friends-seat', { style: seatAt(i, start.seats.length) }, h('div.friends-face', {}, face, ok), h('div.nick', {}, p.name), h('div.friends-own', {}, cards, coins));
    root.append(el);
    return { el, face, cards, coins };
  });
  let shown = '';
  return (state) => {
    const d = state.view.data as FriendsTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    const { seats: _, ...rest } = d;
    const key = JSON.stringify(rest);
    if (key !== shown) {
      shown = key;
      replace(center, ...middle(state, d));
    }
    d.seats.forEach((s, i) => {
      const { el, face, cards, coins } = seats[i];
      const out = !s.friends;
      el.className = `friends-seat ${d.turn === s.id ? 'turn' : ''} ${out ? 'out' : ''} ${s.accepts ? 'accepts' : ''} ${d.move?.target === s.id ? 'target' : ''} ${byId(state, s.id).connected ? '' : 'away'}`;
      const mood: Mood = out || d.loser === s.id ? 'sad' : d.phase === 'doubt' && d.doubt ? (d.doubt.honest === (d.doubt.against === s.id) ? (d.doubt.by === s.id || d.doubt.against === s.id ? 'happy' : 'idle') : d.doubt.by === s.id || d.doubt.against === s.id ? 'panic' : 'idle') : 'idle';
      setMood(face, mood);
      coins.textContent = String(s.coins);
      const wanted = JSON.stringify([s.friends, s.lost]);
      if (cards.dataset.shown === wanted) return;
      cards.dataset.shown = wanted;
      replace(cards, ...Array.from({ length: s.friends }, () => friendCard()), ...s.lost.map((role) => friendCard(role, 'lost')));
    });
  };
};

export const friendsScenes: Record<string, Scene> = {
  'friends:intro': introScene('Friends in High Places', [
    ['Know', 'You have two secret friends. Each one can do something for you.'],
    ['Lie', 'You can say that you know anybody. Until somebody doubts it.'],
    ['Survive', 'Caught lying, or wrong to doubt? You lose a friend. Lose both and you are out.'],
  ]),
  'friends:table': table,
  'friends:final': podiumScene,
};
