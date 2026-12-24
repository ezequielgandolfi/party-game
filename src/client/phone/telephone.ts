import { REACTIONS, TEXT_MAX, type Reaction, type TelephonePhone } from '../../games/telephone/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { picture } from '../lib/drawing.ts';
import { REACTION_ART, REACTION_NAMES } from '../lib/telephone.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { easel } from './easel.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './telephone.css';

const data = (s: PhoneState) => s.view.data as TelephonePhone;
const nameOf = (s: PhoneState, id: string) => (id === s.me.id ? 'you' : s.players.find((p) => p.id === id)!.name);

/** One row of buttons on the smallest phones, where they need to be wide enough to tap. */
const COLORS = [0, 1, 2, 3, 4, 5, 6, 11];
const RETRY_MS = 2100;

/** A text box that sends itself just before the time is up, because half a sentence is better than none. */
function writer(first: PhoneState, placeholder: string, label: string, send: (text: string) => void, automatic: boolean) {
  const input = h('textarea', { maxlength: TEXT_MAX, rows: 2, placeholder, autocomplete: 'off', 'aria-label': placeholder }) as HTMLTextAreaElement;
  const submit = () => {
    if (input.isConnected && input.value.trim()) send(input.value);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    submit();
  });
  if (automatic) setTimeout(submit, Math.max(0, (first.view.timer?.endsIn ?? 1e6) - 800));
  return { input, el: h('div.tel-write', {}, input, h('button.big', { onclick: submit }, label)) };
}

const choose: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const box = h('div.tel-choose');
  root.append(box);
  const fit = fitScreen(root, '.tel-choose, .tel-option');
  const list = () => {
    replace(box, h('h2', {}, 'Choose what you want to draw'),
      ...data(first).options.map((text, i) => h('button.tel-option', { onclick: () => ctx.act('choose', i) }, text)),
      h('button.quiet', { onclick: write }, 'Write my own'));
    fit();
  };
  function write() {
    const form = writer(first, 'Who does what, and where?', 'Draw this', (text) => ctx.act('choose', text), false);
    replace(box, h('h2', {}, 'Your own sentence. You have to draw it.'), form.el, h('button.quiet', { onclick: list }, 'Back to the list'));
    fit();
    form.input.focus();
  }
  list();
  return (state) => clock.set(state.view.timer);
};

const draw: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const { sentence, strokes } = data(first);
  const pad = easel(ctx, strokes, { colors: COLORS });
  const hint = h('div.tel-hint', {}, 'Draw here. No letters, no numbers.');
  if (!strokes.length) pad.spot.firstElementChild!.append(hint);
  pad.spot.addEventListener('pointerdown', () => hint.remove());
  root.append(h('div.studio.tel-desk-top', {},
    h('div.tel-order', {}, h('p', { 'data-size': sentence!.length > 44 ? 'long' : '' }, sentence!), h('button.big', { onclick: () => ctx.act('finish') }, 'Done')),
    pad.spot, h('div.studio-side', {}, pad.tools)));
  document.body.classList.add('full');
  pad.fit();
  return (state) => {
    clock.set(state.view.timer);
    const received = data(state).strokes.length;
    pad.update(received);
    // It doesn't resend anything right after a line, so it needs a second look.
    setTimeout(() => root.isConnected && pad.update(received), RETRY_MS);
  };
};

const describe: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const { look, back } = data(first);
  const { el } = writer(first, 'What do you see here?', 'Send', (text) => ctx.act('write', text), true);
  root.append(h('div.tel-describe', {}, h('div.tel-look', {}, picture(look!, 600)),
    h('div.tel-form', {}, h('p.tel-ask', {}, back ? 'You know this book. Still, write only what you see.' : 'What is this? One short sentence.'), el)));
  return (state) => clock.set(state.view.timer);
};

const THROW_MS = 900;

const wait: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const { strokes, wrote } = data(first);
  const title = h('p.tel-lead');
  const people = h('div.tel-busy');
  let thrown = 0;
  const faces = new Map(first.players.map((p) => [p.id, h('button.tel-face', {
    onclick: () => {
      if (Date.now() - thrown < THROW_MS) return;
      thrown = Date.now();
      ctx.act('throw', p.id);
      const face = faces.get(p.id)!.firstElementChild as HTMLElement;
      setMood(face, 'panic');
      setTimeout(() => setMood(face, 'idle'), 700);
    },
  }, avatar(p), h('b', {}, p.name))]));
  root.append(h('div.tel-wait', {}, wrote ? h('div.tel-mine', {}, wrote) : h('div.tel-mine.drawn', {}, picture(strokes, 600)), h('div', {}, title, people)));
  let shown = '-';
  return (state) => {
    clock.set(state.view.timer);
    const { busy } = data(state);
    if (busy.join() === shown) return;
    shown = busy.join();
    title.textContent = busy.length ? 'Done. Tap somebody who is still working, to throw paper at them.' : 'Everybody is done.';
    replace(people, ...busy.map((id) => faces.get(id)!));
  };
};

/** The three buttons that send a reaction to the TV. */
function reactions(ctx: PhoneContext) {
  const buttons = REACTIONS.map((kind) => {
    const el = h('button.tel-react', { 'aria-label': REACTION_NAMES[kind], onclick: () => {
      ctx.act('react', kind);
      el.classList.add('given');
      replay(el, 'tel-tap');
    } }, h('i', { html: REACTION_ART[kind] }), h('b', {}, REACTION_NAMES[kind]));
    return { kind, el };
  });
  return {
    el: h('div.tel-reacts', {}, ...buttons.map((b) => b.el)),
    given: (kinds: Reaction[]) => buttons.forEach(({ kind, el }) => el.classList.toggle('given', kinds.includes(kind))),
  };
}

const book: Screen = (root, _first, ctx) => {
  document.body.classList.add('full');
  const line = h('p.tel-lead');
  const buttons = reactions(ctx);
  const next = h('button.big.tel-next', { onclick: () => ctx.act('next') }) as HTMLButtonElement;
  root.append(h('div.tel-watch', {}, line, buttons.el, next));
  let shown = '';
  let at = -1;
  return (state) => {
    const { book: b, stage } = data(state);
    if (!b) return;
    const turns = b.turner === state.me.id;
    next.hidden = !turns;
    next.disabled = stage !== 'shown';
    next.textContent = b.at >= b.of - 1 && stage === 'shown' ? 'Close the book' : 'Next page';
    const key = `${b.at}${stage}${b.turner}`;
    if (key === shown) return;
    shown = key;
    const whose = b.owner === state.me.id ? 'your book' : `the book of ${nameOf(state, b.owner)}`;
    if (b.at < 0) line.textContent = `Look at the TV. This is ${whose}.${turns ? ' You turn the pages.' : ''}`;
    else if (stage === 'wait') line.textContent = 'And the next page is...';
    else if (b.mine) line.textContent = 'This page is yours. Look modest.';
    else if (b.at === 0) line.textContent = 'This is how it started.';
    else {
      const who = b.author ? nameOf(state, b.author) : 'Norbert';
      line.textContent = `${who} ${b.kind === 'drawing' ? 'drew' : 'wrote'} this. Do you like it?`;
    }
    if (stage !== 'shown' || at === b.at) return;
    at = b.at;
    buttons.given(b.given);
  };
};

const verdict: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const box = h('div.tel-choose');
  root.append(box);
  const fit = fitScreen(root, '.tel-choose, .tel-option');
  let shown = '';
  return (state) => {
    clock.set(state.view.timer);
    const { vote, stage } = data(state);
    const asks = stage === 'vote' && vote && vote.given === undefined && vote.options.length > 0;
    const key = asks ? 'ask' : stage === 'vote' ? 'done' : stage!;
    if (key === shown) return;
    shown = key;
    box.classList.toggle('tel-votes', !!asks);
    if (asks) {
      replace(box, h('h2', {}, 'Your favourite page of this book?'), ...vote.options.map((o) => h('button.tel-option.tel-pick', { onclick: () => ctx.act('vote', o.at) },
        h('i', {}, String(o.at + 1)), avatar(first.players.find((p) => p.id === o.author)!),
        h('span', {}, h('b', {}, nameOf(state, o.author)), o.text ? ` wrote: ${o.text}` : ' drew this'))));
    } else {
      replace(box, h('p.tel-lead', {}, key === 'compare' ? 'Is it still the same sentence?' : key === 'done' ? 'Thank you. Waiting for the others.' : 'Look at the TV!'), reactions(ctx).el);
    }
    fit();
  };
};

const award: Screen = (root, _first, ctx) => {
  document.body.classList.add('full');
  root.append(h('div.tel-watch', {}, h('p.tel-lead', {}, 'The prizes! Look at the TV, and clap with your thumbs.'), reactions(ctx).el));
};

export const telephoneScreens: Record<string, Screen> = {
  'telephone:intro': introScreen,
  'telephone:choose': choose,
  'telephone:draw': draw,
  'telephone:describe': describe,
  'telephone:wait': wait,
  'telephone:book': book,
  'telephone:verdict': verdict,
  'telephone:award': award,
  'telephone:final': podiumScreen('The most loved artist in the room.'),
};
