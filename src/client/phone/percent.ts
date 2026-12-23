import { betsFor, BET_POINTS, MUCH, MUCH_POINTS, PICKS, type PercentPhone } from '../../games/percent/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { betIcon, BET_NAMES } from '../lib/percent.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './percent.css';

const data = (s: PhoneState) => s.view.data as PercentPhone;
const SEND_MS = 120;
const nameOf = (s: PhoneState) => s.players.find((p) => p.id === data(s).question!.expert)!.name;

const answers: Screen = (root, first, ctx) => {
  const { text, number, of } = data(first).secret!;
  const clock = timeBar(root);
  const say = (yes: boolean) => () => ctx.act('answer', { at: number - 1, yes });
  root.append(h('div.percent-small', {}, `About you, ${number} of ${of}`), h('div.percent-ask', {}, text),
    h('div.percent-yesno', {}, h('button.yes', { onclick: say(true) }, 'Yes'), h('button.no', { onclick: say(false) }, 'No')),
    h('div.percent-small', {}, 'Only the percentage is shown, never who said what.'));
  document.body.classList.add('full');
  fitScreen(root, '.percent-ask');
  return (state) => clock.set(state.view.timer);
};

/** The slider of the expert, or a request to help. */
const guess: Screen = (root, first, ctx) => {
  const { role, kind, question, guess: before } = data(first);
  const clock = timeBar(root);
  if (role === 'crowd') {
    root.append(h('div.percent-ask', {}, kind === 'room' && h('small', {}, 'What percentage of you said yes?'), question!.text),
      h('div.percent-tip', {}, h('b', {}, `${nameOf(first)} is the expert.`), h('p', {}, 'Say out loud what you think!'), h('p', {}, 'After that, you bet: higher or lower?')));
    document.body.classList.add('full');
    fitScreen(root, '.percent-ask, .percent-tip');
    return (state) => clock.set(state.view.timer);
  }
  const steps = question!.steps ?? Array.from({ length: 101 }, (_, i) => i);
  const nearest = (percent: number) => steps.reduce((best, s, i) => (Math.abs(s - percent) < Math.abs(steps[best] - percent) ? i : best), 0);
  let at = nearest(before ?? 50);
  let timer = 0;
  let locked = false;
  const number = h('div.percent-big.display', {}, before === undefined ? '?' : `${steps[at]}%`);
  const fill = h('i.percent-juice');
  const knob = h('i.percent-knob');
  const bar = h('div.percent-bar', { class: `percent-bar${question!.steps ? ' stepped' : ''}` }, h('div.percent-glass', {}, fill), knob);
  if (question!.steps) bar.append(...steps.map((s) => h('i.percent-notch', { style: `left:${s}%` })));
  const draw = () => {
    fill.style.transform = `scaleX(${steps[at] / 100})`;
    knob.style.left = `${steps[at]}%`;
  };
  const send = () => {
    timer = 0;
    ctx.act('set', steps[at]);
  };
  const lock = h('button.big', { disabled: before === undefined, onclick: () => {
    clearTimeout(timer);
    send();
    ctx.act('lock');
  } }, before === undefined ? 'Move the slider' : 'That is my guess') as HTMLButtonElement;
  const move = (to: number) => {
    if (locked) return;
    at = Math.max(0, Math.min(steps.length - 1, to));
    draw();
    number.textContent = `${steps[at]}%`;
    lock.disabled = false;
    lock.textContent = 'That is my guess';
    if (!timer) timer = window.setTimeout(send, SEND_MS);
  };
  const follow = (e: PointerEvent) => {
    const box = bar.getBoundingClientRect();
    move(nearest(((e.clientX - box.left) / box.width) * 100));
  };
  bar.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    follow(e);
  });
  bar.addEventListener('pointermove', (e) => bar.hasPointerCapture(e.pointerId) && follow(e));
  draw();
  root.append(
    h('div.percent-ask', {}, kind === 'room' && h('small', {}, 'What percentage of you said yes?'), question!.text),
    h('div.percent-set', {}, h('button.percent-nudge', { 'aria-label': 'Less', onclick: () => move(at - 1) }, '−'), number,
      h('button.percent-nudge', { 'aria-label': 'More', onclick: () => move(at + 1) }, '+')),
    h('div.percent-spot', {}, bar), lock);
  document.body.classList.add('full');
  fitScreen(root, '.percent-ask');
  return (state) => clock.set(state.view.timer);
};

const bet: Screen = (root, first, ctx) => {
  const { role, kind, question, guess: number } = data(first);
  const clock = timeBar(root);
  if (role === 'expert') {
    root.append(h('div.score', {}, h('p', {}, 'Your guess'), h('div.display', {}, `${number}%`), h('p', {}, 'The others are betting against you. Look confident.')));
    return (state) => clock.set(state.view.timer);
  }
  const buttons = betsFor(kind!, number!).map((b) => {
    const much = b.startsWith('much');
    const el = h('button.percent-bet', { 'data-bet': b, onclick: () => ctx.act('bet', b) },
      h('span.percent-arrow', { html: betIcon(b) }), h('span.percent-name', {}, BET_NAMES[b], much && h('small', {}, `${MUCH} or more away`)),
      h('b', {}, `${much ? MUCH_POINTS : BET_POINTS}`)) as HTMLButtonElement;
    return { b, el };
  });
  root.append(h('div.percent-ask.tight', {}, question!.text), h('div.percent-claim', {}, 'The guess is ', h('b', {}, `${number}%`), '. The truth is:'),
    h('div.percent-bets', {}, ...buttons.map((b) => b.el)));
  document.body.classList.add('full');
  fitScreen(root, '.percent-ask, .percent-bets, .percent-bet');
  return (state) => {
    clock.set(state.view.timer);
    const mine = data(state).bet;
    if (!mine) return;
    for (const { b, el } of buttons) {
      el.disabled = true;
      el.classList.toggle('picked', b === mine);
    }
  };
};

const reveal: Screen = (root, first) => {
  const { role, bet: mine } = data(first);
  const box = h('div.score', {}, h('p', {}, role === 'crowd' && !mine ? 'You did not bet.' : mine ? `Your bet: ${BET_NAMES[mine].toLowerCase()}` : 'Now it gets serious.'), h('p', {}, 'Look at the TV!'));
  root.append(box);
  let shown = false;
  return (state) => {
    const { points } = data(state);
    if (points === undefined || shown) return;
    shown = true;
    const praise = role === 'expert' ? (points >= 1000 ? 'What an expert!' : points ? 'Not bad, professor' : 'That was far away') : points ? 'Good bet!' : 'No luck';
    replace(box, h('p', {}, praise), h('div.display', {}, `+${points}`));
  };
};

const rank: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const chosen: number[] = [];
  const send = h('button.big', { onclick: () => ctx.act('rank', chosen) }) as HTMLButtonElement;
  const cards = data(first).statements.map((text, i) => h('button.percent-tile', { onclick: () => toggle(i) }, text) as HTMLButtonElement);
  const draw = () => {
    cards.forEach((c, i) => c.classList.toggle('picked', chosen.includes(i)));
    send.disabled = chosen.length < PICKS;
    send.textContent = chosen.length < PICKS ? `${chosen.length} of ${PICKS} picked` : 'Send these three';
  };
  const toggle = (i: number) => {
    const at = chosen.indexOf(i);
    if (at >= 0) chosen.splice(at, 1);
    else if (chosen.length < PICKS) chosen.push(i);
    draw();
  };
  root.append(h('div.percent-claim', {}, 'Which three have the highest percentage?'), h('div.percent-tiles', {}, ...cards), send);
  draw();
  document.body.classList.add('full');
  fitScreen(root, '.percent-tiles, .percent-tile');
  return (state) => {
    clock.set(state.view.timer);
    const { picks } = data(state);
    if (!picks) return;
    chosen.splice(0, chosen.length, ...picks);
    draw();
    for (const b of [...cards, send]) b.disabled = true;
    send.textContent = 'Sent';
  };
};

const open: Screen = (root) => {
  const box = h('div.score', {}, h('p', {}, 'Look at the TV!'));
  root.append(box);
  return (state) => {
    const { hits, gained } = data(state);
    if (hits !== undefined) replace(box, h('p', {}, `You found ${hits} of ${PICKS}`), h('div.display', {}, `+${gained}`));
  };
};

export const percentScreens: Record<string, Screen> = {
  'percent:intro': introScreen,
  'percent:answers': answers,
  'percent:answered': message('Thank you. Your secrets are safe. Wait for the others.'),
  'percent:guess': guess,
  'percent:bet': bet,
  'percent:reveal': reveal,
  'percent:scores': scoresScreen('Zero percent of the points.'),
  'percent:rank': rank,
  'percent:open': open,
  'percent:final': finalScreen('One hundred percent finished.'),
};
