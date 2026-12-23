import { complaints, complaintsIn, complaintsOf, LETTERS, liftFor, type LiftPhone } from '../../games/lift/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { passenger, starName } from '../lib/lift.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import '../lib/lift.css';
import './lift.css';

const lead = (text: string) => h('p.lead', {}, text);
const lastsOf = (d: LiftPhone) => d.lifts.map((people) => people[people.length - 1]);

/** More than 5 go in two rows. */
const dots = (people: number[], places: number) => h('i', { style: places > 5 ? `width:${Math.ceil(places / 2) * 11}px` : '' }, ...Array.from({ length: places }, (_, i) => h('u', { class: i < people.length ? 'on' : '' })));

/** The lifts as they are now, small, because the others still have to walk in. */
const strip = (d: LiftPhone) => h('div.lift-strip', {}, ...d.lifts.map((people, i) =>
  h('div', {}, h('span', {}, LETTERS[i]), h('b', {}, String(people[people.length - 1])), dots(people, d.places))));

function hint(d: LiftPhone, n: number) {
  const lift = liftFor(lastsOf(d), n);
  const who = starName(n) ? `${starName(n)}. ` : '';
  if (lift < 0) return `${who}Lower than every lift, so you must empty one.`;
  const free = d.places - d.lifts[lift].length;
  return `${who}Now it fits lift ${LETTERS[lift]}, ${free ? `with ${free} place${free > 1 ? 's' : ''} left.` : 'which is full!'}`;
}

function chooser(d: LiftPhone, ctx: PhoneContext) {
  let chosen: number | undefined;
  const lifts = strip(d);
  const note = h('p.lift-hint', {}, 'Tap a passenger. More red marks, more complaints.');
  const send = h('button.lift-send', { disabled: true, onclick: () => chosen && ctx.act('send', chosen) }, 'Choose a passenger') as HTMLButtonElement;
  const cards = d.hand.map((n) => h('button.lift-card', { 'aria-label': `${n}, ${complaints(complaintsOf(n))}`, 'aria-pressed': 'false', onclick: () => choose(n) }, passenger(n, d.faces)));
  function choose(n: number) {
    chosen = n;
    cards.forEach((c, i) => {
      c.classList.toggle('chosen', d.hand[i] === n);
      c.setAttribute('aria-pressed', String(d.hand[i] === n));
    });
    const lift = liftFor(lastsOf(d), n);
    [...lifts.children].forEach((el, i) => el.classList.toggle('target', i === lift));
    note.textContent = hint(d, n);
    send.disabled = false;
    send.textContent = `Send ${n}`;
  }
  return h('div.lift-choose', {}, h('div.lift-side', {}, lifts, note), h('div.lift-hand', {}, ...cards), send);
}

const picker = (d: LiftPhone, ctx: PhoneContext) => h('div.lift-pick', {},
  h('h2', {}, `${d.sent} is lower than every lift. Empty one, and take its complaints:`),
  h('div.lift-options', {}, ...d.lifts.map((people, i) => h('button.lift-option', { onclick: () => ctx.act('take', i) },
    h('b', {}, `Lift ${LETTERS[i]}`), h('span', {}, complaints(complaintsIn(people))), h('small', {}, people.join(', '))))));

function news(state: PhoneState, d: LiftPhone) {
  const mine = d.now?.id === state.me.id;
  const { blame } = d;
  if (blame?.id === state.me.id) return `${blame.why === 'full' ? `Lift ${LETTERS[blame.lift]} was full.` : `You emptied lift ${LETTERS[blame.lift]}.`} ${complaints(blame.points)} for you.`;
  if (d.phase === 'overload' && mine) return 'One too many! This is your fault.';
  if (d.lift !== undefined) return `In lift ${LETTERS[d.lift]}. ${blame ? 'And somebody else has a problem.' : 'Safe.'}`;
  if (d.phase === 'pick') return `${state.players.find((p) => p.id === d.now!.id)!.name} has to empty a lift.`;
  if (d.phase === 'choose') return 'On the way. Now look at the lifts, and hope.';
  return d.late ? 'You were too slow, so the hotel chose for you.' : 'Look at the TV. The lowest number goes first.';
}

function body(state: PhoneState, d: LiftPhone, ctx: PhoneContext): (Node | false)[] {
  if (d.phase === 'end') return [lead('The rush hour is over. New passengers are coming.')];
  if (d.phase === 'choose' && d.sent === undefined) return [chooser(d, ctx)];
  if (d.mustPick) return [picker(d, ctx)];
  return [h('div.lift-news', { class: `lift-news ${d.blame?.id === state.me.id ? 'ouch' : ''}` }, passenger(d.sent!, d.faces), lead(news(state, d)))];
}

const table: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const total = h('div.lift-mine');
  const box = h('div.lift-body');
  root.append(total, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.lift-body, .lift-choose, .lift-side, .lift-hand, .lift-pick, .lift-options, .lift-option, .lift-news');
  let shown = '';
  return (state) => {
    const d = state.view.data as LiftPhone;
    clock.set(state.view.timer);
    root.classList.toggle('lift-idle', !state.view.timer);
    // Nothing here changes when the others choose, so that a push doesn't undo a tap.
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    replace(total, `You have ${complaints(d.total)}`);
    replace(box, ...body(state, d, ctx));
    fit();
  };
};

export const liftScreens: Record<string, Screen> = {
  'lift:intro': introScreen,
  'lift:table': table,
  'lift:final': podiumScreen('Hardly a complaint'),
};
