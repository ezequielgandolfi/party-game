import { shuffle } from '../../server/random.ts';
import { cardOf, ITEMS, LEAFLET, REWARDS, START, styleOf } from './cards.ts';
import { BOSSES, FOES, HIGH, LOW, TOUGH, type Move } from './foes.ts';

export type FloorKind = 'low' | 'high' | 'tough' | 'landing' | 'boss';
export const FLOORS: FloorKind[] = ['low', 'low', 'low', 'tough', 'landing', 'high', 'high', 'tough', 'landing', 'high', 'high', 'boss'];
const HEALTH = 60;
const ENERGY = 3;
const DRAW = 5;
const HAND = 9;
export const REST = 24;

export interface Body {
  health: number;
  most: number;
  cover: number;
  wobbly: number;
  tired: number;
  grumpy: number;
  prickly: number;
  shame: number;
}
const body = (most: number): Body => ({ health: most, most, cover: 0, wobbly: 0, tired: 0, grumpy: 0, prickly: 0, shame: 0 });

export interface Climb {
  /** How many floors are done. */
  floor: number;
  /** Which enemy waits on each floor. */
  plan: (string | undefined)[];
  me: Body;
  deck: string[];
  items: string[];
  fight?: Fight;
}
export interface Fight {
  id: string;
  foe: Body;
  /** Which of its moves comes next. */
  at: number;
  turn: number;
  energy: number;
  hand: string[];
  pile: string[];
  used: string[];
  attacks: number;
}

export function begin(): Climb {
  const pools = { low: shuffle(Object.keys(LOW)), high: shuffle(Object.keys(HIGH)), tough: shuffle(Object.keys(TOUGH)), boss: shuffle(Object.keys(BOSSES)), landing: [] };
  return { floor: 0, plan: FLOORS.map((kind) => (pools[kind] as string[]).pop()), me: body(HEALTH), deck: [...START], items: [] };
}

export const nextMove = ({ id, at }: Pick<Fight, 'id' | 'at'>): Move => FOES[id].moves[at % FOES[id].moves.length];
/** What a hit really does, after everything that helps or hurts. */
export const damageOf = (hit: number, from: Pick<Body, 'grumpy' | 'tired'>, to: Pick<Body, 'wobbly'>) =>
  Math.max(0, Math.floor((hit + from.grumpy) * (from.tired ? 0.75 : 1) * (to.wobbly ? 1.5 : 1)));

function hurt(target: Body, damage: number) {
  const stopped = Math.min(target.cover, damage);
  target.cover -= stopped;
  target.health -= damage - stopped;
  return damage - stopped;
}

export function startFight(climb: Climb) {
  const id = climb.plan[climb.floor]!;
  const { me, items } = climb;
  // The last floors before the end are a bit harder than the same enemies further down.
  const foe = body(Math.round(FOES[id].health * (climb.floor === FLOORS.length - 2 ? 1.15 : 1)));
  Object.assign(me, { ...body(me.most), health: me.health });
  if (items.includes('whistle')) foe.wobbly = 2;
  if (items.includes('album')) foe.shame = 4;
  if (items.includes('badge')) me.grumpy = 1;
  if (items.includes('doorstop')) me.prickly = 3;
  climb.fight = { id, foe, at: 0, turn: 0, energy: 0, hand: [], pile: shuffle(climb.deck), used: [], attacks: 0 };
  startTurn(climb);
}

function drawCards(fight: Fight, count: number) {
  for (let i = 0; i < count && fight.hand.length < HAND; i++) {
    if (!fight.pile.length) fight.pile = shuffle(fight.used.splice(0));
    const card = fight.pile.pop();
    if (!card) return;
    fight.hand.push(card);
  }
}

function startTurn({ fight, me, items }: Climb) {
  const first = fight!.turn++ === 0;
  me.cover = (first && items.includes('socks') ? 7 : 0) + (items.includes('scarf') ? 2 : 0);
  fight!.energy = ENERGY + (first && items.includes('thermos') ? 1 : 0);
  fight!.attacks = 0;
  drawCards(fight!, DRAW + (first && items.includes('bag') ? 2 : 0));
}

/** The extra damage of the rubber duck. */
export const extraOf = ({ items, fight }: Pick<Climb, 'items' | 'fight'>, id: string) => (items.includes('duck') && fight!.attacks === 2 && styleOf(id) === 'attack' ? 6 : 0);

/** Plays a card from the hand, and returns the damage it did, or undefined if that isn't possible. */
export function play(climb: Climb, index: number): number | undefined {
  const { fight, me } = climb;
  const id = fight?.hand[index];
  const card = id && cardOf(id);
  if (!fight || !card || card.cost > fight.energy) return undefined;
  const { foe } = fight;
  const extra = extraOf(climb, id);
  fight.hand.splice(index, 1);
  fight.energy -= card.cost;
  if (styleOf(id) === 'attack') fight.attacks++;
  const base = card.bash ? me.cover : card.hit === undefined ? undefined : card.hit + (card.crowd ?? 0) * fight.hand.length;
  let done = 0;
  if (base !== undefined) for (let i = 0; i < (card.times ?? 1); i++) done += hurt(foe, damageOf(base + (i ? 0 : extra), me, foe));
  me.cover += card.cover ?? 0;
  me.grumpy += card.grumpy ?? 0;
  me.prickly += card.prickly ?? 0;
  me.health = Math.max(1, Math.min(me.most, me.health + (card.heal ?? 0)) - (card.hurt ?? 0));
  foe.shame = foe.shame * (card.again ? 2 : 1) + (card.shame ?? 0);
  foe.wobbly += card.wobbly ?? 0;
  foe.tired += card.tired ?? 0;
  fight.energy += card.energy ?? 0;
  if (!card.once) fight.used.push(id);
  drawCards(fight, card.draw ?? 0);
  return done;
}

export interface Turn {
  move: Move;
  /** What got through. */
  damage: number;
  stopped: number;
  /** What the shame did to the enemy before it could move. */
  shame: number;
}
/** The enemy does what it announced. It may fall over from shame first. */
export function foeTurn({ fight, me, items }: Climb): Turn {
  const { foe } = fight!;
  const move = nextMove(fight!);
  const turn: Turn = { move, damage: 0, stopped: 0, shame: foe.shame };
  fight!.used.push(...fight!.hand.splice(0));
  foe.health -= foe.shame;
  foe.shame = Math.max(0, foe.shame - 1);
  if (foe.health <= 0) return turn;
  foe.cover = 0;
  for (let i = 0; move.hit && i < (move.times ?? 1) && me.health > 0 && foe.health > 0; i++) {
    const hit = Math.max(0, damageOf(move.hit, foe, me) - (items.includes('helmet') ? 1 : 0));
    const through = hurt(me, hit);
    turn.damage += through;
    turn.stopped += hit - through;
    foe.health -= me.prickly;
  }
  for (const b of [me, foe]) {
    b.wobbly = Math.max(0, b.wobbly - 1);
    b.tired = Math.max(0, b.tired - 1);
  }
  foe.cover += move.cover ?? 0;
  foe.grumpy += move.grumpy ?? 0;
  foe.health = foe.health > 0 ? Math.min(foe.most, foe.health + (move.heal ?? 0)) : foe.health;
  me.wobbly += move.wobbly ?? 0;
  me.tired += move.tired ?? 0;
  for (let i = 0; i < (move.leaflets ?? 0); i++) fight!.used.push(LEAFLET);
  fight!.at++;
  return turn;
}
export const nextTurn = startTurn;

/** After a won fight. */
export function leave(climb: Climb) {
  climb.fight = undefined;
  climb.floor++;
  Object.assign(climb.me, { ...body(climb.me.most), health: climb.me.health });
  if (climb.items.includes('snack')) heal(climb.me, 4);
}
export const heal = (me: Body, amount: number) => void (me.health = Math.min(me.most, me.health + amount));
export const newCards = () => shuffle(REWARDS).slice(0, 3).map((id) => (Math.random() < 0.12 ? `${id}+` : id));
export const newItems = ({ items }: Climb) => shuffle(Object.keys(ITEMS).filter((id) => !items.includes(id))).slice(0, 2);
export function takeItem({ items, me }: Climb, id: string) {
  items.push(id);
  if (id !== 'vitamins') return;
  me.most += 12;
  me.health += 12;
}

/** What a virtual player does with a hand: a card, or undefined to end the turn. */
export function bestCard({ fight, me, items }: Climb): number | undefined {
  const { foe, hand, energy, turn } = fight!;
  const move = nextMove(fight!);
  const coming = move.hit ? Math.max(0, damageOf(move.hit, foe, me) * (move.times ?? 1) - me.cover) : 0;
  const worth = (id: string) => {
    const c = cardOf(id);
    if (!c || c.cost > energy) return -1;
    const hit = damageOf((c.bash ? me.cover : c.hit ?? 0) + (c.crowd ?? 0) * (hand.length - 1) + extraOf({ items, fight }, id), me, foe) * (c.times ?? 1);
    if ((c.hit || c.bash) && hit >= foe.health + foe.cover) return 100;
    const value = (c.hit || c.bash ? hit : 0) + 1.5 * Math.min(c.cover ?? 0, coming) + (c.shame ?? 0) * 2.2 + (c.again ? foe.shame * 2.5 : 0) + (c.wobbly ?? 0) * 3
      + (c.tired ?? 0) * 2.5 + (c.grumpy ?? 0) * Math.max(1, 5 - turn) * 2 + (c.prickly ?? 0) * 2 + (c.draw ?? 0) * 3 + (c.energy ?? 0) * 8 + Math.min(c.heal ?? 0, me.most - me.health) * 1.5 - (c.hurt ?? 0) * 1.5;
    return c.cost ? value / c.cost : value + 5;
  };
  const best = hand.map((id, index) => ({ index, value: worth(id) })).sort((a, b) => b.value - a.value)[0];
  return best && best.value > 0 ? best.index : undefined;
}
