import { LINES, other, type Side, type Task, type TrolleyPhone } from '../../games/trolley/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { figure } from '../lib/trolley.ts';
import { finalScreen, introScreen, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './trolley.css';

const TURNED = 0.35;
const SEND_MS = 70;
const data = (s: PhoneState) => s.view.data as TrolleyPhone;
const driverOf = (s: PhoneState) => s.players.find((p) => p.id === data(s).driver)!.name;
const lead = (...parts: (string | HTMLElement)[]) => h('p.lead.tp-lead', {}, ...parts);
const line = (side: Side) => h('b.tp-line', { 'data-side': side }, LINES[side]);

/** What to say when nothing comes to mind. */
const TIPS = [
  'Point at the cutest one and whisper: "Look at that face."',
  'Say what will be in the newspaper tomorrow.',
  'Explain what the other track did last summer.',
  'Tell the driver who will be at the funeral.',
  'Start with: "I did not want to say this, but..."',
  'Offer the driver something. You do not have to own it.',
  'Give one of yours a name, and three children.',
  'Describe the noise that it will make.',
  'Read their detail again, slowly, with a sad voice.',
  'Ask the driver what their mother would do.',
  'Remind the driver what they said about themselves.',
  'Invent a prophecy. Be very precise.',
];

const TITLES: Record<Exclude<Task, 'detail'>, (d: TrolleyPhone) => (string | HTMLElement)[]> = {
  mood: () => ['You drive! Tell them something about you'],
  good: (d) => ['Somebody nice for your track, the ', line(d.side!)],
  terrible: (d) => ['Somebody awful for the other track, the ', line(other(d.side!))],
};

function start(root: HTMLElement) {
  const clock = timeBar(root);
  document.body.classList.add('full');
  return clock;
}

const count = (d: TrolleyPhone) => (d.tasks > 1 ? `Card ${d.tasks - d.left + 1} of ${d.tasks}` : '');

function moodNote(state: PhoneState) {
  const { mood, side } = data(state);
  return mood && side !== undefined ? h('p.tp-mood', {}, `${driverOf(state)}: "${mood}."`) : undefined;
}

/** A list where the first tap chooses and the button confirms. */
function chooser(items: { id: string; el: HTMLElement }[], label: (id: string) => string, confirm: (id: string) => void) {
  let chosen = '';
  const button = h('button.big.tp-go', { disabled: true, onclick: () => chosen && confirm(chosen) }, 'Choose one') as HTMLButtonElement;
  for (const { id, el } of items) {
    el.addEventListener('click', () => {
      chosen = id;
      for (const i of items) i.el.classList.toggle('picked', i.id === id);
      button.disabled = false;
      button.textContent = label(id);
    });
  }
  return button;
}

const bell = (ctx: PhoneContext) => h('button.big.tp-bell', { onclick: () => ctx.act('bell') }, 'Ring the bell');

const cast: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = start(root);
  const { task } = d;
  if (!task || task === 'detail') {
    if (d.side === undefined) root.append(lead('Lovely. Now they know how to talk to you.'));
    else root.append(lead('Done. Your track is the ', line(d.side), '.'), lead('Think about how to save it.'));
    return (state) => clock.set(state.view.timer);
  }
  const note = h('div');
  const items = d.hand.map((c) => ({
    id: c.id,
    el: h('button.choice.tp-card', { class: `choice tp-card ${c.look ? '' : 'plain'}` }, c.look && figure({ id: c.id, look: c.look }, task === 'terrible'), h('span', {}, c.text)),
  }));
  const button = chooser(items, () => (task === 'mood' ? 'That is me' : 'On the rails!'), (id) => ctx.act(task === 'mood' ? 'mood' : 'play', id));
  root.append(h('h2.tp-title', {}, ...TITLES[task](d), count(d) && h('small', {}, count(d))), note, h('div.tp-body', {}, h('div.choices.tp-cards', {}, ...items.map((i) => i.el)), button));
  const fit = fitScreen(root, '.choices, .choice, .tp-body');
  return (state) => {
    clock.set(state.view.timer);
    const mood = moodNote(state);
    if (mood && !note.firstChild) {
      note.append(mood);
      fit();
    }
  };
};

const detail: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = start(root);
  if (!d.task) {
    root.append(lead(d.side === undefined ? 'They are digging up secrets. Stay calm.' : 'Now prepare a very good speech.'));
    if (d.side === undefined) root.append(bell(ctx));
    return (state) => clock.set(state.view.timer);
  }
  let targets: { id: string; el: HTMLButtonElement }[] = [];
  const body = h('div.tp-body');
  const title = h('h2.tp-title');
  root.append(title, body);
  const fit = fitScreen(root, '.choices, .choice, .tp-body, .tp-targets, .tp-target');
  let taken = d.targets.filter((t) => t.taken).map((t) => t.id);

  function chooseDetail() {
    targets = [];
    title.textContent = '';
    title.append('Choose a detail', count(d) && h('small', {}, count(d)) || '');
    const items = d.hand.map((c) => ({ id: c.id, el: h('button.choice.tp-card.plain', {}, h('span', {}, `...${c.text}`)) }));
    body.textContent = '';
    body.append(h('div.choices.tp-cards', {}, ...items.map((i) => i.el)), chooser(items, () => 'Next: who?', chooseTarget));
    fit();
  }

  function chooseTarget(id: string) {
    title.textContent = `"...${d.hand.find((c) => c.id === id)!.text}"`;
    targets = d.targets.map((t) => ({ id: t.id, el: h('button.tp-target', { 'data-side': t.side }, figure(t, t.id[0] === 't'), h('span', {}, t.text)) as HTMLButtonElement }));
    const button = chooser(targets, () => 'Attach it', (target) => ctx.act('pin', { detail: id, target }));
    const column = (side: Side) => h('div.tp-column', {}, h('div.tp-head', { 'data-side': side }, side === d.side ? `Yours: ${LINES[side]}` : LINES[side]), ...targets.filter((_, i) => d.targets[i].side === side).map((t) => t.el));
    body.textContent = '';
    body.append(h('div.tp-targets', {}, column(0), column(1)), h('div.tp-row', {}, h('button.quiet.tp-go', { onclick: chooseDetail }, 'Back'), button));
    markTaken();
    fit();
  }

  function markTaken() {
    for (const t of targets) t.el.disabled = taken.includes(t.id);
  }
  chooseDetail();
  return (state) => {
    clock.set(state.view.timer);
    taken = data(state).targets.filter((t) => t.taken).map((t) => t.id);
    markTaken();
  };
};

const watch: Screen = (root, first, ctx) => {
  const d = data(first);
  start(root);
  root.append(lead(d.stage === 'board' ? 'Look at the TV. They are arriving.' : 'Look at the TV. There is some gossip.'));
  if (d.side === undefined) root.append(bell(ctx));
  else root.append(lead('You protect the ', line(d.side), '.'));
};

const talk: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = start(root);
  const speaker = d.speaker!;
  const mine = d.side === speaker;
  const body = h('div.tp-talk');
  const button = h('button.big.tp-go') as HTMLButtonElement;
  if (mine) {
    body.append(h('h2', {}, 'Talk! Save the ', line(speaker)), h('p.tp-say', {}, `Tell ${driverOf(first)} to hit the ${LINES[other(speaker)]}.`), h('p.tp-tip', {}, h('small', {}, 'No ideas?'), TIPS[Math.floor(Math.random() * TIPS.length)]));
    button.textContent = 'We have said enough';
    button.addEventListener('click', () => ctx.act('finish'));
  } else if (d.side === undefined) {
    body.append(h('h2', {}, 'Listen to the ', line(speaker)), h('p.tp-say', {}, 'Ask them anything. Do not show what you think.'));
    button.textContent = 'Thank you, enough';
    button.addEventListener('click', () => ctx.act('finish'));
  } else {
    body.append(h('h2', {}, 'The ', line(speaker), ' is talking'), h('p.tp-say', {}, 'You can object once in this round. Then say why.'));
    button.textContent = 'Objection!';
    button.classList.add('tp-object');
    button.addEventListener('click', () => ctx.act('object'));
  }
  root.append(body, button);
  const fit = fitScreen(root, '.tp-talk');
  return (state) => {
    const now = data(state);
    clock.set(state.view.timer);
    const heckler = !mine && d.side !== undefined;
    button.disabled = heckler && now.objected;
    if (heckler && now.objected) button.textContent = 'You have objected';
    const hidden = !heckler && !now.mayStop;
    if (button.hidden !== hidden) {
      button.hidden = hidden;
      fit();
    }
  };
};

const free: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = start(root);
  if (d.side === undefined) {
    const enough = h('button.big.tp-go', { onclick: () => ctx.act('enough') }, 'I have heard enough') as HTMLButtonElement;
    root.append(h('div.tp-talk', {}, h('h2', {}, 'They all talk at once'), h('p.tp-say', {}, 'They also guess what you will do. You get points if most of them are right.')), enough);
    fitScreen(root, '.tp-talk');
    return (state) => {
      clock.set(state.view.timer);
      enough.disabled = data(state).enough;
      if (enough.disabled) enough.textContent = 'Waiting for their guesses';
    };
  }
  const buttons = ([0, 1] as const).map((side) => h('button.tp-guess', { 'data-side': side, onclick: () => ctx.act('guess', side) }, h('small', {}, 'It hits the'), LINES[side]) as HTMLButtonElement);
  const title = h('h2.tp-title');
  root.append(title, h('div.tp-guesses', {}, ...buttons));
  return (state) => {
    clock.set(state.view.timer);
    const { guess } = data(state);
    title.textContent = guess === undefined ? `Keep arguing. And what will ${driverOf(state)} really do? It is a secret.` : 'Noted. You can still change it.';
    buttons.forEach((b, side) => b.classList.toggle('picked', guess === side));
  };
};

function leverBox(ctx: PhoneContext) {
  const knob = h('div.tp-knob');
  const slot = h('div.tp-slot', { role: 'slider', 'aria-label': 'Lever' }, h('div.tp-end', { 'data-side': 0 }, 'Red'), h('div.tp-end', { 'data-side': 1 }, 'Blue'), h('i'), knob);
  const button = h('button.big.tp-go', { disabled: true, onclick: () => { flush(); ctx.act('confirm'); } }, 'Move the lever') as HTMLButtonElement;
  let value = 0;
  let sent = 0;
  let waiting: number | undefined;
  let pulling = false;

  function flush() {
    clearTimeout(waiting);
    waiting = undefined;
    sent = Date.now();
    ctx.act('lever', Math.round(value * 100) / 100);
  }
  function show() {
    knob.style.top = `${50 + value * 36}%`;
    const side = value < 0 ? 0 : 1;
    const turned = Math.abs(value) >= TURNED;
    slot.dataset.side = turned ? String(side) : '';
    button.dataset.side = slot.dataset.side;
    button.disabled = !turned;
    button.textContent = turned ? `Hit the ${LINES[side]}` : 'Move the lever';
  }
  function pull(e: PointerEvent) {
    const box = slot.getBoundingClientRect();
    value = Math.min(1, Math.max(-1, ((e.clientY - box.top) / box.height - 0.5) / 0.36));
    show();
    if (waiting === undefined) waiting = window.setTimeout(flush, Math.max(0, SEND_MS - (Date.now() - sent)));
  }
  slot.addEventListener('pointerdown', (e) => {
    pulling = true;
    slot.setPointerCapture(e.pointerId);
    pull(e);
  });
  slot.addEventListener('pointermove', (e) => pulling && pull(e));
  for (const end of ['pointerup', 'pointercancel']) slot.addEventListener(end, () => (pulling = false));
  return h('div.tp-lever', {}, slot, h('div.tp-side', {}, h('p', {}, 'Move it as often as you like. Everybody sees it.'), button));
}

const lever: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = start(root);
  if (d.side === undefined) root.append(leverBox(ctx));
  else {
    root.append(h('div.tp-talk', {}, h('h2', {}, `${driverOf(first)} has the lever`), h('p.tp-say', {}, 'Beg. Loudly. And wave at the trolley.'),
      d.guess !== undefined && h('p.tp-tip', {}, h('small', {}, 'Your secret guess'), `It hits the ${LINES[d.guess]}`)),
      h('button.big.tp-go.tp-wave', { 'data-side': d.side, onclick: () => ctx.act('wave') }, 'Wave!'));
    fitScreen(root, '.tp-talk');
  }
  return (state) => clock.set(state.view.timer);
};

const go: Screen = (root, first) => {
  const d = data(first);
  start(root);
  root.append(lead(d.side === undefined ? 'You did this. Look at the TV.' : 'Look at the TV. Do not breathe.'));
};

const crash: Screen = (root, first) => {
  const { side, hit } = data(first);
  start(root);
  root.append(lead(side === undefined ? 'What have you done?' : side === hit ? 'Your track! They were so young.' : 'Not your track. You may look relieved.'));
};

const result: Screen = (root, first) => {
  const { points = 0, why } = data(first);
  start(root);
  root.append(h('div.score.tp-score', {}, h('p', {}, why ?? ''), h('div.display', {}, `+${points}`)));
};

export const trolleyScreens: Record<string, Screen> = {
  'trolley:intro': introScreen,
  'trolley:cast': cast,
  'trolley:board': watch,
  'trolley:detail': detail,
  'trolley:pin': watch,
  'trolley:talk': talk,
  'trolley:free': free,
  'trolley:lever': lever,
  'trolley:go': go,
  'trolley:crash': crash,
  'trolley:result': result,
  'trolley:scores': scoresScreen('Flattened, so far.'),
  'trolley:final': finalScreen('A clean conscience, at least.'),
};
