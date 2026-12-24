import { shuffle } from '../../server/random.ts';

/** Where a card lies, in cards from the left, and the ones that lie on it. */
export interface Spot {
  row: number;
  x: number;
  under: number[];
}

/** Three peaks that share their feet. The high one stands on one more row. */
function layout(high: boolean): Spot[] {
  const spots: Spot[] = [];
  const side = high ? 0.5 : 0;
  for (let p = 0; p < 3; p++) spots.push({ row: 0, x: side + 2 * p + 1, under: [3 + 2 * p, 4 + 2 * p] });
  for (let i = 0; i < 6; i++) {
    const foot = 9 + i;
    spots.push({ row: 1, x: side + i + 0.5, under: [foot, foot + 1] });
  }
  for (let i = 0; i < 7; i++) spots.push({ row: 2, x: side + i, under: high ? [16 + i, 17 + i] : [] });
  if (high) for (let i = 0; i < 8; i++) spots.push({ row: 3, x: i, under: [] });
  return spots;
}
export const LOW = layout(false);
export const HIGH = layout(true);
const STOCK = { low: 10, high: 15 };

export interface Deal {
  high: boolean;
  /** One for each spot, from 0 to 51. */
  cards: number[];
  /** The first one starts face up. */
  stock: number[];
}
export const spotsOf = ({ high }: Pick<Deal, 'high'>) => (high ? HIGH : LOW);
export const rankOf = (card: number) => card % 13;
/** One higher or lower. The ace goes next to the king too. */
export const fits = (a: number, b: number) => [1, 12].includes(Math.abs(rankOf(a) - rankOf(b)));

export interface Climb {
  gone: Set<number>;
  /** How many of the stock have been turned over. */
  turned: number;
  top: number;
  streak: number;
  points: number;
  best: number;
}
export const begin = (deal: Deal): Climb => ({ gone: new Set(), turned: 1, top: deal.stock[0], streak: 0, points: 0, best: 0 });

export const isFree = (deal: Deal, gone: Set<number>, spot: number) => !gone.has(spot) && spotsOf(deal)[spot].under.every((s) => gone.has(s));
export const movesOf = (deal: Deal, { gone, top }: Pick<Climb, 'gone' | 'top'>) =>
  deal.cards.flatMap((card, i) => (isFree(deal, gone, i) && fits(card, top) ? [i] : []));

export const isCleared = (deal: Deal, { gone }: Climb) => gone.size === deal.cards.length;
export const isStuck = (deal: Deal, climb: Climb) => climb.turned >= deal.stock.length && !movesOf(deal, climb).length;

export const CARD_POINTS = 10;
export const STREAK_POINTS = 5;
export const PEAK_POINTS = 30;
export const CLEAR_POINTS = 100;
export const LEFT_POINTS = 10;

/** Takes a card and returns what it was worth, or undefined if it doesn't fit. */
export function take(deal: Deal, climb: Climb, spot: number) {
  if (!Number.isInteger(spot) || spot < 0 || spot >= deal.cards.length || !isFree(deal, climb.gone, spot) || !fits(deal.cards[spot], climb.top)) return undefined;
  climb.gone.add(spot);
  climb.top = deal.cards[spot];
  let points = CARD_POINTS + STREAK_POINTS * climb.streak++;
  climb.best = Math.max(climb.best, climb.streak);
  if (spotsOf(deal)[spot].row === 0) points += PEAK_POINTS;
  if (isCleared(deal, climb)) points += CLEAR_POINTS + LEFT_POINTS * (deal.stock.length - climb.turned);
  climb.points += points;
  return points;
}

export function turnOver(deal: Deal, climb: Climb) {
  if (climb.turned >= deal.stock.length) return false;
  climb.top = deal.stock[climb.turned++];
  climb.streak = 0;
  return true;
}

/** Whether somebody could clear it. Gives up after a while, since there are many more deals. */
export function canBeCleared(deal: Deal, most = 6000) {
  const seen = new Set<string>();
  const search = (gone: Set<number>, turned: number, top: number): boolean => {
    if (gone.size === deal.cards.length) return true;
    const key = `${[...gone].sort((a, b) => a - b).join()}:${turned}:${rankOf(top)}`;
    if (seen.has(key) || seen.size > most) return false;
    seen.add(key);
    for (const spot of movesOf(deal, { gone, top })) if (search(new Set(gone).add(spot), turned, deal.cards[spot])) return true;
    return turned < deal.stock.length && search(gone, turned + 1, deal.stock[turned]);
  };
  return search(new Set(), 1, deal.stock[0]);
}

export function newDeal(high: boolean): Deal {
  for (;;) {
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => i));
    const count = (high ? HIGH : LOW).length;
    const deal = { high, cards: deck.slice(0, count), stock: deck.slice(count, count + (high ? STOCK.high : STOCK.low)) };
    if (canBeCleared(deal)) return deal;
  }
}
