import {
  DANGER, friendsFor, POWER_NAMES, type Mark, type SecretView, type VillagePhone,
} from '../../games/village/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { ENVELOPE, HAT, NO, QUILL, ROLE_NAMES, SEAL, SIDE_NAMES, YES } from '../lib/village.ts';
import { introScreen, timeBar, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import { readyButton, roleScreen, secretCard, type Secret } from './secret.ts';
import './accuse.css';
import './village.css';

const HAUNT_MS = 6000;
const SURE_MS = 2500;

const data = (s: PhoneState) => s.view.data as VillagePhone;
const person = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!;
const nameOf = (s: PhoneState, id?: string) => (!id ? '' : id === s.me.id ? 'you' : person(s, id).name);
const start = (text: string) => text[0].toUpperCase() + text.slice(1);
const names = (s: PhoneState, ids: string[]) => ids.map((id) => nameOf(s, id)).join(' and ').replace(/ and (?=.* and )/g, ', ');

/** Everybody gets a picture, a title and some text. `brief` is for the strip that stays on the screen. */
function secretOf(s: PhoneState, brief = false): Secret {
  const { role, friends, gander, players } = data(s).secret as SecretView;
  const art = SEAL[role === 'villager' ? 'village' : 'goose'];
  const title = ROLE_NAMES[role];
  const after = `After ${DANGER} goose laws, become the clerk.`;
  if (role === 'villager') return { title, art, text: brief ? 'Pass village laws, and find the friends of the goose.' : 'Pass village laws. Find out who serves the goose, and send the Grand Gander away.' };
  if (role === 'friend') {
    const others = friends.length ? `With ${names(s, friends)}. ` : '';
    return { title, art, text: brief ? `${others}Grand Gander: ${nameOf(s, gander)}.` : `${others}The Grand Gander is ${nameOf(s, gander)}. Pass goose laws, and never admit it.` };
  }
  const known = friends.length ? `Your friend is ${names(s, friends)}. ` : `Your ${friendsFor(players)} friends know you${brief ? '. ' : ', but you do not know them. '}`;
  return { title, art, text: known + after };
}

/** The clock, the secret card, a title and a reason. All screens of the game share it. */
function desk(root: HTMLElement, first: PhoneState) {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const title = h('h2');
  const why = h('p');
  const body = h('div.vil-body');
  root.append(h('div.vil-desk', {}, h('div.vil-head', {}, secretCard(secretOf(first, true), { seal: ENVELOPE }), title, why), body));
  const fit = fitScreen(root, '.vil-desk, .vil-head, .vil-body, .vil-faces, .vil-face, .vil-tell button');
  return {
    body,
    fit,
    say(big: string, small = '') {
      if (title.textContent === big && why.textContent === small) return;
      title.textContent = big;
      why.textContent = small;
      fit();
    },
    tick(s: PhoneState) {
      root.classList.toggle('vil-still', !s.view.timer);
      clock.set(s.view.timer);
    },
  };
}

const NEXT: Record<string, Mark | undefined> = { none: 'trust', trust: 'doubt', doubt: undefined };

/** Private guesses about the others. The same for villagers and for friends of the goose. */
function notebook(s: PhoneState, ctx: PhoneContext) {
  const { others, marks } = data(s);
  const faces = others.map((id) => {
    let mark: Mark | undefined = marks[id];
    const label = h('small');
    const draw = () => {
      el.dataset.mark = mark ?? 'none';
      label.textContent = mark === 'trust' ? 'Trust' : mark === 'doubt' ? 'Doubt' : '...';
    };
    const el = h('button.vil-face', { onclick: () => { mark = NEXT[mark ?? 'none']; ctx.act('mark', { id, as: mark ?? null }); draw(); } }, avatar(person(s, id)), h('b', {}, person(s, id).name), label);
    draw();
    return el;
  });
  return [h('div.vil-label', {}, 'Your private notes. Tap a face.'), h('div.vil-faces', { 'data-many': faces.length > 4 }, ...faces)];
}

/** What is happening, and why it matters. */
function news(s: PhoneState): [title: string, why: string] {
  const d = data(s);
  const mayor = start(nameOf(s, d.mayor));
  const clerk = nameOf(s, d.clerk);
  const target = nameOf(s, d.target);
  switch (d.phase) {
    case 'pick': return [`${mayor} is choosing a clerk`, d.danger ? 'Never the Grand Gander! That would end the game.' : 'Say out loud who deserves it, and who does not.'];
    case 'vote': return ['The living are voting', `${mayor} as the mayor, ${clerk} as the clerk.`];
    case 'votes': return [d.passed ? 'Elected!' : 'Refused!', d.passed ? 'They get the laws now.' : 'The hat moves on. Look at who voted no.'];
    case 'check': return [`Is it ${clerk}?`, 'If the clerk is the Grand Gander, the geese win.'];
    case 'draw': return [`${mayor} has 3 laws`, 'One goes away in secret. Watch that face.'];
    case 'pass': return [`${start(clerk)} has 2 laws`, 'One of them will pass. Watch that face too.'];
    case 'veto': return ['Burn both laws?', `${start(clerk)} wants to. ${mayor} has to agree.`];
    case 'law': return ['A new law', 'Look at the TV.'];
    case 'talk': return ['Everybody argues', 'Look at the history on the TV.'];
    case 'power':
      if (d.stage === 'choosing') return [POWER_NAMES[d.kind!], `${mayor} is choosing somebody.`];
      if (d.stage === 'looking') return [POWER_NAMES[d.kind!], `${mayor} learns a secret${target ? ` about ${target}` : ''}. Listen, and doubt.`];
      return [POWER_NAMES[d.kind!], 'Look at the TV.'];
    default: return ['Look at the TV', ''];
  }
}

const wait: Screen = (root, first, ctx) => {
  const d = desk(root, first);
  d.body.append(...notebook(first, ctx));
  return (s) => {
    d.tick(s);
    d.say(...news(s));
  };
};

const roles = roleScreen({
  title: 'Who are you?',
  seal: ENVELOPE,
  note: (s) => `Among the ${s.players.length} of you: ${friendsFor(s.players.length)} ${friendsFor(s.players.length) === 1 ? 'friend' : 'friends'} of the goose, and the Grand Gander.`,
  secret: (s) => secretOf(s),
});

const choose: Screen = (root, first, ctx) => {
  const { choices, phase, kind, danger } = data(first);
  const d = desk(root, first);
  const [title, why] = phase === 'pick' ? ['Choose your clerk', danger ? 'If it is the Grand Gander, the geese win!' : 'You two will pass a law. All must vote for you first.']
    : kind === 'inspect' ? ['Whom do you check?', 'You will learn the side of this person, in secret.']
      : kind === 'hat' ? ['Who is the next mayor?', 'Give the hat to somebody you trust.'] : ['Who has to go?', 'If it is the Grand Gander, the village wins.'];
  d.body.append(h('div.vil-faces', { 'data-many': choices!.length > 4 }, ...choices!.map(({ id, why: no }) =>
    h('button.vil-face', { disabled: Boolean(no), onclick: () => ctx.act('choose', id) }, avatar(person(first, id)), h('b', {}, person(first, id).name), no && h('small', {}, no)))));
  d.say(title, why);
  return d.tick;
};

/** YES and NO look alike and change places, and the screen never shows what somebody chose. */
const vote: Screen = (root, first, ctx) => {
  const { mayor, clerk, swap, danger, ready } = data(first);
  const d = desk(root, first);
  let sent = ready;
  const seat = (id: string, badge: string, title: string) => h('div.vil-seat', {}, avatar(person(first, id)), h('i', { html: badge }), h('div', {}, h('b', {}, person(first, id).name), h('small', {}, title)));
  const buttons = [true, false].map((yes) => h('button.vil-ballot', { onclick: () => { ctx.act('vote', yes); sent = true; draw(); } }, h('i', { html: yes ? YES : NO }), yes ? 'Yes' : 'No'));
  if (swap) buttons.reverse();
  const box = h('div.vil-box');
  const draw = () => {
    box.classList.toggle('vil-sent', sent);
    replace(box, ...(sent ? [h('div.vil-in', {}, h('i', { html: ENVELOPE }), 'Your vote is in the box'), h('button.vil-again', { onclick: () => { sent = false; draw(); } }, 'Vote again')] : buttons));
    d.fit();
  };
  d.body.append(h('div.vil-pair', {}, seat(mayor!, HAT, 'Mayor'), seat(clerk!, QUILL, 'Clerk')), box);
  d.say('Do you want these two?', danger ? 'Danger! If the clerk is the Grand Gander, the geese win.' : 'If more say yes than no, they pass a law.');
  draw();
  return d.tick;
};

const lawCard = (law: { side: 'village' | 'goose'; text: string }, onRead?: () => void) =>
  h('div.vil-card', {}, secretCard({ title: SIDE_NAMES[law.side], text: law.text, art: SEAL[law.side] }, { seal: ENVELOPE, onRead }));

const cards: Screen = (root, first, ctx) => {
  const { cards: hand, phase, mayBurn, clerk, mayor } = data(first);
  const d = desk(root, first);
  const drop = phase === 'draw';
  const label = drop ? 'Throw away' : 'Pass it';
  const unread = new Set(hand!.keys());
  let sure = 0;
  const buttons = hand!.map((_, i) => h('button.vil-do', { disabled: true, onclick: () => press(i) }, label) as HTMLButtonElement);
  const reset = () => buttons.forEach((b) => { b.textContent = label; b.classList.remove('vil-sure'); });
  let armed = -1;
  const press = (i: number) => {
    clearTimeout(sure);
    reset();
    if (armed === i) {
      ctx.act('card', i);
      buttons.forEach((b) => (b.disabled = true));
      return;
    }
    armed = i;
    buttons[i].textContent = 'Sure?';
    buttons[i].classList.add('vil-sure');
    sure = window.setTimeout(() => { armed = -1; reset(); }, SURE_MS);
  };
  const read = (i: number) => {
    unread.delete(i);
    if (!unread.size) buttons.forEach((b) => (b.disabled = false));
  };
  d.body.append(h('div.vil-hand', { style: `--rows:${hand!.length}` }, ...hand!.map((law, i) => h('div.vil-row', {}, lawCard(law, () => read(i)), buttons[i]))));
  if (mayBurn) d.body.append(h('button.vil-again', { onclick: () => ctx.act('burn') }, 'Ask the mayor to burn both'));
  if (drop) d.say('Throw away 1 of these 3', `Hold each card to read it. ${start(nameOf(first, clerk))} gets the other two.`);
  else d.say('Pass 1 of these 2', `Hold each card to read it. ${start(nameOf(first, mayor))} gave them to you.`);
  return d.tick;
};

const veto: Screen = (root, first, ctx) => {
  const d = desk(root, first);
  d.body.append(h('div.vil-hand', { style: '--rows:2' }, ...data(first).cards!.map((law) => h('div.vil-row', {}, lawCard(law)))),
    h('div.vil-tell', {}, h('button', { onclick: () => ctx.act('agree', true) }, 'Burn them'), h('button', { onclick: () => ctx.act('agree', false) }, 'Do not burn them')));
  d.say('Burn both laws?', `${start(nameOf(first, data(first).clerk))} wants no law at all. A fire counts as a failed vote.`);
  return d.tick;
};

/** After a secret look, the mayor can tell everybody something, true or not. */
const tell: Screen = (root, first, ctx) => {
  const { kind, cards: laws, saw, target } = data(first);
  const d = desk(root, first);
  const say = (text: string, value: unknown) => h('button', { onclick: () => ctx.act('tell', value) }, text);
  if (kind === 'peek') {
    d.body.append(h('div.vil-hand', { style: '--rows:3' }, ...laws!.map((law) => h('div.vil-row', {}, lawCard(law)))),
      h('div.vil-label', {}, 'How many are goose laws? Tell everybody, true or not:'),
      h('div.vil-tell.vil-numbers', {}, ...[0, 1, 2, 3].map((n) => say(String(n), n)), say('Say nothing', null)));
    d.say('The next 3 laws', 'Hold a card to look. They stay on the pile.');
  } else {
    const who = nameOf(first, target);
    d.body.append(h('div.vil-hand', { style: '--rows:1' }, h('div.vil-row', {}, h('div.vil-card', {}, secretCard({ title: `${who}: ${saw === 'goose' ? 'goose!' : 'villager'}`, text: saw === 'goose' ? 'Serves the goose. You do not know if it is the Grand Gander.' : 'An honest villager. You can trust this one.', art: SEAL[saw!] }, { seal: ENVELOPE })))),
      h('div.vil-label', {}, 'Tell everybody, true or not:'),
      h('div.vil-tell', {}, say(`"${who} is a villager"`, 'village'), say(`"${who} serves the goose"`, 'goose'), say('Say nothing', null)));
    d.say(`The truth about ${who}`, 'Hold the card to read it. Only you can.');
  }
  return d.tick;
};

const talk: Screen = (root, first, ctx) => {
  const { claim, law } = data(first);
  const d = desk(root, first);
  const ready = readyButton(() => ctx.act('ready'), 'I have nothing more to say');
  let update = (_: PhoneState) => {};
  if (claim) {
    const buttons = claim.options.map((goose) => ({ goose, el: h('button', { onclick: () => ctx.act('claim', goose) }, h('span', {}, ...Array.from({ length: claim.of }, (_, i) => h('i', { html: SEAL[i < goose ? 'goose' : 'village'] }))),
      goose === claim.of ? 'Only goose' : goose ? `${goose} goose, ${claim.of - goose} village` : 'Only village') }));
    d.body.append(h('div.vil-label', {}, 'Your story, true or not. The TV shows it:'), h('div.vil-tell.vil-claims', {}, ...buttons.map((b) => b.el)));
    d.say(`What were your ${claim.of} cards?`, law === 'goose' ? 'A goose law passed. People want an explanation.' : 'Tell them, and see if they believe you.');
    update = (s) => buttons.forEach((b) => b.el.classList.toggle('vil-picked', data(s).claim?.said === b.goose));
  } else {
    d.body.append(...notebook(first, ctx));
    d.say('Argue!', 'Who chose this law, and who voted for them? Look at the TV.');
  }
  d.body.append(ready.el);
  d.fit();
  return (s) => {
    d.tick(s);
    update(s);
    ready.update(data(s).ready);
  };
};

const ghost: Screen = (root, first, ctx) => {
  const d = desk(root, first);
  const box = h('div.vil-haunts');
  let quiet = 0;
  const all: HTMLButtonElement[] = [];
  const act = (what: string, at?: string) => {
    ctx.act('haunt', { what, at });
    all.forEach((b) => (b.disabled = true));
    clearTimeout(quiet);
    quiet = window.setTimeout(() => all.forEach((b) => (b.disabled = false)), HAUNT_MS);
  };
  let built = '';
  return (s) => {
    d.tick(s);
    const { others } = data(s);
    const key = others.join();
    if (key !== built) {
      built = key;
      all.length = 0;
      const button = (cls: string, what: string, at: string | undefined, ...inside: (Node | string)[]) => {
        const el = h(`button.${cls}`, { onclick: () => act(what, at) }, ...inside) as HTMLButtonElement;
        all.push(el);
        return el;
      };
      replace(box, button('vil-do', 'candle', undefined, 'Kick a candle'), button('vil-do', 'creak', undefined, 'Tilt the table'), button('vil-do', 'wind', undefined, 'Cold wind'));
      replace(d.body, h('div.vil-label', {}, 'You are a ghost. Haunt the hall:'), box, h('div.vil-label', {}, 'Or tap a face to scare it:'),
        h('div.vil-faces', { 'data-many': others.length > 4 }, ...others.map((id) => button('vil-face', 'boo', id, avatar(person(s, id)), h('b', {}, person(s, id).name)))));
      d.fit();
    }
    d.say(...news(s));
  };
};

const end: Screen = (root, first, ctx) => {
  const prize = h('p');
  const { winner, role } = data(first).end!;
  const won = (role === 'villager') === (winner === 'village');
  root.append(h('div.vil-end', {}, h('i', { html: SEAL[winner] }), h('div.display', {}, won ? 'You won!' : 'You lost'),
    h('p', {}, winner === 'village' ? `The village is safe${won ? '' : ' from you'}.` : `All hail the Goose${won ? '' : ', like it or not'}.`), h('p', {}, `You were: ${ROLE_NAMES[role]}`), prize));
  if (first.me.vip) root.append(toLobby(ctx));
  return (s) => {
    const title = data(s).end?.prize;
    if (title) prize.textContent = `Your prize: ${title}`;
  };
};

export const villageScreens: Record<string, Screen> = {
  'village:intro': introScreen,
  'village:roles': roles,
  'village:wait': wait,
  'village:choose': choose,
  'village:vote': vote,
  'village:cards': cards,
  'village:veto': veto,
  'village:tell': tell,
  'village:talk': talk,
  'village:ghost': ghost,
  'village:end': end,
};
