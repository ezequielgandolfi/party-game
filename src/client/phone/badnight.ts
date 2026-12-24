import { checkPick, MIDDLE, type Slot } from '../../games/badnight/night.ts';
import { ROLE, type Role } from '../../games/badnight/roles.ts';
import type { BadnightPhone } from '../../games/badnight/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { closedCard, portrait, roleCard, SEAL } from '../lib/badnight.ts';
import { h, replay } from '../lib/dom.ts';
import { accuseScreen } from './accuse.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { readyButton, roleScreen, secretCard, type Secret } from './secret.ts';
import './badnight.css';

const data = (s: PhoneState) => s.view.data as BadnightPhone;
const playerAt = (s: PhoneState, slot: Slot) => s.players.find((p) => p.id === data(s).seats[slot])!;
const secret = (state: PhoneState): Secret => {
  const { role, text } = data(state).card!;
  return { title: ROLE[role].name, text, art: portrait(role) };
};

const holdCard = (state: PhoneState, onRead?: () => void) => {
  const el = secretCard(secret(state), { seal: SEAL, big: true, onRead });
  el.classList.add('badnight-hold');
  return el;
};

/** A long name gets smaller instead of breaking in two. The more tiles in a row, the fewer letters fit. */
const nameTag = (name: string, tiles: number) => {
  const letters = tiles > 6 ? 8.5 : tiles === 4 || tiles < 3 ? 16 : 10;
  return h('b', { style: `--long:${Math.min(1, letters / name.length)}` }, name);
};

const PLACES = ['Left', 'Centre', 'Right'];

/** The same table for everybody. Only the card, while it is held, says what to tap. */
const night: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const { rule, seats, me } = data(first);
  let picked: Slot[] = [];
  let read = false;
  const done = h('button.big', { disabled: true, onclick: () => ctx.act('pick', picked) }, 'Read your card first') as HTMLButtonElement;
  const tile = (slot: Slot, ...inside: HTMLElement[]) => {
    const el = h('button.badnight-tile', { onclick: () => tap(slot) }, ...inside);
    return { slot, el };
  };
  const people = seats.map((_, i) => i).filter((i) => i !== me).map((i) => tile(i, avatar(playerAt(first, i)), nameTag(playerAt(first, i).name, seats.length - 1)));
  const middle = PLACES.slice(0, MIDDLE).map((name, i) => tile(seats.length + i, closedCard(), h('b', {}, name)));
  const show = () => {
    for (const { slot, el } of [...people, ...middle]) el.classList.toggle('picked', picked.includes(slot));
    const ok = read && checkPick(rule!, picked, seats.length) === 'done';
    done.disabled = !ok;
    done.textContent = !read ? 'Read your card first' : ok ? 'Done' : 'Your card says what to tap';
  };
  const tap = (slot: Slot) => {
    const more = picked.includes(slot) ? picked.filter((s) => s !== slot) : [...picked, slot];
    const fits = (picks: Slot[]) => checkPick(rule!, picks, seats.length) !== 'wrong';
    if (fits(more)) picked = more;
    else if (fits([slot])) picked = [slot];
    else replay([...people, ...middle].find((t) => t.slot === slot)!.el, 'badnight-no');
    show();
  };
  root.append(holdCard(first, () => { read = true; show(); }),
    h('div.badnight-people', { 'data-count': people.length > 6 ? 'many' : people.length > 4 ? 'some' : 'few', style: `--n:${people.length === 4 ? 2 : people.length}` }, ...people.map((t) => t.el)),
    h('div.badnight-middle', {}, ...middle.map((t) => t.el)), done);
  fitScreen(root, '.badnight-people, .badnight-tile');
  return (state) => clock.set(state.view.timer);
};

const gossip: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const { question, seats } = data(first);
  root.append(h('h2.badnight-ask', {}, question), h('div.badnight-people.badnight-all', { 'data-count': seats.length > 6 ? 'many' : seats.length > 4 ? 'some' : 'few', style: `--n:${seats.length === 4 ? 2 : seats.length}` },
    ...seats.map((id, i) => h('button.badnight-tile', { onclick: () => ctx.act('gossip', id) }, avatar(playerAt(first, i)), nameTag(playerAt(first, i).name, seats.length)))),
  h('p.badnight-note', {}, 'Everybody gets this question. The village hears the result.'));
  fitScreen(root, '.badnight-ask, .badnight-people, .badnight-tile');
  return (state) => clock.set(state.view.timer);
};

const sleep: Screen = (root, first) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  root.append(h('div.badnight-bed', {}, h('p.lead', {}, 'Now sleep. The night is on the TV.'), holdCard(first)));
  fitScreen(root, '.badnight-bed');
  return (state) => clock.set(state.view.timer);
};

const talk: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const { cards } = data(first);
  let claim: Role | undefined;
  let open: Role | undefined;
  const chips = [...new Set(cards)].map((role) => {
    const copies = cards.filter((c) => c === role).length;
    return { role, el: h('button.badnight-pick', { 'data-side': ROLE[role].side, onclick: () => { open = role; show(); } },
      h('i', { html: portrait(role) }), h('b', {}, ROLE[role].name, copies > 1 && ` x${copies}`)) };
  });
  const about = h('p.badnight-about');
  const say = h('button.badnight-claim', { onclick: () => open && ctx.act('claim', open === claim ? null : open) }) as HTMLButtonElement;
  const ready = readyButton(() => ctx.act('ready'), 'Ready to vote', 'Good morning');
  const show = () => {
    for (const { role, el } of chips) {
      el.classList.toggle('badnight-open', role === open);
      el.classList.toggle('badnight-mine', role === claim);
    }
    about.textContent = open ? ROLE[open].power : 'Tap a card to see what it does, or to say that it is yours. You may lie.';
    say.disabled = !open;
    say.textContent = !open ? 'Say who you are' : open === claim ? 'Take it back' : `Say: ${ROLE[open].name}`;
  };
  show();
  root.append(h('div.badnight-talk', {}, h('div.badnight-mine-side', {}, holdCard(first), about, h('div.badnight-acts', {}, say, ready.el)),
    h('div.badnight-picks', {}, ...chips.map((c) => c.el))));
  fitScreen(root, '.badnight-talk, .badnight-mine-side, .badnight-picks, .badnight-about');
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('badnight-untimed', !state.view.timer);
    if (d.talking) ready.unlock();
    ready.update(d.ready);
    if (d.claim === claim) return;
    claim = d.claim;
    show();
  };
};

const accuse = accuseScreen({
  title: 'Who has to leave?', waiting: 'Look at the TV.', nobody: 'Nobody. There is no werewolf', from: (d) => d.vote,
  note: (id, state) => {
    const claim = data(state).claims[id];
    return claim && (state.players.length > 7 ? `"${ROLE[claim].name}"` : `Says: ${ROLE[claim].name}`);
  },
});

const vote: Screen = (root, first, ctx) => {
  const card = holdCard(first);
  card.classList.add('badnight-slim');
  root.append(card);
  return accuse(root, first, ctx);
};

const result: Screen = (root, first) => {
  document.body.classList.add('full');
  const { won, from, to, notes } = data(first).result!;
  const the = (role: Role) => `the ${ROLE[role].name}`;
  root.append(h('div.badnight-result', {}, roleCard(to), h('div', {}, h('h2', {}, won ? 'You win!' : 'You lose!'),
    h('p', {}, from === to ? `You woke up as ${the(to)}, as you went to bed.` : `You went to bed as ${the(from)}, and woke up as ${the(to)}.`),
    ...(notes.length ? notes : ['No points tonight.']).map((n) => h('p.badnight-prize', {}, n)))));
  fitScreen(root, '.badnight-result');
};

const NOTHING = 'Nothing this night. You could sell turnips.';

export const badnightScreens: Record<string, Screen> = {
  'badnight:intro': introScreen,
  'badnight:deal': (root, first, ctx) => roleScreen({ title: 'Who are you tonight?', seal: SEAL, secret })(root, first, ctx),
  'badnight:night': night,
  'badnight:gossip': gossip,
  'badnight:sleep': sleep,
  'badnight:talk': talk,
  'badnight:vote': vote,
  'badnight:watch': message('Look at the TV. Now the truth comes out!'),
  'badnight:result': result,
  'badnight:scores': scoresScreen(NOTHING),
  'badnight:final': finalScreen(NOTHING),
};

