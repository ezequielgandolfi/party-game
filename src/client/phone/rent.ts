import { MONSTERS, cardOf, monsterOf } from '../../games/rent/content.ts';
import { FACES, PLACES, RENT, SWEEP, type PickPhone, type RentPhone, type TenantView } from '../../games/rent/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { CARD_ART, COIN_ICON, DIE_FACES, FLOWER, HEART_ICON, POINT, TOMATO, icon, monster, setFeel } from '../lib/rent.ts';
import { points, story } from '../lib/rent-story.ts';
import { tumblingDie } from '../lib/tumble.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './rent.css';

const TUMBLE_MS = 900;
const nameOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!.name;
const say = (text: string, small?: string) => h('div.rt-say', {}, h('b', {}, text), small && h('span', {}, small));
const button = (cls: string, text: string, onclick: () => void, small?: string) =>
  h('button', { class: `rt-button ${cls}`, onclick }, text, small && h('small', {}, small)) as HTMLButtonElement;
const art = (id: string) => h('div.rm-card-art', { html: CARD_ART[id] });
const meIn = (s: PhoneState) => (s.view.data as RentPhone).tenants.find((t) => t.id === s.me.id)!;

function purse(d: RentPhone, me: TenantView, openCards: () => void) {
  const stat = (html: string, text: string, label: string) => h('span', { 'aria-label': label }, icon(html), h('b', {}, text));
  return [
    stat(POINT, `${me.points}/${d.goal}`, `${me.points} of ${d.goal} points`), stat(HEART_ICON, String(me.health), `${me.health} health`),
    stat(COIN_ICON, String(me.coins), `${me.coins} coins`),
    h('button.rt-cards-key', { onclick: openCards }, `Cards: ${me.cards.length}`),
  ];
}

/** What the dice mean for this player, in one sentence. */
function meaning(state: PhoneState, d: RentPhone) {
  const t = d.tally;
  if (!t) return '';
  const mine = d.turn === state.me.id;
  const hit = t.hits.find((x) => x.id === state.me.id);
  if (!mine && hit) return hit.damage ? `You would lose ${hit.damage} health` : 'Your armour would stop it';
  const good = [t.points && points(t.points), t.heal && `${t.heal} health`, t.coins && `${t.coins} coin${t.coins > 1 ? 's' : ''}`,
    t.damage && t.hits.length && `${t.damage} damage`, t.enters && 'you move in'].filter(Boolean) as string[];
  if (mine) return good.length ? `Now: ${good.join(', ')}` : 'Nothing yet';
  if (t.damage && t.hits.length) return 'Somebody gets hit, but not you';
  return t.points ? `${points(t.points)} for ${nameOf(state, d.turn)}` : 'Nothing to fear, for now';
}

function crowd(state: PhoneState, ctx: PhoneContext) {
  const throws = (kind: 'tomato' | 'flower', html: string, text: string) => {
    const el = h('button', { class: `rt-throw ${kind}`, onclick: () => {
      replay(el, 'thrown');
      ctx.act('fling', kind);
    } }, icon(html), text);
    return el;
  };
  return (state.view.data as RentPhone).turn === state.me.id ? undefined : h('div.rt-crowd', {}, throws('tomato', TOMATO, 'Boo!'), throws('flower', FLOWER, 'Bravo!'));
}

interface Part { el: HTMLElement; update?(state: PhoneState): void }

/** The dice: buttons for whoever rolls, and only a picture for the others. */
function diceTable(first: PhoneState, ctx: PhoneContext, refit: () => void): Part {
  const start = first.view.data as RentPhone;
  const mine = start.turn === first.me.id;
  const label = mine ? undefined : h('div');
  const dice = start.dice.map(() => tumblingDie(DIE_FACES));
  const spots = dice.map((die, i) => h(mine ? 'button' : 'div', { class: 'rt-die', onclick: mine ? () => keep(i) : undefined }, die.el, h('small', {}, 'kept')));
  const note = h('div.rt-meaning');
  const roll = button('go', 'Roll the dice', () => ctx.act('roll'));
  const done = button('plain', 'Done', () => ctx.act('done'));
  const tray = h('div', { class: 'rt-dice', 'data-count': dice.length > 6 ? 'many' : 'few' }, ...spots);
  const controls = h('div.rt-controls', {}, h('div.rt-buttons', {}, done, roll), h('p.rt-tip', {}, 'Tap the dice to keep them'));
  const kept = start.dice.map((die) => die.kept);
  let latest = first;
  let throws = start.rolled ? start.throws : -1;
  let landsAt = 0;
  dice.forEach((die, i) => die.set(start.dice[i].face));

  function keep(i: number) {
    if (Date.now() < landsAt || !(latest.view.data as RentPhone).rolled || roll.disabled) return;
    kept[i] = !kept[i];
    ctx.act('keep', [i, kept[i]]);
    draw();
  }

  function draw() {
    const d = latest.view.data as RentPhone;
    const rolling = Date.now() < landsAt;
    const left = d.rolls - d.rolled;
    tray.classList.toggle('blank-dice', !d.rolled);
    spots.forEach((el, i) => {
      el.classList.toggle('kept', kept[i] && d.phase === 'roll');
      if (mine) el.setAttribute('aria-label', `${FACES[d.dice[i].face]}${kept[i] ? ', kept' : ''}`);
    });
    note.textContent = rolling ? '...' : !d.rolled ? (mine ? 'Your turn!' : 'Anything can happen') : meaning(latest, d);
    note.classList.toggle('danger', !mine && !rolling && !!d.tally?.hits.some((x) => x.id === latest.me.id && x.damage));
    if (label) replace(label, say(...story(d, (id) => nameOf(latest, id))));
    const all = kept.every((k) => k);
    roll.disabled = rolling || d.phase !== 'roll' || all;
    replace(roll, !d.rolled ? 'Roll the dice' : 'Roll again', d.rolled > 0 && h('small', {}, all ? 'You keep them all' : `${left} left`));
    done.disabled = rolling || d.phase !== 'roll';
    done.hidden = !d.rolled;
    controls.classList.toggle('over', d.phase !== 'roll');
    refit();
  }

  const el = h('div', { class: `rt-roll ${mine ? 'mine' : ''}` }, label, h('div.rt-table', {}, tray, note),
    mine ? controls : undefined, crowd(first, ctx));
  return {
    el,
    update(state) {
      latest = state;
      const d = state.view.data as RentPhone;
      d.dice.forEach((die, i) => (kept[i] = die.kept));
      if (d.rolled && d.throws !== throws) {
        throws = d.throws;
        landsAt = Date.now() + TUMBLE_MS;
        for (const i of d.moved) void dice[i].roll(d.dice[i].face, TUMBLE_MS - 150);
        setTimeout(() => el.isConnected && draw(), TUMBLE_MS + 20);
      }
      draw();
    },
  };
}

function leaving(state: PhoneState, ctx: PhoneContext): Part {
  const d = state.view.data as RentPhone;
  const me = meIn(state);
  return { el: h('div.rt-leave', {}, say('Stay or leave?', `${me.health} health left`),
    button('go', `Leave ${PLACES[me.place ?? 0]}`, () => ctx.act('leave'), `${nameOf(state, d.turn)} moves in, and you can heal`),
    button('plain', `Stay in ${PLACES[me.place ?? 0]}`, () => ctx.act('stay'), `${points(RENT[me.place ?? 0])} when your turn starts`)) };
}

function shopping(state: PhoneState, ctx: PhoneContext): Part {
  const d = state.view.data as RentPhone;
  const me = meIn(state);
  return { el: h('div.rt-shop', {}, say(`${me.coins} coin${me.coins === 1 ? '' : 's'} to spend`),
    h('div.rt-offers', {}, ...d.shop.map((id, i) => {
      const card = cardOf(id);
      return h('button.rt-offer', { disabled: d.prices[i] > me.coins, onclick: () => ctx.act('buy', id) }, art(id),
        h('div', {}, h('b', {}, card.name), h('span', {}, card.does)), h('div.rt-price', {}, icon(COIN_ICON), String(d.prices[i])));
    })),
    h('div.rt-buttons', {}, h('button.rt-button.plain', { disabled: me.coins < SWEEP, onclick: () => ctx.act('sweep') }, `New cards: ${SWEEP} coins`), button('go', 'Done', () => ctx.act('done')))) };
}

function watching(state: PhoneState, ctx: PhoneContext): Part {
  const d = state.view.data as RentPhone;
  const me = meIn(state);
  const change = d.event?.changes[me.id];
  const parts = ([['points', POINT], ['health', HEART_ICON], ['coins', COIN_ICON]] as const).filter(([key]) => change?.[key])
    .map(([key, html]) => h('div', { class: change![key]! < 0 ? 'bad' : '' }, `${change![key]! > 0 ? '+' : ''}${change![key]}`, icon(html)));
  const lost = (change?.health ?? 0) < 0 || (change?.points ?? 0) < 0;
  const glad = parts.length > 0 || (d.phase === 'won' && me.points >= d.goal);
  const fights = d.turn === me.id && (d.event?.kind === 'roar' || d.event?.kind === 'hit');
  const body = monster(me.monster, me.out ? 'out' : lost ? 'hurt' : fights ? 'attack' : glad ? 'happy' : 'idle');
  const waits = d.chose ? say(d.chose === 'leave' ? 'You leave' : 'You stay', 'Waiting for the others') : say(...story(d, (id) => nameOf(state, id)));
  return { el: h('div.rt-watch', {}, waits, h('div.rt-self', {}, body, parts.length > 0 && h('div.rt-gains', {}, ...parts)),
    me.out && h('p.rt-tip', {}, 'You wake up at your next turn, and you can play it'), crowd(state, ctx)) };
}

/** The cards of this player and the ones for sale, on top of everything. */
function cardSheet(state: PhoneState, close: () => void) {
  const d = state.view.data as RentPhone;
  const me = meIn(state);
  const row = (id: string, price?: number) => h('div.rt-offer', {}, art(id), h('div', {}, h('b', {}, cardOf(id).name), h('span', {}, cardOf(id).does)),
    price !== undefined && h('div.rt-price', {}, icon(COIN_ICON), String(price)));
  return h('div.rt-sheet', {}, h('div.rt-list', {}, h('h3', {}, 'Your cards'), ...(me.cards.length ? me.cards.map((id) => row(id)) : [h('p', {}, 'None yet. Coins buy them after your roll.')]),
    h('h3', {}, 'For sale'), ...d.shop.map((id, i) => row(id, d.prices[i]))), button('go', 'Close', close));
}

const play: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const strip = h('div.rt-purse');
  const box = h('div.rt-body');
  root.append(strip, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.rt-purse, .rt-body, .rt-body > div, .rt-table, .rt-offers, .rt-offer, .rt-dice, .rt-self');
  let part: Part | undefined;
  let mode = '';
  let shown = '';
  let latest: PhoneState;
  let sheet: HTMLElement | undefined;
  const close = () => {
    sheet?.remove();
    sheet = undefined;
  };
  const open = () => {
    close();
    root.append((sheet = cardSheet(latest, close)));
  };
  return (state) => {
    latest = state;
    const d = state.view.data as RentPhone;
    clock.set(state.view.timer);
    root.classList.toggle('rt-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    const me = meIn(state);
    const asked = d.asked.includes(me.id) && !d.chose;
    if (asked || (d.turn === me.id && (d.phase === 'roll' || d.phase === 'shop') && !mode.startsWith(d.phase))) close();
    replace(strip, ...purse(d, me, open));
    const dicing = d.phase === 'roll' || d.phase === 'landed';
    const next = dicing ? `roll ${d.turn} ${d.dice.length} ${d.rolled ? '' : d.throws}` : asked ? 'leave' : d.phase === 'shop' && d.turn === me.id ? `shop ${d.shop.join()} ${me.coins}` : key;
    // The first roll keeps the same dice, so they can tumble.
    const same = dicing && mode.startsWith(`roll ${d.turn} ${d.dice.length} `) && d.rolled > 0;
    if (!same && next !== mode) {
      part = dicing ? diceTable(state, ctx, fit) : asked ? leaving(state, ctx) : d.phase === 'shop' && d.turn === me.id ? shopping(state, ctx) : watching(state, ctx);
      replace(box, part.el);
    }
    mode = next;
    part?.update?.(state);
    fit();
  };
};

const choose: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const head = h('div');
  const cells = MONSTERS.map((m) => {
    const body = monster(m.id);
    const el = h('button.rt-option', { onclick: () => ctx.act('monster', m.id) }, body, h('b', {}, m.name)) as HTMLButtonElement;
    return { id: m.id, body, el };
  });
  root.append(head, h('div.rt-options', {}, ...cells.map((c) => c.el)));
  document.body.classList.add('full');
  const fit = fitScreen(root, '.rt-options, .rt-option');
  return (state) => {
    clock.set(state.view.timer);
    const { taken, mine } = state.view.data as PickPhone;
    replace(head, say(mine ? `You are ${monsterOf(mine).name}` : 'Who are you today?', mine ? 'Waiting for the others' : undefined));
    for (const c of cells) {
      c.el.disabled = !!mine || taken.some((t) => t.monster === c.id);
      c.el.classList.toggle('mine', c.id === mine);
      setFeel(c.body, c.id === mine ? 'happy' : 'idle');
    }
    fit();
  };
};

export const rentScreens: Record<string, Screen> = {
  'rent:intro': introScreen,
  'rent:pick': choose,
  'rent:city': play,
  'rent:final': podiumScreen('You own the city'),
};
