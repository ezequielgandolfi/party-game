import { HOURS, ROOMS, type EndPhone, type NightPhone, type Outcome, type Pen, type RoleView, type RoomId, type VotePhone } from '../../games/gremlin/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { badge, CRACK, roomArt } from '../lib/gremlin.ts';
import { accuseScreen } from './accuse.ts';
import { introScreen, message, timeBar, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import { playTask } from './gremlin-tasks.ts';
import type { PhoneContext, Screen } from './main.ts';
import './gremlin.css';

const data = (s: PhoneState) => s.view.data as NightPhone;
/** What is left of the hour for the slip, so that a phone that comes back late can still sign. */
const SIGN_MS = 7000;

function roleText({ gremlin, friends }: RoleView): [string, string] {
  if (!gremlin) return ['You are staff', 'Repair the hotel, and find out who breaks it. If anybody does.'];
  return ['You are a gremlin', `Make the hotel collapse. The small print on your slip says which pen ruins a repair.${friends.length ? ` ${friends.join(' and ')} helps you.` : ''}`];
}

/** Only readable while a finger holds it. From the outside it looks the same for everybody. */
function staffCard(role: RoleView, onRead?: () => void) {
  const [title, text] = roleText(role);
  const el = h('div.gremlin-card', { role: 'button' },
    h('div.gremlin-cover', {}, h('b.display', {}, 'Staff card'), h('span', {}, 'Hold to read')),
    h('div.gremlin-inside', {}, h('i', { html: badge(role.gremlin) }), h('div', {}, h('b', {}, title), h('p', {}, text))));
  let since = 0;
  const close = () => {
    if (since && performance.now() - since > 500) onRead?.();
    since = 0;
    el.classList.remove('open');
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    since = performance.now();
    el.classList.add('open');
  });
  for (const kind of ['pointerup', 'pointercancel']) el.addEventListener(kind, close);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return el;
}

const roles: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const { role } = first.view.data as { role: RoleView };
  const ready = h('button.big.gremlin-send', { disabled: true, onclick: () => ctx.act('ready') }, 'Read your card first') as HTMLButtonElement;
  root.append(h('h2', {}, 'Your secret. Hide the screen!'), staffCard(role, () => {
    if (ready.dataset.sent) return;
    ready.disabled = false;
    ready.textContent = 'I know who I am';
  }), ready);
  fitScreen(root, '.gremlin-card, .gremlin-inside');
  return (state) => {
    clock.set(state.view.timer);
    if (!(state.view.data as { ready: boolean }).ready) return;
    ready.dataset.sent = '1';
    ready.disabled = true;
    ready.textContent = 'Waiting for the others';
  };
};

const cracks = (n: number) => h('span.gremlin-cracks', {}, ...Array.from({ length: n }, () => h('i', { html: CRACK })));

function building(root: HTMLElement, d: NightPhone, ctx: PhoneContext) {
  let picked: RoomId | undefined;
  const go = h('button.big.gremlin-send', { disabled: true, onclick: () => picked && ctx.act('go', picked) }, 'Tap a broken room') as HTMLButtonElement;
  const rooms = d.rooms.map((room) => {
    const el = h('button.gremlin-room', { 'data-room': room.id, 'data-cracks': room.cracks, disabled: !room.cracks, onclick: () => {
      picked = room.id;
      for (const r of rooms) r.el.classList.toggle('picked', r.id === picked);
      go.disabled = false;
      go.textContent = `Go: ${ROOMS[picked].name}`;
    } }, h('i.gremlin-pic', { html: roomArt(room.id) }), h('b', {}, ROOMS[room.id].name), cracks(room.cracks)) as HTMLButtonElement;
    return { id: room.id, el };
  });
  root.append(h('div.gremlin-choose', {}, h('div.gremlin-plan', {}, ...rooms.map((r) => r.el)),
    h('div.gremlin-side', {}, h('p.gremlin-tip', {}, 'Each crack needs one good repair.'), go)));
}

function pantry(root: HTMLElement, ctx: PhoneContext) {
  const button = (value: string, title: string, text: string) => h('button.gremlin-chore', { onclick: () => ctx.act('go', value) }, h('b', {}, title), h('span', {}, text));
  root.append(h('h2', {}, 'You are locked in the pantry'), h('div.gremlin-chores', {},
    button('peel', 'Peel potatoes', 'Soup for everybody: the hotel gets 1 health.'), button('listen', 'Listen at the door', 'Find out where somebody is. Only you will know.')));
  fitScreen(root, '.gremlin-chores, .gremlin-chore');
}

const choose: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const d = data(first);
  document.body.classList.add('full');
  if (d.locked) pantry(root, ctx);
  else building(root, d, ctx);
  let gone = false;
  return (state) => {
    clock.set(state.view.timer);
    const { chosen } = data(state);
    if (!chosen || gone) return;
    gone = true;
    const going = chosen === 'peel' ? 'You look for a knife and the biggest potatoes.' : chosen === 'listen' ? 'You take a glass and tiptoe to the door.'
      : `You take your toolbox to the ${ROOMS[chosen].name.toLowerCase()}.`;
    replace(root, root.firstChild as Node, h('div.gremlin-middle', {}, h('p.lead', {}, going), h('p', {}, 'Keep it secret for now. Waiting for the others.')));
  };
};

function slip(root: HTMLElement, d: NightPhone, ctx: PhoneContext) {
  const kind = d.task!.kind;
  const room = kind === 'peel' || kind === 'listen' ? undefined : ROOMS[kind].name;
  const print = d.role.gremlin && room ? `The ${d.special} pen breaks it.` : `The ${d.special} pen is nearly dry.`;
  const pen = (color: Pen) => h('button.gremlin-pen', { 'data-pen': color, onclick: () => ctx.act('sign', color) },
    h('i', { html: `<svg viewBox="0 0 160 44" aria-hidden="true"><path d="M4 22l30-13v26z" fill="#fff6e0" stroke="#1d1a2f" stroke-width="5" stroke-linejoin="round"/><path d="M34 8h112q10 0 10 14t-10 14H34z" fill="${color === 'red' ? '#f2553d' : '#5cb8ff'}" stroke="#1d1a2f" stroke-width="5"/><path d="M92 8v28" stroke="#1d1a2f" stroke-width="5"/></svg>` }), h('b', {}, `${color === 'red' ? 'Red' : 'Blue'} pen`));
  root.append(h('div.gremlin-slip', {}, h('b.display', {}, 'Work slip'), h('p', {}, `${HOURS[d.hour]}. ${room ?? 'Pantry'}.`), h('p', {}, 'Sign with any pen you like.'), h('small', {}, print)),
    h('div.gremlin-pens', {}, ...d.pens.map(pen)));
  fitScreen(root, '.gremlin-slip');
}

const signed = ({ step, chosen, clue }: NightPhone) => {
  if (step !== 'done') return 'You were away. You are back next hour.';
  if (chosen === 'listen') return clue ?? 'You only heard your own stomach.';
  return chosen === 'peel' ? 'Signed. Now it is up to the soup.' : 'Signed. Let us hope that it holds.';
};

const work: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const box = h('div.gremlin-work');
  root.append(box);
  let shown = '';
  return (state) => {
    const d = data(state);
    const step = d.step ?? 'none';
    if (step === shown) return;
    shown = step;
    replace(box);
    if (step === 'task') playTask(box, d.task!, Math.min(d.task!.ms, Math.max(3000, (state.view.timer?.endsIn ?? 0) - SIGN_MS)), (won) => ctx.act('task', won));
    else if (step === 'sign') slip(box, d, ctx);
    else box.append(h('div.gremlin-middle', {}, h('p.lead', {}, signed(d)), h('p', {}, 'Look at the TV.')));
  };
};

const talk: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const d = data(first);
  document.body.classList.add('full');
  const ready = h('button.big.gremlin-send', { onclick: () => ctx.act('ready') }, 'Ready to vote') as HTMLButtonElement;
  root.append(h('h2', {}, 'Who was where? Talk!'),
    h('div.gremlin-notes', {}, ...d.notes.map((n) => h('p', {}, h('b', {}, HOURS[n.hour]), h('span', {}, n.text)))),
    h('div.gremlin-low', {}, staffCard(d.role), ready));
  fitScreen(root, '.gremlin-notes, .gremlin-inside');
  return (state) => {
    clock.set(state.view.timer);
    if (!data(state).ready) return;
    ready.disabled = true;
    ready.textContent = 'Waiting';
  };
};

const ballot = (s: { board: VotePhone['board'] }) => s.board;

const ENDS: Record<Outcome, [staff: string, gremlin: string]> = {
  triumph: ['You win! The hotel stands, and you knew the truth.', 'You lose. They saw your ears.'],
  stands: ['You win! The hotel stands. You accused the wrong one.', 'You lose, but nobody ever found you.'],
  draw: ['A draw. No hotel, but you found the gremlin.', 'A draw. No hotel, but they found you.'],
  gremlin: ['You lose. The gremlin fooled you.', 'You win! No hotel, and no idea that it was you.'],
  ruin: ['You lose. There was no gremlin. The hotel did it.', ''],
};

const final: Screen = (root, first, ctx) => {
  const { outcome, gremlin } = first.view.data as EndPhone;
  root.append(h('div.gremlin-end', {}, h('i', { html: badge(gremlin) }), h('p.lead', {}, ENDS[outcome][gremlin ? 1 : 0])));
  if (first.me.vip) root.append(toLobby(ctx));
};

export const gremlinScreens: Record<string, Screen> = {
  'gremlin:intro': introScreen,
  'gremlin:roles': roles,
  'gremlin:choose': choose,
  'gremlin:work': work,
  'gremlin:watch': message('Look at the TV!'),
  'gremlin:talk': talk,
  'gremlin:vote': accuseScreen({ title: 'Who goes to the pantry?', waiting: 'Look at the TV.', nobody: 'Nobody', from: ballot }),
  'gremlin:last': accuseScreen({ title: 'Who was the gremlin?', waiting: 'Look at the TV.', nobody: 'There was no gremlin', from: ballot }),
  'gremlin:reveal': message('Hold your breath. Look at the TV!'),
  'gremlin:recap': message('Look at the TV. This is what really happened.'),
  'gremlin:final': final,
};
