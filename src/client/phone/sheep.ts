import type { SheepPhone } from '../../games/sheep/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { Clock } from '../lib/clock.ts';
import { finalScreen, introScreen, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './sheep.css';

const data = (s: PhoneState) => s.view.data as SheepPhone;
const SEND_MS = 100;
const DEAD_ZONE = 0.18;

/** Sends only the latest value, and never too often. */
function throttled(send: (value: number) => void) {
  let sent = 0;
  let last = 0;
  let value = 0;
  let timer = 0;
  const flush = () => {
    timer = 0;
    if (value === last) return;
    last = value;
    sent = Date.now();
    send(value);
  };
  return (next: number) => {
    value = next;
    if (!timer) timer = window.setTimeout(flush, Math.max(0, SEND_MS - (Date.now() - sent)));
  };
}

function joystick(ctx: PhoneContext) {
  const knob = h('i');
  const pad = h('div.sheep-pad', { 'aria-label': 'Walk' }, knob);
  const steer = throttled((direction) => ctx.act('move', direction));
  let finger: number | undefined;
  const follow = (e: PointerEvent) => {
    const box = pad.getBoundingClientRect();
    const [x, y] = [(e.clientX - box.left) / box.width - 0.5, (e.clientY - box.top) / box.height - 0.5];
    const far = Math.hypot(x, y);
    const reach = Math.min(1, 0.32 / (far || 1));
    knob.style.transform = `translate(${x * reach * box.width}px, ${y * reach * box.height}px)`;
    steer(far < DEAD_ZONE / 2 ? 0 : ((Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8) + 1);
  };
  const release = (e: PointerEvent) => {
    if (e.pointerId !== finger) return;
    finger = undefined;
    knob.style.transform = '';
    steer(0);
  };
  pad.addEventListener('pointerdown', (e) => {
    if (finger !== undefined) return;
    finger = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    follow(e);
  });
  pad.addEventListener('pointermove', (e) => e.pointerId === finger && follow(e));
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, release as EventListener);
  return pad;
}

function eatButton(ctx: PhoneContext) {
  const button = h('button.sheep-eat', {}, 'Eat', h('small', {}, 'keep pressing'));
  const eat = (on: boolean) => {
    if (button.classList.contains('on') === on) return;
    button.classList.toggle('on', on);
    ctx.act('graze', on);
  };
  button.addEventListener('pointerdown', () => eat(true));
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, () => eat(false));
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  return button;
}

const play: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const me = h('div.sheep-me');
  const jobs = data(first).jobs.map(() => {
    const text = h('span');
    const fill = h('i');
    const el = h('div.sheep-job', {}, fill, text);
    const hold = new Clock(el, (left, total) => {
      fill.style.transform = `scaleX(${el.classList.contains('busy') ? 1 - left / total : 0})`;
    });
    return { el, text, hold };
  });
  const note = h('div.sheep-note');
  const tag = h('button.sheep-tag', { onclick: () => choose(true) }) as HTMLButtonElement;
  const controls = h('div.sheep-controls', {}, joystick(ctx), h('div.sheep-buttons', {}, eatButton(ctx), tag));
  const info = h('div.sheep-info', {}, me, ...jobs.map((j) => j.el), note);
  const main = h('div.sheep-main', {}, info, controls);

  const numbers = Array.from({ length: data(first).count }, (_, i) => h('button', { onclick: () => {
    ctx.act('tag', i);
    choose(false);
  } }, String(i + 1)) as HTMLButtonElement);
  const picker = h('div.sheep-picker', {}, h('h2', {}, 'Which sheep is a person?'), h('div.sheep-numbers', {}, ...numbers),
    h('button.quiet', { onclick: () => choose(false) }, 'Cancel'));
  const choose = (on: boolean) => {
    if (on) ctx.act('move', 0);
    picker.classList.toggle('show', on);
    main.classList.toggle('hide', on);
  };
  root.append(main, picker);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.sheep-main, .sheep-controls');
  let texts = '';

  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    replace(me, ...(d.sheep === undefined ? ['Caught! A new sheep is coming.'] : ['You are sheep ', h('b.display', {}, String(d.sheep + 1))]));
    controls.classList.toggle('off', d.sheep === undefined);
    d.jobs.forEach((job, i) => {
      const { el, text, hold } = jobs[i];
      text.textContent = job.text;
      el.classList.toggle('done', job.done);
      el.classList.toggle('busy', Boolean(job.hold));
      hold.set(job.hold ?? { endsIn: 0, total: 1 });
    });
    note.textContent = d.aim !== undefined ? `Pointing at sheep ${d.aim + 1}...` : d.result ?? '';
    tag.disabled = !d.tags || d.aim !== undefined;
    replace(tag, 'Tag', h('small', {}, d.tags ? `${d.tags} left` : 'none left'));
    numbers.forEach((b, i) => (b.disabled = i === d.sheep || d.closed.includes(i)));
    if (tag.disabled) choose(false);
    const now = info.textContent!;
    if (now !== texts) fit();
    texts = now;
  };
};

const reveal: Screen = (root, first) => {
  const { sheep, jobs } = data(first);
  const done = jobs.filter((j) => j.done).length;
  root.append(h('div.score', {}, h('p', {}, sheep === undefined ? 'You ended as nobody' : 'You were sheep'),
    h('div.display', {}, sheep === undefined ? '?' : String(sheep + 1)), h('p', {}, `${done} of ${jobs.length} jobs done`)));
};

export const sheepScreens: Record<string, Screen> = {
  'sheep:intro': introScreen,
  'sheep:play': play,
  'sheep:reveal': reveal,
  'sheep:scores': scoresScreen('Nothing this round. Not even grass.'),
  'sheep:final': finalScreen('Nothing this round. Not even grass.'),
};
