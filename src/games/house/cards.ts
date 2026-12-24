import { pick, shuffle } from '../../server/random.ts';
import type { Cheat } from './view.ts';

/** Cards are 0-51: the rank is `card % 13` with the ace first, and the suit is `card / 13`. */
export const rankOf = (card: number) => card % 13;
export const GOAL = 21;
/** Nobody takes more, so one deck is enough for a full table. */
export const MOST_CARDS = 5;
const DEALER_STOPS = 17;

/** An ace counts 11 unless that would be too much. */
export function totalOf(cards: number[]) {
  const sum = cards.reduce((n, c) => n + Math.min(rankOf(c) + 1, 10), 0);
  return sum <= GOAL - 10 && cards.some((c) => rankOf(c) === 0) ? sum + 10 : sum;
}

export const isBust = (cards: number[]) => totalOf(cards) > GOAL;
export const isNatural = (cards: number[]) => cards.length === 2 && totalOf(cards) === GOAL;
export const freshDeck = () => shuffle(Array.from({ length: 52 }, (_, i) => i));

/** The card that makes the best total, if there is one that makes it better at all. */
function bestFor(hand: number[], candidates: number[]) {
  const good = candidates.map((card) => ({ card, total: totalOf([...hand, card]) })).filter((c) => c.total <= GOAL);
  const top = Math.max(0, ...good.map((c) => c.total));
  return top ? pick(good.filter((c) => c.total === top)).card : undefined;
}

export interface Move {
  cheat?: Cheat;
  /** His cards after it. */
  cards: number[];
}

export interface Turn {
  moves: Move[];
  /** What he says he has. */
  claimed: number;
  /** What he really did, which is another cheat if the wanted one was not possible. */
  cheat?: Cheat;
}

/** A better card for the one that everybody could see. */
export function swapFor(deck: number[], [open, hidden]: number[]) {
  const card = bestFor([hidden], deck.filter((c) => rankOf(c) !== rankOf(open)));
  return card === undefined || totalOf([card, hidden]) <= totalOf([open, hidden]) ? undefined : card;
}

/**
 * Plans all of Norbert's turn, and takes his cards from the deck. `seen` are the open cards of the others. `canSteal`
 * says whether somebody has a chip to take.
 */
export function planTurn(deck: number[], hand: number[], wanted: Cheat | undefined, seen: number[], canSteal: boolean): Turn {
  let cards = hand;
  let cheat: Cheat | undefined;
  const moves: Move[] = [];
  const now = (next: number[], how?: Cheat) => {
    cards = next;
    if (how) cheat = how;
    moves.push({ cards, cheat: how });
  };
  const draw = () => now([...cards, deck.pop()!]);
  const room = () => cards.length < MOST_CARDS;

  if (wanted === 'swap') cheat = wanted;
  if (wanted === 'sleeve' && totalOf(cards) < GOAL) {
    const card = bestFor(cards, deck);
    if (card !== undefined) {
      deck.splice(deck.indexOf(card), 1);
      now([...cards, card], wanted);
    }
  }
  if (wanted === 'twin' && totalOf(cards) < GOAL) {
    while (totalOf(cards) < 12) draw();
    const card = bestFor(cards, [...seen, ...cards]);
    if (card !== undefined && totalOf([...cards, card]) > totalOf(cards)) now([...cards, card], wanted);
  }
  if (wanted === 'peek') {
    now(cards, wanted);
    const after = () => totalOf([...cards, deck[deck.length - 1]]);
    while (room() && after() <= GOAL && after() > totalOf(cards)) draw();
  }
  if (wanted === 'drop' && totalOf(cards) < GOAL) {
    while (room() && !isBust(cards)) draw();
    if (isBust(cards)) {
      const without = cards.map((_, i) => cards.filter((__, n) => n !== i)).filter((c) => !isBust(c));
      const top = Math.max(0, ...without.map(totalOf));
      if (top) now(pick(without.filter((c) => totalOf(c) === top)), wanted);
    }
  }
  while (wanted !== 'peek' && room() && totalOf(cards) < DEALER_STOPS) draw();

  let claimed = totalOf(cards);
  const lie = () => {
    if (claimed === GOAL) return;
    claimed = claimed > GOAL ? GOAL - Math.floor(Math.random() * 2) : claimed + 1 + Math.floor(Math.random() * Math.min(3, GOAL - claimed));
    cheat = 'count';
  };
  if (wanted === 'count') lie();
  if (wanted && !cheat && canSteal) now(cards, 'steal');
  if (wanted && !cheat) lie();
  return { moves, claimed, cheat };
}
