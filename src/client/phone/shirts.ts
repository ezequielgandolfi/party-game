import { SLOGAN_LENGTH, type Choice, type Job, type ShirtsPhone } from '../../games/shirts/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { CLOTHS, LETTERING, tee, teeIcon } from '../lib/shirts.ts';
import { finalScreen, introScreen, scoresScreen, timeBar, writeForm } from './common.ts';
import { easel } from './easel.ts';
import type { Screen } from './main.ts';
import './shirts.css';

const data = (s: PhoneState) => s.view.data as ShirtsPhone;
const PIXELS = 640;
const COLORS = [0, 10, 1, 2, 3, 4, 5, 6];

const draw: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const d = data(first);
  const pad = easel(ctx, d.strokes!, { colors: COLORS });
  const paper = pad.spot.firstElementChild as HTMLElement;
  let color = d.color!;
  const cloth = h('button.tool.shirts-cloth', { 'aria-label': 'Another shirt colour', onclick: () => {
    color = (color + 1) % CLOTHS.length;
    ctx.act('color', color);
    dye();
  } });
  const dye = () => {
    cloth.innerHTML = teeIcon(color);
    pad.spot.style.background = CLOTHS[color].cloth;
    paper.style.background = CLOTHS[color].paper;
  };
  const idea = h('span');
  const last = d.count + 1 >= d.of;
  pad.spot.classList.add('shirts-patch');
  pad.tools.lastElementChild!.append(h('button.tool.shirts-done', { onclick: () => ctx.act('finish', d.count) }, last ? 'Done' : `Next (${d.count + 1} of ${d.of})`));
  root.append(h('div.studio', {}, pad.spot, h('div.studio-side', {},
    h('div.shirts-row', {}, cloth, h('button.shirts-idea', { onclick: () => ctx.act('idea') }, idea, h('b', {}, 'Idea'))), pad.tools)));
  document.body.classList.add('full');
  dye();
  pad.fit();
  return (state) => {
    clock.set(state.view.timer);
    const { theme, idea: now } = data(state);
    // The order stays there until somebody asks for an idea.
    idea.textContent = theme && now === d.idea ? theme : `Maybe ${now}?`;
    pad.update(data(state).strokes!.length);
  };
};

const write: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const { theme, of } = data(first);
  const form = writeForm(ctx, { action: 'slogan', label: 'A slogan for a shirt', send: 'Add it', maxlength: SLOGAN_LENGTH, suggest: 'Norbert, write one' });
  const input = form.el.querySelector('textarea')!;
  const list = h('div.shirts-written');
  const enough = h('button.quiet.shirts-enough', { onclick: () => ctx.act('enough') }, 'That is enough');
  root.append(h('p.fact.shirts-task', {}, theme ?? 'Write slogans that fit any picture.'), form.el, enough, list);
  let count = data(first).slogans!.length;
  let suggested = data(first).suggestion?.n ?? 0;
  const show = (slogans: string[]) => {
    enough.hidden = slogans.length < of;
    replace(list, h('p', {}, slogans.length < of ? `${slogans.length} of ${of} written` : `${slogans.length} written. More is better.`), ...[...slogans].reverse().map((s) => h('div', {}, s)));
  };
  show(data(first).slogans!);
  return (state) => {
    clock.set(state.view.timer);
    const { slogans, suggestion } = data(state);
    if (suggestion && suggestion.n !== suggested) {
      suggested = suggestion.n;
      input.value = suggestion.text;
    }
    if (slogans!.length === count) return;
    count = slogans!.length;
    input.value = '';
    show(slogans!);
  };
};

/** Keeps a shirt as large as its place allows. */
function square(spot: HTMLElement, el: HTMLElement) {
  const fit = () => {
    if (!spot.isConnected) {
      removeEventListener('resize', fit);
      return;
    }
    const size = Math.floor(Math.min(spot.clientWidth, spot.clientHeight));
    el.style.width = el.style.height = `${size}px`;
  };
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
  fit();
}

const SWIPE = 30;

const mix: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const d = data(first);
  const { pictures, slogans, choice } = d.hand!;
  let picture = Math.max(0, pictures.findIndex((p) => p.id === choice?.picture));
  let slogan = Math.max(0, slogans.findIndex((s) => s.id === choice?.slogan));
  let font = choice?.font ?? 0;
  // The shirt has the colour that the artist chose, until somebody picks another one.
  let color = choice && choice.color !== pictures[picture].color ? choice.color : undefined;
  const preview = tee(PIXELS);
  const chosen = (): Choice & { n: number } => ({
    n: d.count, picture: pictures[picture].id, slogan: slogans[slogan].id, color: color ?? pictures[picture].color, font,
  });
  const swatches = CLOTHS.map(({ cloth, name }, i) => h('button.shirts-dye', { style: `background:${cloth}`, 'aria-label': name, onclick: () => change(() => (color = i)) }));
  const styles = LETTERING.map(({ name }, i) => h('button.shirts-style', { 'data-style': i, onclick: () => change(() => (font = i)) }, name));
  const show = () => {
    const now = chosen();
    preview.set({ strokes: pictures[picture].strokes, text: slogans[slogan].text, color: now.color, font });
    swatches.forEach((s, i) => s.classList.toggle('on', i === now.color));
    styles.forEach((s, i) => s.classList.toggle('on', i === font));
  };
  const change = (how: () => void) => {
    how();
    show();
    ctx.act('mix', chosen());
  };
  const turnPicture = (by: number) => change(() => (picture = (picture + by + pictures.length) % pictures.length));
  const turnSlogan = (by: number) => change(() => (slogan = (slogan + by + slogans.length) % slogans.length));
  const arrow = (label: string, by: number, turn: (by: number) => void) =>
    h('button.shirts-turn', { 'aria-label': label, onclick: () => turn(by) }, h('i', { class: by > 0 ? 'next' : '' }));
  const spot = h('div.shirts-spot', {}, preview.el);
  let start: { x: number; y: number } | undefined;
  spot.addEventListener('pointerdown', (e) => {
    start = { x: e.clientX, y: e.clientY };
    spot.setPointerCapture(e.pointerId);
  });
  spot.addEventListener('pointerup', (e) => {
    const moved = start ? e.clientX - start.x : 0;
    if (Math.abs(moved) < SWIPE) return;
    const box = preview.el.getBoundingClientRect();
    (start!.y > box.top + box.height * 0.64 ? turnSlogan : turnPicture)(moved < 0 ? 1 : -1);
  });
  const send = h('button.big', { onclick: () => ctx.act('stitch', chosen()) }, d.of > 1 ? `Sew it (${d.count + 1} of ${d.of})` : 'Sew it');
  root.append(h('div.shirts-studio', {},
    h('div.shirts-bench', {},
      h('div.shirts-arrows', {}, h('small', {}, 'Picture'), arrow('Picture before', -1, turnPicture), h('small', {}, 'Words'), arrow('Slogan before', -1, turnSlogan)),
      spot,
      h('div.shirts-arrows', {}, h('small', {}, 'Picture'), arrow('Next picture', 1, turnPicture), h('small', {}, 'Words'), arrow('Next slogan', 1, turnSlogan))),
    h('div.shirts-side', {}, d.theme && h('p.shirts-theme', {}, d.theme), h('div.shirts-row', {}, ...swatches), h('div.shirts-row', {}, ...styles), send)));
  document.body.classList.add('full');
  show();
  square(spot, preview.el);
  return (state) => clock.set(state.view.timer);
};

const RESTS = {
  draw: ['Your drawings are in the machine.', 'It is not complaining yet.'],
  write: ['Your words are at the tailor.', 'He is reading them twice.'],
  mix: ['Your work here is done.', 'Now it has to win a fight.'],
};

const rest: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const { task, more, theme } = data(first);
  const [head, line] = RESTS[task!];
  root.append(h('div.shirts-pile', { html: teeIcon(4) }), h('p.lead', {}, head, h('br'), line));
  if (more) root.append(h('button.big', { onclick: () => ctx.act('more') }, theme ? 'Draw another one' : 'Draw one more'));
  return (state) => clock.set(state.view.timer);
};

const vote: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const { shirts, judge } = data(first);
  const head = h('h2.shirts-ask', {}, judge ? 'Which one is better?' : 'You designed one of these, so you cannot vote. Look innocent.');
  const buttons = shirts!.map((shirt, i) => {
    const el = tee(PIXELS, shirt).el;
    const spot = h('span.shirts-spot', {}, el);
    return { el: h('button.shirts-pick', { disabled: !judge, onclick: () => ctx.act('vote', i) }, spot, h('b', {}, i ? 'Right' : 'Left')) as HTMLButtonElement, spot, tee: el };
  });
  root.append(head, h('div.shirts-picks', {}, ...buttons.map((b) => b.el)));
  document.body.classList.add('full');
  for (const b of buttons) square(b.spot, b.tee);
  return (state) => {
    clock.set(state.view.timer);
    const { voted } = data(state);
    if (voted === undefined) return;
    head.textContent = 'Thank you. Waiting for the others.';
    buttons.forEach((b, i) => {
      b.el.disabled = true;
      b.el.classList.toggle('picked', i === voted);
    });
  };
};

const DID: Record<Job, string> = { drew: 'drew the picture', wrote: 'wrote the words', made: 'put it together' };

/** What the TV shows is about shirts, so this says what the player had to do with them. */
const watch = (idle: string, winner: string): Screen => (root) => {
  const head = h('p.lead');
  const paid = h('div.shirts-earned.display');
  root.append(head, paid);
  return (state) => {
    const { jobs = [], earned, won } = data(state);
    if (jobs.length) {
      const all = jobs.map((job) => DID[job]);
      const did = all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : all[0];
      head.textContent = won === false ? `That shirt was yours. You ${did}. It fought bravely.` : `You ${did}. ${winner}`;
    } else head.textContent = idle;
    paid.textContent = jobs.length && earned ? `+${earned}` : '';
  };
};

const order: Screen = (root, first) => {
  root.append(h('p.lead', {}, 'A special order:'), h('div.answer', {}, data(first).theme!), h('p.lead', {}, 'Think of something to draw.'));
};

export const shirtsScreens: Record<string, Screen> = {
  'shirts:intro': introScreen,
  'shirts:draw': draw,
  'shirts:write': write,
  'shirts:mix': mix,
  'shirts:rest': rest,
  'shirts:vote': vote,
  'shirts:ring': watch('Look at the ring!', ''),
  'shirts:champion': watch('A champion! Look at the TV.', 'And it beat everybody.'),
  'shirts:order': order,
  'shirts:hall': watch('The shirt of the year. Look at the TV.', 'It is in the hall of fame now.'),
  'shirts:scores': scoresScreen('No wages this time. Fashion is cruel.'),
  'shirts:final': finalScreen('No wages this time. Fashion is cruel.'),
};
