import { shuffle } from '../../server/random.ts';

/** Cards go from 0 to 51: 13 for each suit, spades, hearts, clubs and diamonds, from the ace to the king. */
export const rankOf = (card: number) => card % 13;
export const suitOf = (card: number) => Math.floor(card / 13);
const isRed = (card: number) => suitOf(card) % 2 === 1;

export interface Column {
  down: number[];
  up: number[];
}
export interface Table {
  columns: Column[];
  /** How many cards of each suit are home. */
  home: number[];
  stock: number[];
  waste: number[];
}

export const copy = ({ columns, home, stock, waste }: Table): Table => ({
  columns: columns.map(({ down, up }) => ({ down: [...down], up: [...up] })), home: [...home], stock: [...stock], waste: [...waste],
});
const last = (cards: number[]) => cards[cards.length - 1];

/** What everybody can see of a table is enough to know where a card goes. */
export interface Open {
  columns: { down: unknown[] | number; up: number[] }[];
  home: number[];
  /** The top card of the waste. */
  top?: number;
}
export type Place = 'home' | number;
const isEmpty = ({ down, up }: Open['columns'][number]) => !up.length && !(typeof down === 'number' ? down : down.length);

/** Where a tapped card goes: home first, then on another card, then to an empty column. */
export function placeFor({ columns, home, top }: Open, card: number): Place | undefined {
  const from = columns.findIndex(({ up }) => up.includes(card));
  const isHome = home[suitOf(card)] === rankOf(card) + 1;
  if (from < 0 && card !== top && !isHome) return undefined;
  const loose = from < 0 || last(columns[from].up) === card;
  if (!isHome && loose && home[suitOf(card)] === rankOf(card)) return 'home';
  const fits = columns.findIndex(({ up }, i) => i !== from && up.length > 0 && rankOf(last(up)) === rankOf(card) + 1 && isRed(last(up)) !== isRed(card));
  if (fits >= 0) return fits;
  if (rankOf(card) !== 12) return undefined;
  const alreadyThere = from >= 0 && isEmpty({ down: columns[from].down, up: columns[from].up.slice(0, columns[from].up.indexOf(card)) });
  const empty = alreadyThere ? -1 : columns.findIndex(isEmpty);
  return empty < 0 ? undefined : empty;
}

/** Moves a card, with everything on top of it, to its best place. */
export function tap(table: Table, card: number, top = last(table.waste)): Place | undefined {
  const to = placeFor({ columns: table.columns, home: table.home, top }, card);
  if (to === undefined) return undefined;
  const from = table.columns.find(({ up }) => up.includes(card));
  let moved = [card];
  if (from) {
    moved = from.up.splice(from.up.indexOf(card));
    if (!from.up.length && from.down.length) from.up.push(from.down.pop()!);
  } else if (card === top) table.waste.splice(table.waste.indexOf(card), 1);
  else table.home[suitOf(card)]--;
  if (to === 'home') table.home[suitOf(card)]++;
  else table.columns[to].up.push(...moved);
  return to;
}

/** Turns over one card, or the whole waste once the stock is empty. */
export function draw(table: Table) {
  if (table.stock.length) table.waste.push(table.stock.pop()!);
  else if (table.waste.length) {
    table.stock = table.waste.reverse();
    table.waste = [];
  } else return false;
  return true;
}

export const homeCount = ({ home }: Pick<Table, 'home'>) => home.reduce((sum, n) => sum + n, 0);
export const hiddenCount = ({ columns }: Pick<Table, 'columns'>) => columns.reduce((sum, { down }) => sum + down.length, 0);
/** With every card face up, the rest is only work. */
export const isWon = (table: Table) => !hiddenCount(table);

/** How good it looks to move a card, for the solver and the virtual players. */
function appeal(table: Table, card: number, to: Place) {
  const from = table.columns.find(({ up }) => up.includes(card));
  if (to === 'home') {
    if (from && from.up.length === 1 && from.down.length) return 100;
    const others = table.home.filter((_, suit) => suit % 2 !== suitOf(card) % 2);
    return rankOf(card) <= Math.min(...others) + 1 ? 90 : 40;
  }
  if (!from) return rankOf(card) === 12 ? 60 : 50;
  const at = from.up.indexOf(card);
  if (!at) return from.down.length ? 80 + from.down.length : 30;
  const under = from.up[at - 1];
  return table.home[suitOf(under)] === rankOf(under) ? 45 : 3;
}

const lookOf = ({ columns, home }: Table) => `${columns.map(({ up }) => up.join()).join('|')}/${home.join()}`;

/** The best card to tap that doesn't lead to a look the player has seen before. */
export function bestTap(table: Table, loose: number[], seen: Set<string>, noise: number) {
  const options = [...table.columns.flatMap(({ up }) => up), ...loose].flatMap((card) => {
    const to = placeFor({ ...table, top: loose.includes(card) ? card : undefined }, card);
    return to === undefined ? [] : [{ card, value: appeal(table, card, to) + Math.random() * noise }];
  }).sort((a, b) => b.value - a.value);
  for (const { card } of options) {
    const next = copy(table);
    tap(next, card, loose.includes(card) ? card : undefined);
    if (!seen.has(lookOf(next))) return card;
  }
  return undefined;
}
export const remember = (seen: Set<string>, table: Table) => seen.add(lookOf(table));

/** Plays once, a bit at random. Every card of the stock can be reached, so all of them count as open. */
function playOut(start: Table) {
  const table = copy(start);
  table.waste = [...table.stock, ...table.waste];
  table.stock = [];
  const seen = new Set<string>();
  for (let step = 0; step < 200 && !isWon(table); step++) {
    remember(seen, table);
    const card = bestTap(table, table.waste, seen, 25);
    if (card === undefined) return false;
    tap(table, card, table.waste.includes(card) ? card : undefined);
  }
  return isWon(table);
}

export function deal(cards: number[]): Table {
  const deck = [...cards];
  const columns = Array.from({ length: 7 }, (_, i) => {
    const down = deck.splice(0, i);
    return { down, up: deck.splice(0, 1) };
  });
  return { columns, home: [0, 0, 0, 0], stock: deck, waste: [] };
}

const TRIES = 12;
/** A table that somebody who only taps cards can finish: that is how it was tested. */
export function newTable(): Table {
  for (;;) {
    const table = deal(shuffle(Array.from({ length: 52 }, (_, i) => i)));
    for (let i = 0; i < TRIES; i++) if (playOut(table)) return table;
  }
}
