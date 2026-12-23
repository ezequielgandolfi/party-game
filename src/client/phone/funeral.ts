import { PLAYS, READY, signed, targetsOf, tooLate, type CardView, type FuneralPhone, type MemberView } from '../../games/funeral/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { coffinIcon, eventArt, moodName, portrait, TONES } from '../lib/funeral.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './funeral.css';

/** What this player is planning. It stays while the others play. */
interface Plan { card?: string; target?: string }

const nameOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!.name;
const badge = (c: CardView) => h('b.fun-badge', { class: `fun-badge ${c.kind}` }, c.kind === 'ending' ? coffinIcon() : c.value ? signed(c.value) : '!');
const tile = (m: MemberView) => [portrait(m.id, moodName(m.mood, m.gone)), h('span', {}, m.short, h('b', {}, signed(m.mood)))];

function heading(state: PhoneState, d: FuneralPhone) {
  if (d.phase === 'funeral') return 'A moment of silence. Look at the TV.';
  if (!d.turn) return 'It is over. Look at the TV.';
  if (d.queued) return 'Your card is next. Norbert is still reading.';
  if (d.turn !== state.me.id) return `${nameOf(state, d.turn)} is playing. Plan your turn.`;
  return d.left === PLAYS ? 'Your turn. Play a card.' : 'Play one more, or stop.';
}

function cards(state: PhoneState, d: FuneralPhone, plan: Plan, redraw: () => void, ctx: PhoneContext): Node[] {
  const mine = d.turn === state.me.id && !d.queued;
  const own = d.families.find((f) => f.owner === state.me.id)!;
  return [
    h('h2', {}, heading(state, d)),
    h('div.fun-own', {}, ...own.members.map((m) => h('div', {}, ...tile(m)))),
    h('div.fun-hand', {}, ...d.hand.map((c) => h('button.fun-row', { class: `fun-row ${mine && tooLate(c, d.left) ? 'late' : ''}`, onclick: () => {
      plan.card = c.id;
      plan.target = undefined;
      redraw();
    } }, badge(c), h('span', {}, c.title), eventArt(c.art)))),
    ...(mine && d.left < PLAYS ? [h('button.fun-stop', { onclick: () => ctx.act('stop') }, 'Stop here')] : []),
  ];
}

function hintFor(c: CardView, late: boolean, targets: string[]) {
  if (late) return 'Endings must be your first card.';
  if (c.kind === 'ending') return targets.length ? 'Who has suffered enough?' : `Nobody is at ${signed(READY)} or less yet.`;
  if (c.kind === 'sad') return 'Who in your family gets this?';
  if (c.kind === 'happy') return 'Whose misery do you ruin?';
  if (c.kind === 'will') return 'You get a new hand, and this does not count as a card.';
  return targets.length ? 'Who is it for?' : 'Nobody has any memories yet.';
}

function detail(state: PhoneState, d: FuneralPhone, c: CardView, plan: Plan, redraw: () => void, ctx: PhoneContext): Node[] {
  const mine = d.turn === state.me.id && !d.queued;
  const late = d.turn === state.me.id && tooLate(c, d.left);
  const targets = targetsOf(c, d.families, state.me.id);
  if (plan.target && !targets.includes(plan.target)) plan.target = undefined;
  const families = d.families.filter((f) => f.members.some((m) => targets.includes(m.id)));
  const chosen = families.flatMap((f) => f.members).find((m) => m.id === plan.target);
  const ready = mine && !late && (c.kind === 'will' || !!chosen);
  const label = !mine ? 'Not your turn' : late ? 'Too late' : c.kind === 'will' ? 'Play it' : chosen ? `Play on ${chosen.short}` : targets.length ? 'Choose who' : 'Not now';
  return [
    h('div.fun-detail', {}, badge(c), h('div', {}, h('b', {}, c.title), h('small', {}, c.text)), eventArt(c.art)),
    h('h2', {}, hintFor(c, late, targets)),
    h('div.fun-targets', { 'data-rows': families.length, 'data-members': d.families[0].members.length }, ...families.map((f) =>
      h('div.fun-group-row', { style: `background:${TONES[f.family][0]}` },
        h('div.fun-of', {}, avatar(state.players.find((p) => p.id === f.owner)!), h('small', {}, f.owner === state.me.id ? 'You' : nameOf(state, f.owner))),
        ...f.members.map((m) => h('button.fun-tile', { class: `fun-tile ${m.id === plan.target ? 'chosen' : ''}`, disabled: !targets.includes(m.id), onclick: () => {
          plan.target = m.id;
          redraw();
        } }, ...tile(m)))))),
    h('div.fun-buttons', {},
      h('button.fun-back', { onclick: () => { plan.card = undefined; redraw(); } }, 'Back'),
      mine && h('button.fun-back', { onclick: () => ctx.act('bin', c.id) }, 'Burn it'),
      h('button.fun-play', { disabled: !ready, onclick: () => ctx.act('play', { card: c.id, target: plan.target }) }, label)),
  ];
}

function meet(state: PhoneState, d: FuneralPhone): Node[] {
  const own = d.families.find((f) => f.owner === state.me.id)!;
  return [h('h2', {}, `Your family: the ${own.name}s`), h('div.fun-gallery', { 'data-count': own.members.length }, ...own.members.map((m) => h('div', {}, portrait(m.id, 'idle'), m.short))),
    h('p.fun-tip', {}, 'Make them miserable, and then bury them.')];
}

const house: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const box = h('div.fun-body');
  root.append(box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.fun-body, .fun-gallery, .fun-hand, .fun-row, .fun-detail, .fun-targets, .fun-tile, .fun-buttons, .fun-buttons button');
  const plan: Plan = {};
  let shown = '';
  return (state) => {
    const d = state.view.data as FuneralPhone;
    clock.set(state.view.timer);
    root.classList.toggle('fun-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    const draw = () => {
      const card = d.hand.find((c) => c.id === plan.card);
      if (!card) plan.card = plan.target = undefined;
      const planning = card && !d.queued;
      replace(box, ...(d.phase === 'meet' ? meet(state, d) : planning ? detail(state, d, card, plan, draw, ctx) : cards(state, d, plan, draw, ctx)));
      fit();
    };
    draw();
  };
};

export const funeralScreens: Record<string, Screen> = {
  'funeral:intro': introScreen,
  'funeral:house': house,
  'funeral:final': podiumScreen('Beautifully miserable'),
};
