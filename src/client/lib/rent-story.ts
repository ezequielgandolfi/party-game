import { cardOf } from '../../games/rent/content.ts';
import {
  CLAW, COIN, DEPOSIT, ENTER_POINTS, GROGGY_DICE, HEART, PLACES, SWEEP, type EventView, type RentTv,
} from '../../games/rent/view.ts';

const counted = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;
export const points = (n: number) => counted(n, 'point');
const list = (texts: string[]) => (texts.length < 2 ? texts.join('') : `${texts.slice(0, -1).join(', ')} and ${texts[texts.length - 1]}`);
const WORDS = ['Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

/** "Four 2s", for every number that scores. */
function triples(d: RentTv) {
  return [0, 1, 2].map((face) => ({ face, n: d.dice.filter((die) => die.face === face).length }))
    .filter(({ n }) => n >= 3).map(({ face, n }) => `${WORDS[n - 3] ?? n} ${face + 1}s`);
}

function eventStory(d: RentTv, e: EventView, name: (id: string) => string): [string, string] {
  const by = name(e.by);
  const who = e.who ? name(e.who) : '';
  const mine = e.changes[e.by] ?? {};
  const tenant = d.tenants.find((t) => t.id === e.by)!;
  const has = (face: number) => d.dice.some((die) => die.face === face);
  switch (e.kind) {
    case 'wake': return [`${by} wakes up`, tenant.health === tenant.full ? 'With full health, and all the dice' : `With ${tenant.health} health, and only ${GROGGY_DICE} dice this turn`];
    case 'income': {
      const extras = [mine.points && points(mine.points), mine.coins && counted(mine.coins, 'coin'), mine.health && `${mine.health} health`].filter((x) => !!x) as string[];
      return tenant.place === undefined ? ['A gift from a card', `${by} gets ${list(extras)}`] : [`${by} collects the rent`, `For living in ${PLACES[tenant.place]}: ${list(extras)}`];
    }
    case 'points': return [`${by} gets ${points(mine.points ?? 0)}`, triples(d).length ? `${list(triples(d))}${triples(d).length > 1 ? '' : ' in the dice'}` : 'Thanks to a card'];
    case 'gather': return [`${by} ${list([mine.health && `heals ${mine.health}`, mine.coins && `gets ${counted(mine.coins, 'coin')}`].filter((x) => !!x) as string[])}`, mine.coins ? 'Coins buy power cards' : 'Much better'];
    case 'nothing': return ['Nothing at all', has(HEART) && tenant.place !== undefined ? 'Hearts do not work in the city' : has(HEART) ? 'Hearts do nothing with full health' : 'Numbers only count when three are equal'];
    case 'roar': return [`${by} attacks!`, tenant.place === undefined ? 'Whoever is in the city gets hit' : 'Everybody outside gets hit'];
    case 'hit': {
      const hurt = Object.entries(e.changes).filter(([id, c]) => id !== e.by && (c.health ?? 0) < 0);
      if (!hurt.length) return ['The attack bounces off', 'No damage at all'];
      return ['That hurts!', hurt.length > 3 ? `${hurt.length} monsters are hit` : list(hurt.map(([id, c]) => `${name(id)} loses ${-c.health!}`))];
    }
    case 'saved': return [`${who} does not fall`, `${cardOf(e.card!).name} breaks, and leaves 5 health`];
    case 'out': {
      const lost = -(e.changes[e.who!]?.points ?? 0);
      return [`${who} is knocked out!`, `${who} loses ${lost < DEPOSIT ? points(lost) : `${lost} points`}, and ${by} gets ${mine.points}`];
    }
    case 'leave': return [`${who} runs away`, 'Out here, hearts heal again'];
    case 'stay': return [`${who} stays`, 'The rent is worth the bruises'];
    case 'enter': return [`${by} moves into ${PLACES[e.place!]}`, `${points(mine.points ?? ENTER_POINTS)} now, and rent when a turn starts there`];
    case 'buy': {
      const card = cardOf(e.card!);
      const lost = e.who && `${who} loses a card`;
      return [`${by} buys ${card.name}`, lost || (card.once?.[0] === 'lottery' ? `The ticket wins ${counted((mine.coins ?? 0) + card.cost - (tenant.cards.includes('loyalty') ? 1 : 0), 'coin')}` : card.does)];
    }
    default: return [`${by} wants other cards`, `Three new ones, for ${SWEEP} coins`];
  }
}

/** What happens now, as a title and an explanation, for every screen. */
export function story(d: RentTv, name: (id: string) => string): [string, string] {
  const who = name(d.turn);
  const tenant = d.tenants.find((t) => t.id === d.turn)!;
  const left = d.rolls - d.rolled;
  if (d.phase === 'roll') {
    return d.rolled ? [`${who} is rolling`, left === 1 ? 'One roll left' : `${left} rolls left`] : [`${who}, roll the dice!`, `Up to ${d.rolls} rolls, and keep what you like`];
  }
  if (d.phase === 'landed') return [`${who} is done rolling`, d.dice.filter((die) => die.face === CLAW).length > 2 ? 'Cover your heads' : 'And that means...'];
  if (d.phase === 'leave') return [`${list(d.asked.map(name))}: stay or leave?`, `Leave, and ${who} has to move in`];
  if (d.phase === 'shop') return [`${who} goes shopping`, `${counted(tenant.coins, 'coin')} to spend`];
  if (d.phase === 'won') return [`${who} owns the city!`, `${points(tenant.points)} of rent`];
  return eventStory(d, d.event!, name);
}

/** The dice that explain an event, by face. */
export function used(d: RentTv): number[] {
  const kind = d.event?.kind;
  if (kind === 'points') return [0, 1, 2].filter((face) => d.dice.filter((die) => die.face === face).length >= 3);
  if (kind === 'gather') return [d.event!.changes[d.turn]?.health ? HEART : -1, COIN];
  return kind === 'roar' || kind === 'hit' ? [CLAW] : [];
}
