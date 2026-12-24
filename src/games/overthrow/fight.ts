import { shuffle } from '../../server/random.ts';

/** Cards go from 0 to 51: 13 for each suit, spades, hearts, clubs and diamonds, from the ace to the king. */
export const SPADES = 0;
export const HEARTS = 1;
export const CLUBS = 2;
export const DIAMONDS = 3;
export const rankOf = (card: number) => card % 13;
export const suitOf = (card: number) => Math.floor(card / 13);
const JACK = 10;
/** The ones that joined the people are worth more than a ten. */
export const valueOf = (card: number) => (rankOf(card) < JACK ? rankOf(card) + 1 : 10 + 5 * (rankOf(card) - JACK));
export const sumOf = (cards: number[]) => cards.reduce((sum, card) => sum + valueOf(card), 0);

/** For the jack, the queen and the king. A revolution of one meets royals who are not feeling well. */
const HEALTH = [22, 31, 40];
const ALONE_HEALTH = [18, 25, 32];
const ATTACK = [9, 12, 15];
export const healthOf = (royal: number, players: number) => (players > 1 ? HEALTH : ALONE_HEALTH)[rankOf(royal) - JACK];
export const attackOf = (royal: number) => ATTACK[rankOf(royal) - JACK];
export const EACH = 3;
export const ROYALS = 3 * EACH;
export const TORCHES = 3;
/** With fewer players, everybody holds more. */
export const HAND = [0, 8, 7, 6, 5];
/** What somebody gets after losing a torch. */
export const FRESH = 4;
/** What somebody gets who has nothing left on their turn. */
const ALMS = 2;

export interface Fight<P> {
  players: P[];
  hands: Map<P, number[]>;
  /** The next card is the last one. */
  deck: number[];
  discard: number[];
  /** The first one is on the throne. */
  royals: number[];
  health: number;
  shield: number;
  torches: number;
}

export function begin<P>(players: P[]): Fight<P> {
  const deck = shuffle([0, 1, 2, 3].flatMap((suit) => Array.from({ length: JACK }, (_, rank) => suit * 13 + rank)));
  const royals = [0, 1, 2].flatMap((rank) => shuffle([0, 1, 2, 3]).slice(0, EACH).map((suit) => suit * 13 + JACK + rank));
  const hands = new Map(players.map((p) => [p, deck.splice(-HAND[players.length])]));
  return { players, hands, deck, discard: [], royals, health: healthOf(royals[0], players.length), shield: 0, torches: TORCHES };
}

/** One card, several with the same number, or an ace with any other card. */
export function isPlay(cards: number[]) {
  if (!cards.length || new Set(cards).size !== cards.length) return false;
  if (cards.every((c) => rankOf(c) === rankOf(cards[0]))) return true;
  return cards.length === 2 && cards.some((c) => rankOf(c) === 0);
}

/** What a play does to whoever is on the throne. Nobody is hurt by the power of their own suit. */
export function powersOf(cards: number[], royal: number) {
  const suits = [...new Set(cards.map(suitOf))].filter((suit) => suit !== suitOf(royal));
  const sum = sumOf(cards);
  return { damage: suits.includes(CLUBS) ? 2 * sum : sum, suits, sum };
}

export interface Blow {
  damage: number;
  /** The suits that did something. */
  suits: number[];
  sum: number;
  drawn: number;
  healed: number;
  /** An exact hit makes the royal join the people. */
  fell?: 'fell' | 'joined';
}

const removeFrom = (hand: number[], cards: number[]) => cards.forEach((c) => hand.splice(hand.indexOf(c), 1));
const holds = (hand: number[], cards: number[]) => new Set(cards).size === cards.length && cards.every((c) => hand.includes(c));

export function strike<P>(fight: Fight<P>, player: P, cards: number[]): Blow | undefined {
  const hand = fight.hands.get(player)!;
  const [royal] = fight.royals;
  if (!holds(hand, cards) || !isPlay(cards)) return undefined;
  removeFrom(hand, cards);
  const { damage, suits, sum } = powersOf(cards, royal);
  let healed = 0;
  let drawn = 0;
  if (suits.includes(HEARTS)) {
    const back = shuffle(fight.discard);
    fight.discard = back.splice(sum);
    healed = back.length;
    fight.deck.unshift(...back);
  }
  if (suits.includes(DIAMONDS)) drawn = deal(fight, player, sum);
  if (suits.includes(SPADES)) fight.shield += sum;
  fight.discard.push(...cards);
  fight.health -= damage;
  const blow: Blow = { damage, suits, sum, drawn, healed };
  if (fight.health <= 0) {
    blow.fell = fight.health ? 'fell' : 'joined';
    if (blow.fell === 'joined') fight.deck.push(royal);
    fight.royals.shift();
    fight.health = fight.royals.length ? healthOf(fight.royals[0], fight.players.length) : 0;
    fight.shield = 0;
  }
  return blow;
}

/** Deals cards one by one around the table, to whoever has room for them. */
function deal<P>({ players, hands, deck }: Fight<P>, from: P, count: number) {
  const most = HAND[players.length];
  let given = 0;
  for (let i = players.indexOf(from), full = 0; given < count && deck.length && full < players.length; i++) {
    const hand = hands.get(players[i % players.length])!;
    if (hand.length >= most) full++;
    else {
      hand.push(deck.pop()!);
      given++;
      full = 0;
    }
  }
  return given;
}

/** What the royal still does after a blow. */
export const threat = ({ royals, shield }: Pick<Fight<unknown>, 'royals' | 'shield'>) => (royals.length ? Math.max(0, attackOf(royals[0]) - shield) : 0);
export const canPay = (hand: number[], price: number) => sumOf(hand) >= price;

export function pay<P>(fight: Fight<P>, player: P, cards: number[]) {
  const hand = fight.hands.get(player)!;
  if (!holds(hand, cards) || !canPay(cards, threat(fight))) return false;
  removeFrom(hand, cards);
  fight.discard.push(...cards);
  return true;
}

/** Takes cards from the deck, which starts again with the thrown ones when it is too small. */
function take<P>(fight: Fight<P>, player: P, count: number) {
  if (fight.deck.length < count) fight.deck.unshift(...shuffle(fight.discard.splice(0)));
  fight.hands.get(player)!.push(...fight.deck.splice(-count));
}

/** Nobody starts a turn without cards. */
export function wake<P>(fight: Fight<P>, player: P) {
  if (!fight.hands.get(player)!.length) take(fight, player, ALMS);
}

/** Somebody who can't pay loses a torch and all their cards, and gets a few new ones. */
export function fall<P>(fight: Fight<P>, player: P) {
  const hand = fight.hands.get(player)!;
  fight.torches--;
  fight.discard.push(...hand.splice(0));
  take(fight, player, FRESH);
}

const subsets = (cards: number[]) => Array.from({ length: 2 ** cards.length - 1 }, (_, i) => cards.filter((_, k) => (i + 1) & (1 << k)));
export const playsOf = (hand: number[]) => subsets(hand).filter(isPlay);

/** The cheapest way to pay: as little as possible over the price, and with small cards. */
export function cheapest(hand: number[], price: number): number[] | undefined {
  if (!price) return [];
  return subsets(hand).filter((c) => canPay(c, price)).sort((a, b) => sumOf(a) - sumOf(b) || b.length - a.length)[0];
}

/** The best play for a virtual player, or for somebody who fell asleep. */
export function bestPlay<P>(fight: Fight<P>, player: P): number[] | undefined {
  const hand = fight.hands.get(player)!;
  const [royal] = fight.royals;
  const room = fight.players.reduce((sum, p) => sum + HAND[fight.players.length] - fight.hands.get(p)!.length, 0);
  const worth = (cards: number[]) => {
    const { damage, suits, sum } = powersOf(cards, royal);
    const left = fight.health - damage;
    let points = Math.min(damage, fight.health) - sum * 0.5;
    if (left <= 0) points += left ? 25 : 40;
    if (suits.includes(DIAMONDS)) points += 1.6 * Math.min(sum, room + cards.length, fight.deck.length);
    if (suits.includes(HEARTS)) points += (fight.deck.length < 12 ? 1.4 : 0.4) * Math.min(sum, fight.discard.length);
    const after = Math.max(0, threat(fight) - (suits.includes(SPADES) ? sum : 0));
    if (left > 0) {
      if (suits.includes(SPADES)) points += 1.5 * (threat(fight) - after);
      points -= canPay(hand.filter((c) => !cards.includes(c)), after) ? after * 0.4 : 45;
    }
    return points;
  };
  return playsOf(hand).map((cards) => ({ cards, value: worth(cards) })).sort((a, b) => b.value - a.value)[0]?.cards;
}
