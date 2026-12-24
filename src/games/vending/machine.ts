import { pick, shuffle } from '../../server/random.ts';
import { thing, THINGS, type Rule, type Spot } from './objects.ts';

export const SIDE = 4;
export const PLACES = SIDE * SIDE;
export const DAYS = 4;
/** What the machine has to earn in each week. */
export const TARGETS = [30, 90, 160, 250, 350];
export const DAYS_IN_ALL = DAYS * TARGETS.length;

export interface Item {
  id: string;
  /** What it is worth now, which can grow or shrink. */
  worth: number;
  age: number;
}
export type Machine = (Item | null)[];

export const newItem = (id: string): Item => ({ id, worth: thing(id).worth, age: 0 });
export const EMPTY: Machine = Array.from({ length: PLACES }, () => null);

export function nextTo(place: number) {
  const x = place % SIDE;
  return [place - SIDE, place + SIDE, ...(x ? [place - 1] : []), ...(x < SIDE - 1 ? [place + 1] : [])].filter((n) => n >= 0 && n < PLACES);
}
function isAt(place: number, where: Spot) {
  const [x, y] = [place % SIDE, Math.floor(place / SIDE)];
  const outside = [x, y].filter((n) => n === 0 || n === SIDE - 1).length;
  return where === 'top' ? y === 0 : where === 'bottom' ? y === SIDE - 1 : where === 'corner' ? outside === 2 : outside === 0;
}
const fits = (item: Item | null, who: string) => !!item && (who === 'any' || (thing(item.id).tags as string[]).includes(who));

export type Luck = (oneIn: number) => boolean;
export const noLuck: Luck = () => false;
export const realLuck: Luck = (oneIn) => Math.random() * oneIn < 1;

/** What each place earns today. Nothing ever earns less than 0. */
export function earnings(machine: Machine, luck: Luck = noLuck): number[] {
  const own = machine.map((item, place) => {
    if (!item) return 0;
    const around = nextTo(place).map((n) => machine[n]);
    const bonus = ([kind, a, b]: Rule): number => {
      if (kind === 'per') return (b as number) * around.filter((n) => (a === 'empty' ? !n : fits(n, a as string))).length;
      if (kind === 'all') return (b as number) * machine.filter((n) => n !== item && fits(n, a as string)).length;
      if (kind === 'alone') return around.some(Boolean) ? 0 : (a as number);
      if (kind === 'at') return isAt(place, a as Spot) ? (b as number) : 0;
      if (kind === 'days') return (item.age + 1) % (a as number) === 0 ? (b as number) : 0;
      if (kind === 'luck') return luck(a as number) ? (b as number) : 0;
      if (kind === 'copy') return Math.max(0, ...around.map((n) => n?.worth ?? 0));
      return 0;
    };
    return item.worth + thing(item.id).rules.reduce((sum, rule) => sum + bonus(rule), 0);
  });
  const doubled = own.map(() => 1);
  machine.forEach((item, place) => item && thing(item.id).rules.forEach((rule) => {
    for (const n of nextTo(place)) {
      if (rule[0] === 'give' && fits(machine[n], rule[1])) own[n] += rule[2];
      if (rule[0] === 'double' && fits(machine[n], rule[1])) doubled[n] *= 2;
    }
  }));
  return own.map((coins, i) => (machine[i] ? Math.max(0, coins) * doubled[i] : 0));
}
export const total = (coins: number[]) => coins.reduce((sum, n) => sum + n, 0);

export interface Night {
  machine: Machine;
  /** Places where something was eaten, went bad or changed. */
  gone: number[];
}

/** What happens in the machine after it has been paid. */
export function sleep(before: Machine): Night {
  const machine = before.map((item) => item && { ...item, age: item.age + 1 });
  const gone: number[] = [];
  machine.forEach((item, place) => {
    if (!item || machine[place] !== item) return;
    for (const rule of thing(item.id).rules) {
      if (rule[0] === 'grow') item.worth = Math.max(item.worth, Math.min(rule[2], item.worth + rule[1]));
      else if (rule[0] === 'fade') {
        item.worth -= rule[1];
        if (item.worth <= 0) {
          machine[place] = null;
          gone.push(place);
        }
      } else if (rule[0] === 'becomes' && item.age >= rule[1]) {
        machine[place] = newItem(rule[2]);
        gone.push(place);
      } else if (rule[0] === 'eats') {
        const [victim] = nextTo(place).filter((n) => fits(machine[n], rule[1])).sort((m, n) => machine[m]!.worth - machine[n]!.worth);
        if (victim === undefined) continue;
        machine[victim] = null;
        item.worth += rule[2];
        gone.push(victim);
      }
    }
  });
  return { machine, gone };
}

export const put = (machine: Machine, place: number, id: string): Machine => machine.map((item, i) => (i === place ? newItem(id) : item));

/** How often each rarity comes, by week. */
const CHANCES = [[10, 3, 0], [8, 5, 1], [6, 7, 3], [4, 7, 5], [3, 7, 7]];
export const OFFERS = 3;
export function newOffers(week: number, before: string[] = []): string[] {
  const free = shuffle(THINGS.filter((x) => !x.hidden && !before.includes(x.id)));
  const chances = CHANCES[week];
  const all = chances[0] + chances[1] + chances[2];
  return Array.from({ length: OFFERS }, () => {
    let at = Math.random() * all;
    const rare = chances.findIndex((c) => (at -= c) < 0);
    const i = free.findIndex((x) => x.rare === rare);
    return free.splice(i, 1)[0].id;
  });
}

/** A sensible choice: what earns the most in the next days. */
export function bestMove(machine: Machine, offers: string[], days: number, places = [...machine.keys()]) {
  const worthOf = (start: Machine) => {
    let now = start;
    let sum = 0;
    for (let d = 0; d < Math.min(days, 3); d++) {
      sum += total(earnings(now));
      now = sleep(now).machine;
    }
    return sum;
  };
  let best: { offer: number; place: number } | undefined;
  let most = worthOf(machine);
  offers.forEach((id, offer) => places.forEach((place) => {
    const worth = worthOf(put(machine, place, id));
    if (worth > most) [best, most] = [{ offer, place }, worth];
  }));
  return best;
}
export const anyMove = (machine: Machine, offers: string[]) => {
  const free = machine.flatMap((item, i) => (item ? [] : [i]));
  return { offer: Math.floor(Math.random() * offers.length), place: pick(free.length ? free : [...machine.keys()]) };
};
