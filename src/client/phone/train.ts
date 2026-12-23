import { dollars, EVENTS, needsWay, placeName, SLOTS, type HandCard, type Planned, type TrainPhone, type Way } from '../../games/train/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { arrowArt, cardArt, cardLabel, COLORS, tell } from '../lib/train.ts';
import { finalScreen, introScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { planner } from './plan.ts';
import './train.css';

const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'last'];

function whereAmI(d: TrainPhone, count: number) {
  const sheriff = d.sheriff === d.car && d.roof ? 'The sheriff is right below you.' : `The sheriff is in ${placeName(d.sheriff, d.cars)}.`;
  return h('p.rob-where', {}, h('b', {}, `You are ${d.roof ? 'on the roof of' : 'in'} ${placeName(d.car, d.cars)}.`), ` ${sheriff} You go ${d.turn === count ? 'last' : ORDINALS[d.turn]}.`);
}

/** Asks for the direction of a card, on top of everything else. */
function askWay(root: HTMLElement, card: HandCard, chosen: (way: Way) => void) {
  const pick = (way: Way) => () => {
    box.remove();
    chosen(way);
  };
  const button = (way: Way, text: string) => h('button', { onclick: pick(way) }, h('i', { html: arrowArt(way) }), text);
  const box = h('div.rob-way', {}, h('p', {}, card.card === 'walk' ? 'Which way do you walk?' : 'Which way does the sheriff walk?'),
    h('div', {}, button(-1, 'To carriage 1'), button(1, 'To the locomotive')));
  root.append(box);
}

const small = (c: Planned) => [h('i', { html: cardArt(c) }), h('span', {}, cardLabel(c))];

const plan: Screen = (root, first, ctx) => {
  const start = first.view.data as TrainPhone;
  const clock = timeBar(root);
  const ways = new Map<string, Way>();
  const planned = (ids: string[]) => ids.map((id): Planned => ({ ...start.hand.find((c) => c.id === id)!, way: ways.get(id) }));
  const cards = () => start.hand.map((c) => ({ id: c.id, label: cardLabel(c), art: cardArt({ ...c, way: ways.get(c.id) }), color: COLORS[c.card] }));
  const board = planner({
    slots: SLOTS,
    send: 'This is my plan',
    slot: (i) => (start.slots[i] === 'tunnel' ? 'tunnel' : String(i + 1)),
    submit: (ids) => ctx.act('plan', planned(ids)),
    onChange(ids) {
      for (const id of ways.keys()) if (!ids.includes(id)) ways.delete(id);
      const open = start.hand.find((c) => needsWay(c.card) && ids.includes(c.id) && !ways.has(c.id));
      board.set(cards());
      if (open) askWay(root, open, (way) => {
        ways.set(open.id, way);
        board.set(cards());
        ctx.act('draft', planned(ids));
      });
      else ctx.act('draft', planned(ids));
    },
  });
  const lead = h('p.lead.rob-sent', { hidden: true }, 'Your plan is ready. The others are still thinking.');
  root.append(whereAmI(start, first.players.length), board.el, lead);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.plan, .plan-hand, .plan-card, .plan-slot');
  let shown = '';
  return (state) => {
    const d = state.view.data as TrainPhone;
    clock.set(state.view.timer);
    const key = JSON.stringify(d.plan ?? '');
    if (key === shown) return;
    shown = key;
    for (const c of d.plan ?? []) if (c.way) ways.set(c.id, c.way);
    root.querySelector('.rob-way')?.remove();
    board.set(cards(), d.plan?.map((c) => c.id));
    root.classList.toggle('rob-done', !!d.plan);
    lead.hidden = !d.plan;
    fit();
  };
};

const swap: Screen = (root, first, ctx) => {
  const start = first.view.data as TrainPhone;
  const clock = timeBar(root);
  const text = h('p.rob-where');
  const row = h('div.plan-slots', { style: `--slots:${SLOTS}` });
  const spares = h('div.rob-spares');
  const keep = h('button.rob-keep', { onclick: () => ctx.act('keep') }, 'Keep my plan');
  const send = h('button.rob-send', { onclick: () => slot !== undefined && spare && ctx.act('swap', { slot, card: spare }) }, 'Swap') as HTMLButtonElement;
  const buttons = h('div.rob-buttons', {}, keep, send);
  root.append(text, h('div.rob-swap', {}, row, spares), buttons);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.rob-swap, .rob-spares, .plan-slot, .plan-card');
  let slot: number | undefined;
  let spare: Planned | undefined;

  function draw(d: TrainPhone) {
    const mine = d.plan!;
    const left = d.hand.filter((c) => !mine.some((p) => p.id === c.id));
    replace(text, h('b', {}, d.late ? 'You were too slow, so Norbert finished your plan. ' : ''),
      !d.maySwap ? 'Done. Look at the TV.' : spare ? 'Now tap the tunnel where it goes.' : 'Look at the TV. You may swap one card in a tunnel for one of these:');
    replace(row, ...mine.map((c, i) => {
      const tunnel = d.slots[i] === 'tunnel';
      return h('button.plan-slot.full-slot', {
        class: `plan-slot full-slot ${tunnel ? 'rob-hidden' : 'rob-open'} ${slot === i ? 'rob-chosen' : ''}`, disabled: !tunnel || !d.maySwap, style: `--card:${COLORS[c.card]}`,
        onclick: () => {
          slot = slot === i ? undefined : i;
          draw(d);
        },
      }, ...small(c), h('small', {}, tunnel ? 'tunnel' : 'open'));
    }));
    replace(spares, ...(d.maySwap ? left : []).map((c) => h('button.plan-card', {
      class: `plan-card ${spare?.id === c.id ? 'rob-chosen' : ''}`, style: `--card:${COLORS[c.card]}`,
      onclick: () => {
        const choose = (way?: Way) => {
          spare = { ...c, way };
          draw(d);
        };
        if (needsWay(c.card)) askWay(root, c, choose);
        else choose();
      },
    }, ...small(spare?.id === c.id ? spare : c))));
    buttons.hidden = !d.maySwap;
    send.disabled = slot === undefined || !spare;
    fit();
  }
  draw(start);
  let shown = JSON.stringify(start);
  return (state) => {
    clock.set(state.view.timer);
    const key = JSON.stringify(state.view.data);
    if (key === shown) return;
    shown = key;
    root.querySelector('.rob-way')?.remove();
    slot = undefined;
    spare = undefined;
    draw(state.view.data as TrainPhone);
  };
};

function news(state: PhoneState, d: TrainPhone): [string, string] {
  const s = d.step!;
  if (d.phase === 'play' && s.kind !== 'ready' && s.kind !== 'slot' && s.id !== state.me.id && !s.ids?.includes(state.me.id)) {
    return ['Look at the TV', `You are ${d.roof ? 'on the roof of' : 'in'} ${placeName(d.car, d.cars)}.`];
  }
  return tell(s, d.cars, (id) => (id === state.me.id ? state.me.name : state.players.find((p) => p.id === id)!.name));
}

const watch: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const money = h('div.rob-mine');
  const row = h('div.plan-slots', { style: `--slots:${SLOTS}` });
  const box = h('div.rob-news');
  root.append(money, row, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.rob-news, .rob-reach, .plan-slot');
  let shown = '';
  return (state) => {
    const d = state.view.data as TrainPhone;
    clock.set(state.view.timer);
    root.classList.toggle('rob-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    replace(money, `You have ${dollars(d.score)}`, d.mess > 0 && h('span', {}, `${d.mess} messy`));
    row.hidden = d.phase !== 'play';
    replace(row, ...(d.plan ?? []).map((c, i) => h('div.plan-slot.full-slot', {
      class: `plan-slot full-slot ${i === d.slot ? 'rob-chosen' : d.slot !== undefined && i < d.slot ? 'rob-past' : ''} ${d.slots[i] === 'tunnel' ? 'rob-hidden' : ''}`, style: `--card:${COLORS[c.card]}`,
    }, ...small(c))));
    const hit = !!d.step?.ids?.includes(state.me.id) && /^(punch|pie|caught)$/.test(d.step.kind);
    box.className = `rob-news ${hit ? 'ouch' : ''}`;
    if (d.reach) {
      const { most, way } = d.reach;
      replace(box, h('h2', {}, `You run towards ${way > 0 ? 'the locomotive' : 'carriage 1'}. How far?`), h('div.rob-reach', {},
        ...Array.from({ length: most }, (_, i) => h('button', { onclick: () => ctx.act('run', i + 1) }, h('b', {}, String(i + 1)), h('span', {}, `to ${placeName(d.car + way * (i + 1), d.cars)}`)))));
    } else if (d.step) {
      const [title, note] = news(state, d);
      replace(box, h('b', {}, title), h('p', {}, note), d.phase === 'play' && h('p.rob-next', {}, `Later: ${EVENTS[d.event].name}`));
    }
    fit();
  };
};

export const trainScreens: Record<string, Screen> = {
  'train:intro': introScreen,
  'train:plan': plan,
  'train:swap': swap,
  'train:watch': watch,
  'train:final': finalScreen('No more robberies for today'),
};
