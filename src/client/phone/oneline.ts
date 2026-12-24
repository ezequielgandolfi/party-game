import type { CardView, OnelinePhone } from '../../games/oneline/view.ts';
import { COLORS, type Stroke } from '../../shared/drawing.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { paint } from '../lib/drawing.ts';
import { SEAL } from '../lib/oneline.ts';
import { accuseScreen } from './accuse.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar } from './common.ts';
import { easel } from './easel.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import { readyButton, secretCard } from './secret.ts';
import './oneline.css';

const RESEND_MS = 1500;

const data = (s: PhoneState) => s.view.data as OnelinePhone;
const nameOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)?.name ?? '';

/** Whatever it says is about as long for everybody. */
const advice = ({ word, first }: CardView) =>
  word ? (first ? 'You go first. Do not give it away!' : 'Draw a part of it. Do not give it away!')
    : first ? 'You go first. A big curve suits all!' : 'You do not know it. Copy the others!';

const secret = (card: CardView) => ({ title: card.word ?? 'You are the fraud', text: advice(card) });

const brief: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const { subject, card } = data(first);
  const ready = readyButton(() => ctx.act('ready'), 'I am ready', 'Read your card first');
  root.append(h('div.oneline-brief', {}, h('p.oneline-subject', {}, 'Please draw', h('b', {}, subject)),
    secretCard(secret(card!), { seal: SEAL, big: true, onRead: ready.unlock }), ready.el));
  fitScreen(root, '.oneline-brief, .secret-cover');
  return (state) => {
    clock.set(state.view.timer);
    ready.update(Boolean(data(state).ready));
  };
};

/** The drawing so far, in the largest square that fits. */
function sheet(lines: Stroke[]) {
  const canvas = h('canvas') as HTMLCanvasElement;
  const paper = h('div.paper', {}, canvas);
  const spot = h('div.paper-spot', {}, paper);
  let shown = lines;
  const fit = () => {
    if (!spot.isConnected) {
      removeEventListener('resize', fit);
      return;
    }
    const size = Math.floor(Math.min(spot.clientWidth, spot.clientHeight));
    paper.style.width = paper.style.height = `${size}px`;
    canvas.width = canvas.height = Math.round(size * Math.min(2, devicePixelRatio || 1));
    paint(canvas, shown);
  };
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
  return {
    spot,
    fit,
    set(next: Stroke[]) {
      if (next.length === shown.length) return;
      shown = next;
      paint(canvas, shown);
    },
  };
}

/** Tap whoever draws strangely. The server doesn't answer, so this sends it again if the next state disagrees. */
function suspects(first: PhoneState, ctx: PhoneContext) {
  let mark = data(first).mark;
  let sentAt = 0;
  const send = () => {
    sentAt = Date.now();
    ctx.act('mark', mark ?? null);
  };
  const others = data(first).artists.filter((a) => a.id !== first.me.id);
  const faces = others.map(({ id, ink }) => ({ id, el: h('button.oneline-mark', { 'aria-label': nameOf(first, id), onclick: () => {
    mark = mark === id ? undefined : id;
    send();
    show();
  } }, avatar(first.players.find((p) => p.id === id)!), h('i', { style: `background:${COLORS[ink]}` })) }));
  const label = h('p.oneline-label');
  const show = () => {
    for (const { id, el } of faces) el.classList.toggle('picked', id === mark);
    label.textContent = mark ? `You suspect ${nameOf(first, mark)}` : 'Who looks lost? Tap in secret';
  };
  show();
  return {
    el: h('div.oneline-doubt', {}, label, h('div.oneline-marks', { 'data-many': others.length > 6 }, ...faces.map((f) => f.el))),
    check(state: PhoneState) {
      if (data(state).mark !== mark && Date.now() - sentAt > RESEND_MS) send();
    },
  };
}

const watching = (talk: boolean): Screen => (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const status = h('p.oneline-status');
  const pic = sheet(data(first).lines);
  const doubt = suspects(first, ctx);
  const ready = readyButton(() => ctx.act('ready'), 'Ready to vote');
  root.append(h('div.studio', {}, pic.spot, h('div.studio-side', {}, status, secretCard(secret(data(first).card!), { seal: SEAL }), doubt.el, talk && ready.el)));
  fitScreen(root, '.studio');
  pic.fit();
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    pic.set(d.lines);
    doubt.check(state);
    const isNext = d.next === state.me.id;
    status.classList.toggle('oneline-soon', isNext);
    status.textContent = talk ? 'Argue! Whose line is odd?' : isNext ? 'You are next!' : d.artist === state.me.id ? 'Your line is on the wall' : `${nameOf(state, d.artist ?? '')} is drawing`;
    ready.update(Boolean(d.ready));
  };
};

const draw: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const { lines, artists, card, turn } = data(first);
  const status = h('p.oneline-status.oneline-soon', {}, 'Your turn! Draw one line');
  const pad = easel(ctx, [], {
    colors: [artists.find((a) => a.id === first.me.id)!.ink],
    live: true,
    under: lines,
    once(line) {
      status.textContent = 'Lovely. Look at the TV!';
      const send = () => ctx.act('line', { turn, line });
      send();
      // This screen goes away once the server has the line.
      const again = setInterval(() => (root.isConnected ? send() : clearInterval(again)), RESEND_MS);
    },
  });
  root.append(h('div.studio', {}, pad.spot, h('div.studio-side', {}, status, secretCard(secret(card!), { seal: SEAL }))));
  fitScreen(root, '.studio');
  pad.fit();
  return (state) => clock.set(state.view.timer);
};

const guess: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const { options } = data(first);
  if (!options) {
    root.append(h('p.lead', {}, 'The fraud is guessing. Keep a straight face!'));
    return (state) => clock.set(state.view.timer);
  }
  document.body.classList.add('full');
  const buttons = options.map((text) => ({ text, el: h('button.choice', { onclick: () => ctx.act('guess', text) }, text) as HTMLButtonElement }));
  root.append(h('h2', {}, 'They caught you! What did they draw?'), h('div.choices.many', {}, ...buttons.map((b) => b.el)));
  fitScreen(root, '.choices, .choice');
  return (state) => {
    clock.set(state.view.timer);
    const said = data(state).guess;
    if (!said) return;
    for (const { text, el } of buttons) {
      el.disabled = true;
      el.classList.toggle('picked', text === said);
    }
  };
};

const exhibit: Screen = (root, first) => {
  const { word, fraud, notes } = data(first).result!;
  root.append(h('p.lead', {}, 'It was supposed to be'), h('div.answer', {}, word),
    h('p.lead', {}, fraud === first.me.id ? 'You were the fraud.' : `${nameOf(first, fraud)} was the fraud.`),
    h('div.oneline-notes', {}, ...(notes.length ? notes : ['No points this time.']).map((n) => h('p', {}, n))));
};

const NOTHING = 'Nothing this round. The museum shop is hiring.';

export const onelineScreens: Record<string, Screen> = {
  'oneline:intro': introScreen,
  'oneline:brief': brief,
  'oneline:wait': watching(false),
  'oneline:draw': draw,
  'oneline:talk': watching(true),
  'oneline:vote': accuseScreen({
    title: 'Who is the fraud?', waiting: 'Look at the TV.', from: (d) => d.vote, note: (id, state) => (data(state).mark === id ? 'You suspected' : undefined),
  }),
  'oneline:watch': message('Hold your breath. Look at the TV!'),
  'oneline:guess': guess,
  'oneline:exhibit': exhibit,
  'oneline:scores': scoresScreen(NOTHING),
  'oneline:final': finalScreen(NOTHING),
};
