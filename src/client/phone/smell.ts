import { HALF_SIZE, halfOf, huntOf, placeOf, trickOf, type HuntId, type PlaceId, type TrickId } from '../../games/smell/content.ts';
import { HEARTS, type SeatView, type SmellFinalPhone, type SmellPhone, type WhoPhone } from '../../games/smell/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { CREATURE, hearts, huntArt, placeArt, stink, trickArt } from '../lib/smell.ts';
import { introScreen, timeBar, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import '../lib/smell.css';
import './smell.css';

const button = (text: string, onclick: () => void, cls = '', disabled = false) => h('button', { class: `smell-button ${cls}`, onclick, disabled }, text);

const who: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const box = h('div.smell-who');
  root.append(box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.smell-who');
  let shown = '';
  return (state) => {
    clock.set(state.view.timer);
    const { yes } = state.view.data as WhoPhone;
    const key = String(yes);
    if (key === shown) return;
    shown = key;
    replace(box, h('div.smell-face', { html: CREATURE }),
      h('p.smell-head', {}, yes === undefined ? 'Do you want to be the creature?' : yes ? 'You are hungry. Let us see.' : 'You prefer to hide. Very wise.'),
      yes === undefined && h('div.smell-buttons', {}, button('No, thanks', () => ctx.act('volunteer', false), 'plain'), button('I am hungry', () => ctx.act('volunteer', true))));
    fit();
  };
};

type Choice = { place?: PlaceId; card?: string };

/** Passengers that could be there, after what the nose says. */
const couldBe = (d: SmellPhone, id: PlaceId) => d.seats.filter((s) => {
  if (d.phase === 'show') return s.at === id;
  const trail = d.trails.find((t) => t.who === s.id);
  return s.hand.includes(id) && (!trail || trail.half === halfOf(d.map, id));
}).length;

function heading(d: SmellPhone, me: SeatView | undefined): [string, string] {
  if (d.phase === 'creature') {
    return me ? [`You are a passenger. You smell of ${me.scent}.`, 'Tap a place or a card to see what it does.']
      : ['You are the creature!', 'Find the passengers. Tap a card to see what it does.'];
  }
  if (d.phase === 'choose') {
    if (!me) return d.pick ? [`You wait at ${placeOf(d.pick).name}`, 'You can still move after the sniff.'] : ['Where do you hunt?', 'The numbers say how many could be there.'];
    return d.done ? [`You go to ${placeOf(d.pick!).name}`, 'You can change it until everybody is ready.'] : ['Where do you hide?', me.strong ? 'You are strong: today a catch costs no hearts.' : 'Tap a place to see how it helps you.'];
  }
  if (d.phase === 'trail') {
    if (!me) return [d.title, d.done ? 'Off you go. Look at the TV.' : 'Choose where to pounce.'];
    if (d.trick === 'thoughts' && !d.detour) return ['Where do you run to?', 'Tap another place.'];
    return [d.title, d.detour ? `You secretly run to ${placeOf(d.detour).name}.` : d.done ? 'Hold your breath.' : 'You may play one trick card now.'];
  }
  return [d.title, d.mine ?? d.note];
}

function grid(d: SmellPhone, me: SeatView | undefined, chosen: Choice, choose: (c: Choice) => void) {
  const tile = (id: PlaceId) => {
    const state = !me || me.hand.includes(id) || (d.pick === id && d.phase !== 'show') ? 'open' : me.used.includes(id) ? 'used' : 'unknown';
    const mark = id === (d.detour ?? d.pick) ? 'target' : id === d.spill ? 'drool' : '';
    const count = !me && couldBe(d, id);
    return h('button', { class: `smell-tile ${state} ${mark} ${chosen.place === id ? 'chosen' : ''}`, onclick: () => choose({ place: id }), 'aria-label': placeOf(id).name },
      h('i', { html: placeArt(id) }), h('span', {}, placeOf(id).name.replace('The ', '')), !me && h('b', { class: count ? '' : 'smell-zero' }, String(count)));
  };
  const half = (name: 'north' | 'south') => h('div', { class: `smell-row ${d.phase === 'trail' && d.trails.some((t) => t.half === name) ? 'trailed' : ''}` }, h('small', {}, name),
    ...(name === 'north' ? d.map.slice(0, HALF_SIZE) : d.map.slice(HALF_SIZE)).map(tile));
  return h('div.smell-grid', {}, half('north'), half('south'));
}

/** Everybody's places: bright ones are still possible, dark ones are used. */
const table = (state: PhoneState, d: SmellPhone) => h('div.smell-grid.smell-table', { 'data-count': d.seats.length }, ...d.seats.map((s) => {
  const p = state.players.find((x) => x.id === s.id)!;
  return h('div.smell-line', {}, avatar(p), h('div.smell-of', {}, h('b', {}, p.name), h('span', {}, hearts(s.hearts, HEARTS), stink(s.smell))),
    h('div.smell-minis', {}, ...d.map.map((id) => h('i', { class: s.hand.includes(id) ? 'open' : s.used.includes(id) ? 'used' : 'unknown', html: placeArt(id) }))));
}));

function strip(d: SmellPhone, me: SeatView | undefined, chosen: Choice, choose: (c: Choice) => void) {
  const cards = me ? d.tricks.map((id) => ({ id: id as string, name: trickOf(id).name, art: trickArt(id), on: d.trick === id, off: !!d.usable.length && !d.usable.includes(id) }))
    : d.hunts.map((id) => ({ id: id as string, name: huntOf(id).name, art: huntArt(id), on: d.hunt === id, off: d.toothache }));
  if (!cards.length) return h('p.smell-none', {}, 'You have no trick cards.');
  return h('div.smell-strip', {}, ...cards.map((c) => h('button', { class: `smell-chip ${c.on ? 'played' : ''} ${c.off ? 'off' : ''} ${chosen.card === c.id ? 'chosen' : ''}`, onclick: () => choose({ card: c.id }) },
    h('i', { html: c.art }), h('span', {}, c.name))));
}

function detail(d: SmellPhone, me: SeatView | undefined, chosen: Choice): [string, string] {
  if (chosen.place) {
    const { name, does, smell } = placeOf(chosen.place);
    const state = me && !me.hand.includes(chosen.place) && d.pick !== chosen.place ? (me.used.includes(chosen.place) ? 'Used. ' : 'Not discovered yet. ') : '';
    return [name, `${state}${does}${smell ? ` Smell +${smell}.` : ''}`];
  }
  if (chosen.card) {
    const { name, does } = me ? trickOf(chosen.card as TrickId) : huntOf(chosen.card as HuntId);
    return [name, does];
  }
  if (!me) return [`Dinner: ${d.dinner} of ${d.goals.dinner}`, d.toothache ? 'You have a toothache, so you play no hunt card today.' : d.drools ? 'You hunt in one place, and drool in another. You may play one card a day.' : 'You hunt in one place, and may play one card a day.'];
  return [`Rescue: ${d.rescue} of ${d.goals.rescue}`, d.phase === 'choose' && !d.done ? 'The creature sees your used cards. The smelliest of you leaves a trail.' : 'Stay calm. It smells fear, and everything else.'];
}

function buttons(d: SmellPhone, me: SeatView | undefined, chosen: Choice, ctx: PhoneContext): (Node | false | undefined)[] {
  const { place, card } = chosen;
  const before = d.phase === 'choose';
  if (!before && d.phase !== 'trail') return [];
  if (!me) {
    if (d.done && !before) return [];
    const nose = card === 'nose';
    return [
      !!card && !d.played && (d.hunt === card ? button('Take it back', () => ctx.act('card', null), 'plain')
        : button(d.toothache ? 'Toothache' : nose ? (before ? 'Only after the sniff' : 'Sniff again now') : 'Play it today', () => ctx.act('card', card), 'plain', d.toothache || (nose && (before || d.calm)))),
      !!place && d.drools && place !== d.pick && button(place === d.spill ? 'No drool' : 'Drool here', () => ctx.act('drool', place === d.spill ? null : place), 'slime'),
      !!place && place !== d.pick && button('Hunt here', () => ctx.act('hunt', place)),
      !before && (!place || place === d.pick) && button(d.pick ? `Pounce: ${placeOf(d.pick).name}` : 'Choose a place', () => ctx.act('ready'), 'red', !d.pick),
    ];
  }
  const trick = card as TrickId | undefined;
  const play = trick && (d.trick === trick ? button('Take it back', () => ctx.act('trick', null), 'plain')
    : button(d.spent ? 'One trick a day' : !d.usable.includes(trick) ? 'Not now' : trickOf(trick).now ? 'Use it now' : 'Play it in secret', () => ctx.act('trick', trick), 'plain', !d.usable.includes(trick)));
  if (before) {
    const open = place && me.hand.includes(place);
    return [
      play,
      !d.done && !place && !card && me.used.length > 0 && button('All cards back: 1 heart', () => ctx.act('rest'), 'plain', me.hearts < 2),
      (!card || !d.done) && button(!place ? 'Choose a place' : d.pick === place ? 'You go here' : 'Go there', () => ctx.act('go', place), '', !open || d.pick === place),
    ];
  }
  if (d.trick === 'thoughts' && !d.detour) {
    return [button('Stay', () => ctx.act('trick', null), 'plain'), button(place ? 'Run there' : 'Choose a place', () => ctx.act('detour', place), '', !place || place === d.pick || !me.hand.includes(place))];
  }
  return d.done ? [d.trick && play] : [play, button('No trick today', () => ctx.act('ready'))];
}

const planet: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const box = h('div.smell-body');
  root.append(box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.smell-body, .smell-side, .smell-grid, .smell-row, .smell-line, .smell-strip, .smell-chip, .smell-detail, .smell-buttons, .smell-button');
  let chosen: Choice = {};
  let everybody = false;
  let step = '';
  let shown = '';
  return (state) => {
    const d = state.view.data as SmellPhone;
    clock.set(state.view.timer);
    root.classList.toggle('smell-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    const me = d.seats.find((s) => s.id === state.me.id);
    const now = `${d.day} ${d.phase} ${d.trick === 'thoughts'}`;
    if (now !== step) chosen = {};
    step = now;
    if (chosen.card && ![...d.tricks, ...d.hunts].some((id) => id === chosen.card)) chosen = {};
    const draw = () => {
      const choose = (c: Choice) => {
        chosen = c.place ? (chosen.place === c.place ? {} : c) : chosen.card === c.card ? {} : c;
        draw();
      };
      const [big, small] = heading(d, me);
      const [name, text] = detail(d, me, chosen);
      replace(box,
        h('div.smell-top', {}, h('p.smell-head', {}, big), h('p.smell-small', {}, small)),
        h('div.smell-main', {},
          h('div.smell-status', {}, me ? h('span', {}, hearts(me.hearts, HEARTS), stink(me.smell)) : h('span', {}, `Day ${Math.max(1, d.day)}`),
            h('button.smell-switch', { onclick: () => { everybody = !everybody; draw(); } }, everybody ? 'Back to my map' : 'Everybody\'s cards')),
          everybody ? table(state, d) : grid(d, me, chosen, choose)),
        h('div.smell-side', {}, strip(d, me, chosen, choose), h('div', { class: `smell-detail ${chosen.place || chosen.card ? '' : 'smell-filler'}` }, h('b', {}, name), h('span', {}, text)),
          h('div.smell-buttons', {}, ...buttons(d, me, chosen, ctx).filter((b): b is Node => !!b))));
      fit();
    };
    draw();
  };
};

const final: Screen = (root, first, ctx) => {
  const { won, side, creature, award } = first.view.data as SmellFinalPhone;
  const text = won ? (creature ? 'You ate everybody. Lie down for a while.' : 'You are rescued. Now please take a shower.')
    : creature ? 'They got away. There is still some grass.' : 'You are dinner. At least it is warm in here.';
  root.append(h('div.score', {}, h('p', {}, side === 'creature' ? 'The creature wins' : 'The passengers win'), h('div.display', {}, won ? 'You win!' : 'You lose'), h('p', {}, text), award && h('p.smell-prize', {}, `Your award: ${award}`)));
  if (first.me.vip) root.append(toLobby(ctx));
};

export const smellScreens: Record<string, Screen> = {
  'smell:intro': introScreen,
  'smell:who': who,
  'smell:planet': planet,
  'smell:final': final,
};
