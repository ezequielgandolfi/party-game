import { MAX_ANSWER, type AnswerView, type ImpostorPhone } from '../../games/impostor/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { answerParts, SEAL } from '../lib/impostor.ts';
import { accuseScreen } from './accuse.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar, writeForm } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import { readyButton, secretCard } from './secret.ts';
import './impostor.css';

const data = (s: PhoneState) => s.view.data as ImpostorPhone;
const blank = (text: string) => text.replace('____', '______');
const plain = ({ text, who }: AnswerView, state: PhoneState) => text ?? state.players.find((p) => p.id === who)?.name ?? '';

/** A number from 0 up to the highest one, with a slider and two buttons. */
function dialer(max: number, send: (value: number) => void) {
  let at = Math.round(max / 2);
  const number = h('b.impostor-number.display', {}, '?');
  const fill = h('i.impostor-fill');
  const knob = h('i.impostor-knob');
  const bar = h('div.impostor-bar', {}, h('div.impostor-rail', {}, fill), knob);
  const lock = h('button.big', { disabled: true, onclick: () => send(at) }, 'Choose a number') as HTMLButtonElement;
  const draw = () => {
    fill.style.width = knob.style.left = `${(at / max) * 100}%`;
  };
  const move = (to: number) => {
    at = Math.max(0, Math.min(max, to));
    draw();
    number.textContent = String(at);
    lock.disabled = false;
    lock.textContent = 'Send';
  };
  const follow = (e: PointerEvent) => {
    const box = bar.getBoundingClientRect();
    move(Math.round(((e.clientX - box.left) / box.width) * max));
  };
  bar.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    follow(e);
  });
  bar.addEventListener('pointermove', (e) => bar.hasPointerCapture(e.pointerId) && follow(e));
  draw();
  return h('div.impostor-dialer', {}, h('div.impostor-set', {}, h('button.impostor-step', { 'aria-label': 'Less', onclick: () => move(at - 1) }, '−'), number,
    h('button.impostor-step', { 'aria-label': 'More', onclick: () => move(at + 1) }, '+')), h('div.impostor-slot', {}, bar), lock);
}

function inputFor(first: PhoneState, ctx: PhoneContext) {
  const { kind, max } = data(first);
  const send = (value: unknown) => ctx.act('answer', value);
  if (kind === 'number') return dialer(max, send);
  if (kind === 'rate') {
    return h('div.impostor-rates', {}, ...Array.from({ length: max }, (_, i) => h('button.impostor-rate.display', { onclick: () => send(i + 1) }, String(i + 1))));
  }
  if (kind === 'who') {
    const { players, me } = first;
    return h('div.accuse-all', { 'data-many': players.length > 6, 'data-few': players.length < 5 }, ...players.map((p) =>
      h('button.accuse-one', { onclick: () => send(p.id) }, avatar(p), h('span', {}, h('b', { 'data-long': p.name.length > 9 }, p.id === me.id ? 'Me' : p.name)))));
  }
  return writeForm(ctx, { action: 'answer', label: kind === 'word' ? 'A word or two' : 'Finish the sentence', send: 'Send', maxlength: MAX_ANSWER, rows: 1 }).el;
}

const ask: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const box = h('div.impostor-ask', {}, h('p.impostor-question', {}, blank(data(first).question!)), inputFor(first, ctx));
  root.append(box);
  fitScreen(root, '.impostor-ask, .accuse-all, .accuse-one');
  let done = false;
  return (state) => {
    clock.set(state.view.timer);
    const { answer } = data(state);
    if (!answer || done) return;
    done = true;
    (document.activeElement as HTMLElement | null)?.blur();
    replace(box, h('p.impostor-lead', {}, 'Your answer is'), h('div.impostor-sent', {}, ...answerParts(answer, state.players)),
      h('p.impostor-lead', {}, 'Tell nobody what you were asked!'));
  };
};

const lineup: Screen = (root, first) => {
  const { answer } = data(first);
  root.append(h('p.lead', {}, 'Look at the wall! What was the question?'));
  if (answer) root.append(h('p.impostor-lead', {}, answer.norbert ? 'Norbert answered for you:' : 'You said:'), h('div.impostor-sent', {}, ...answerParts(answer, first.players)));
};

const card: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const { question, card: secret, answer } = data(first);
  const { odd, asked, tip } = secret!;
  const status = h('p.impostor-status');
  const ready = readyButton(() => ctx.act('ready'), 'Ready to vote', 'Read your card first');
  const hidden = secretCard({
    title: odd ? 'You are the impostor!' : 'You had the same question', text: `${odd ? `You were asked: ${blank(asked)}` : 'You are innocent.'} ${tip}`,
  }, { seal: SEAL, big: true });
  root.append(h('div.impostor-brief', {},
    h('p.impostor-question', {}, h('small', {}, 'The real question'), blank(question!)),
    hidden,
    h('p.impostor-said', {}, answer!.norbert ? 'Norbert wrote for you: ' : 'You said: ', h('b', {}, plain(answer!, first))), status, ready.el));
  fitScreen(root, '.impostor-brief');
  return (state) => {
    const { talking, lamp } = data(state);
    clock.set(state.view.timer);
    if (talking) ready.unlock();
    ready.update(data(state).ready);
    status.classList.toggle('impostor-light', lamp);
    status.textContent = lamp ? 'The light is on you. Explain!' : talking ? 'Argue! Who is lying?' : 'Hold the card, in secret';
  };
};

const result: Screen = (root, first) => {
  const { title, notes } = data(first).result!;
  root.append(h('p.lead', {}, title), h('div.impostor-notes', {}, ...(notes.length ? notes : ['No points this time.']).map((n) => h('p', {}, n))));
};

const NOTHING = 'Nothing this round. Work on your moustache.';

export const impostorScreens: Record<string, Screen> = {
  'impostor:intro': introScreen,
  'impostor:ask': ask,
  'impostor:lineup': lineup,
  'impostor:card': card,
  'impostor:vote': accuseScreen({
    title: 'Who is the impostor?', waiting: 'Look at the TV.', nobody: 'Nobody. All are honest', from: (d) => d.vote,
    note: (id, state) => {
      const answer = data(state).answers.find((a) => a.id === id);
      return answer && plain(answer, state);
    },
  }),
  'impostor:watch': message('Hold on to your moustache. Look at the TV!'),
  'impostor:result': result,
  'impostor:scores': scoresScreen(NOTHING),
  'impostor:final': finalScreen(NOTHING),
};
