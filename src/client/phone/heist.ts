import { LOOT_NAMES, money, WOUNDS, type HeistPhone } from '../../games/heist/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { CLICK_FLAG, CRATE, FEATHER, FRAME, GEM, GLOVE, GUNS, lootArt, PLASTER, SHEET } from '../lib/heist.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './accuse.css';
import './heist.css';

type Parts = (HTMLElement | false | undefined)[];

const icon = (art: string, off = false) => h('i', { html: art, class: off ? 'off' : undefined });
const nameIn = (state: PhoneState, id?: string) => state.players.find((p) => p.id === id)?.name ?? '';

const people = (state: PhoneState, ids: string[], onPick: (id: string) => void) =>
  h('div.accuse-all', { 'data-many': ids.length > 6, 'data-few': ids.length < 5 }, ...ids.map((id) => {
    const p = state.players.find((o) => o.id === id)!;
    return h('button.accuse-one', { onclick: () => onPick(id) }, avatar(p), h('span', {}, h('b', { 'data-long': p.name.length > 9 }, p.name)));
  }));

/** Nobody on the sofa should see it by accident, so it only shows while a finger is on it. */
function peek(d: HeistPhone) {
  const label = 'Hold to see your shots';
  const loaded = d.loaded && /^(plan|count|order|nerve)$/.test(d.phase) ? `Loaded: ${d.loaded}. ` : '';
  const button = h('button.heist-peek', {}, label);
  const look = (e: Event) => {
    e.preventDefault();
    button.textContent = `${loaded}In your pocket: ${d.shots.real} real, ${d.shots.empty} empty.`;
  };
  const hide = () => (button.textContent = label);
  button.addEventListener('pointerdown', look);
  for (const end of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(end, hide);
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  return button;
}

const status = (d: HeistPhone) => h('div.heist-status', {},
  h('div.heist-total', {}, h('small', {}, 'You have'), h('b.display', {}, money(d.total))),
  h('div.heist-have', {}, h('span', {}, money(d.pile.cash)), h('span', {}, icon(GEM), String(d.pile.diamonds)), h('span', {}, icon(FRAME), String(d.pile.paintings)),
    !!d.ducks && h('span', {}, icon(FEATHER), String(d.ducks))),
  d.out ? h('div.heist-have', {}, icon(SHEET), 'You are a ghost') : h('div.heist-have', {}, 'Wounds', ...Array.from({ length: WOUNDS }, (_, i) => icon(PLASTER, i >= d.wounds))));

const lead = (text: string) => h('p.lead.heist-lead', {}, text);

function plan(d: HeistPhone, state: PhoneState, ctx: PhoneContext): Parts {
  if (d.out) {
    return d.chosen ? [lead(`Your guess is ${nameIn(state, d.chosen)}.`), status(d)]
      : [h('h2', {}, 'Ghost, who gets the most guns? A right guess pays $5k.'), people(state, d.people!, (id) => ctx.act('bet', id))];
  }
  if (d.target) return [lead('You are ready. Look innocent, or dangerous.'), status(d), peek(d)];
  if (d.loaded) {
    return [h('h2', {}, 'Who do you aim at?'), people(state, d.people!, (id) => ctx.act('aim', id)),
      h('button.accuse-none', { onclick: () => ctx.act('unload') }, 'Load another shot')];
  }
  const shot = (load: 'real' | 'empty', title: string, art: string) =>
    h('button.heist-shot', { disabled: !d.shots[load], onclick: () => ctx.act('load', load) }, h('i', { html: art }), h('span', {}, h('b', {}, title), h('small', {}, `${d.shots[load]} left`)));
  return [h('h2', {}, 'What do you load?'), h('div.heist-two', {}, shot('real', 'Real', GLOVE), shot('empty', 'Empty', CLICK_FLAG)),
    h('p.heist-hint', {}, 'A real hit is a wound, and takes $20k of cash.')];
}

function nerve(d: HeistPhone, state: PhoneState, ctx: PhoneContext): Parts {
  if (d.out) {
    return d.chosen ? [lead(`You sit in the gun of ${nameIn(state, d.chosen)}. Boo.`), status(d)]
      : [h('h2', {}, 'Haunt a gun. If it is real, it fails, and you get $10k.'), people(state, d.people!, (id) => ctx.act('haunt', id))];
  }
  if (d.nerve === 'duck') return [h('div.heist-big', { html: CRATE }), lead('You are safe behind a crate, and your shot is back in your pocket.')];
  if (d.nerve === 'stay') {
    return [lead(d.threats!.length ? 'You stay. Now scare the others.' : 'Nobody aims at you. Stay, and look dangerous.'), status(d), peek(d)];
  }
  const names = d.threats!.map((id) => nameIn(state, id));
  return [
    h('div.heist-threat', {}, h('b', {}, names.length > 1 ? `${names.length} guns on you` : 'One gun on you'), h('span', {}, names.join(', '))),
    h('div.heist-two', {},
      h('button.heist-choice.stay', { onclick: () => ctx.act('stay') }, h('b', {}, 'Stay'), h('small', {}, 'Loot, if nobody hits you')),
      h('button.heist-choice', { onclick: () => ctx.act('duck') }, h('b', {}, 'Duck'), h('small', {}, 'Safe. No loot, and -$5k'))),
    peek(d),
  ];
}

const loot = (d: HeistPhone, ctx: PhoneContext): Parts => [
  h('h2', {}, 'Your turn. What do you take?'),
  h('div.heist-offers', {}, ...d.offer!.map((o) => h('button.heist-offer', { onclick: () => ctx.act('take', o.kind) },
    h('i', { html: lootArt[o.kind] }), h('span', {}, h('b', {}, LOOT_NAMES[o.kind], o.count > 1 && h('em', {}, ` ${o.count}x`)), h('small', {}, o.note))))),
];

function news(d: HeistPhone, state: PhoneState): Parts {
  const s = d.step;
  const me = state.me.id;
  const other = nameIn(state, s?.id);
  if (d.phase === 'audit') return [lead('Norbert is counting. Look at the TV.'), status(d)];
  if (d.phase === 'count' || d.kind === 'aimed') {
    if (d.out) return [lead('Look who aims at whom.'), status(d)];
    const gun = h('div.heist-big.heist-toy', { html: GUNS[state.players.findIndex((p) => p.id === me) % GUNS.length] });
    return [gun, h('p.heist-shout.display', {}, d.phase === 'count' ? 'Get ready' : `Point at ${nameIn(state, d.target)}!`)];
  }
  const mine = s?.id === me;
  const aimed = s?.to === me;
  const text = d.kind === 'obey' ? (mine ? `Orders from the boss. You aim at ${nameIn(state, s!.to)} now.` : aimed ? `${other} aims at you now.` : 'The boss has given an order.')
    : d.kind === 'ask' ? 'The boss is thinking. That can take a while.'
      : d.kind === 'draw' ? (mine ? 'It is your shot.' : aimed ? `${other} shoots at you.` : 'Look at the TV.')
        : d.kind === 'bang' && aimed ? (s!.out ? 'That was your third wound. You are a ghost, and you can haunt the others.' : 'That one was real. No loot for you this round.')
          : d.kind === 'jam' && s!.ids!.includes(me) ? 'You stopped a real shot. $10k for you.'
            : d.kind === 'bets' && s!.ids!.includes(me) ? 'You guessed right. $5k for you.'
              : d.kind === 'take' && mine ? `You took it. ${s!.note}.` : d.kind === 'all' && mine ? 'Everything is yours!'
                : d.phase === 'loot' && d.kind !== 'nobody' && !d.out ? (d.hit ? 'You are hit, so no loot this round.' : d.nerve === 'duck' ? 'You ducked, so no loot this round.' : 'You are standing. Wait for your turn.')
                  : 'Look at the TV.';
  return [lead(text), status(d), !d.out && peek(d)];
}

/** Redraws everything whenever something changes, and makes it fit. */
const screen = (parts: (d: HeistPhone, state: PhoneState, ctx: PhoneContext) => Parts): Screen => (root, _first, ctx) => {
  const clock = timeBar(root);
  const box = h('div.heist-box');
  root.append(box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.heist-box, .accuse-all, .accuse-one, .heist-two, .heist-shot, .heist-choice, .heist-offers, .heist-offer');
  let shown = '';
  return (state) => {
    const d = state.view.data as HeistPhone;
    clock.set(state.view.timer);
    root.classList.toggle('heist-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    replace(box, ...parts(d, state, ctx).filter((el): el is HTMLElement => !!el));
    fit();
  };
};

/** First which gun, and then where it should point. */
const order: Screen = (root, first, ctx) => {
  const { order: options } = first.view.data as HeistPhone;
  let who = options!.length === 1 ? options![0].who : undefined;
  let redraw = () => {};
  const update = screen((_d, state) => [
    h('div.heist-boss', {}, h('i', { html: lootArt.hat }), h('h2', {}, who ? `${nameIn(state, who)} aims at you. Who is the new target?` : 'You are the boss. Who gets an order?')),
    who ? people(state, options!.find((o) => o.who === who)!.to, (to) => ctx.act('order', { who, to }))
      : people(state, options!.map((o) => o.who), (id) => { who = id; redraw(); }),
    h('button.accuse-none', { onclick: () => ctx.act('pass') }, 'No order'),
  ])(root, first, ctx)!;
  let turn = 0;
  return (state) => {
    const draw = () => update({ ...state, view: { ...state.view, data: { ...state.view.data, turn } } });
    redraw = () => { turn++; draw(); };
    draw();
  };
};

const act: Screen = (root, first, ctx) => {
  const d = first.view.data as HeistPhone;
  if (d.order) return order(root, first, ctx);
  return screen(d.offer ? (data, _state, c) => (data.offer ? loot(data, c) : []) : d.phase === 'plan' ? plan : nerve)(root, first, ctx);
};

export const heistScreens: Record<string, Screen> = {
  'heist:intro': introScreen,
  'heist:act': act,
  'heist:watch': screen(news),
  'heist:final': podiumScreen('Rich, and still in one piece'),
};
