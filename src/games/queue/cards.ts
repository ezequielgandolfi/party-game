import { NOBLES, type Group } from './nobles.ts';

/** From the front to the back. */
type Queue = readonly string[];

/** What nobody can know before playing a card. The phone's preview fills it with `UNKNOWN`. */
export interface Chance {
  mix(ids: Queue): string[];
  fresh(): string;
}
export const UNKNOWN = '?';
export const PREVIEW: Chance = { mix: (ids) => ids.map(() => UNKNOWN), fresh: () => UNKNOWN };

export type Special = 'twice' | 'nobody' | 'polish' | 'hush' | 'draw' | 'steal' | 'basket';
export type CardArt = 'forward' | 'back' | 'swap' | 'turn' | 'mix' | 'sort' | 'group' | 'lock' | 'guest' | 'blade' | 'lunch' | 'hush' | 'sleeve' | 'hand' | 'basket';

export interface ActionCard {
  id: string;
  title: string;
  text: string;
  art: CardArt;
  copies: number;
  /** Nobles to choose, one question for each. */
  ask: string[];
  /** Who can be chosen, given who already was. */
  from?(queue: Queue, chosen: Queue): string[];
  /** Asks for another player. */
  player?: string;
  /** Nobles it moves without asking. They must not be protected. */
  moves?(queue: Queue): string[];
  run?(queue: Queue, chosen: Queue, chance: Chance): string[];
  special?: Special;
  locks?: boolean;
  /** Makes a big mess, which deserves other comments. */
  chaos?: boolean;
}

export const POLISH = 2;
export const EXTRA_CARDS = 2;

function put(queue: Queue, id: string, at: number) {
  const rest = queue.filter((q) => q !== id);
  rest.splice(Math.max(0, at), 0, id);
  return rest;
}
const shift = (queue: Queue, id: string, by: number) => put(queue, id, queue.indexOf(id) + by);
const swap = (queue: Queue, a: string, b: string) => queue.map((q) => (q === a ? b : q === b ? a : q));
const isIn = (group: Group) => (id: string) => NOBLES[id]?.group === group;
const not = (test: (id: string) => boolean) => (id: string) => !test(id);
const last = (queue: Queue) => queue[queue.length - 1];
const byPoints = (queue: Queue, sign: number) => [...queue].sort((a, b) => sign * (NOBLES[b].points - NOBLES[a].points));

type Extra = Partial<ActionCard>;
const make = (id: string, title: string, text: string, art: CardArt, extra: Extra): ActionCard => ({ id, title, text, art, copies: 1, ask: [], ...extra });

const forward = (id: string, title: string, by: number, copies = 2) =>
  make(id, title, `Move a noble ${by} ${by === 1 ? 'place' : 'places'} forward.`, 'forward', {
    copies, ask: ['Tap who moves forward'], from: (q) => q.slice(1), run: (q, [who]) => shift(q, who, -by),
  });
const back = (id: string, title: string, by: number, copies = 2) =>
  make(id, title, `Move a noble ${by} ${by === 1 ? 'place' : 'places'} back.`, 'back', {
    copies, ask: ['Tap who moves back'], from: (q) => q.slice(0, -1), run: (q, [who]) => shift(q, who, by),
  });
const groupTo = (id: string, title: string, who: string, group: Group, front: boolean) =>
  make(id, title, `All ${who} go to the ${front ? 'front' : 'back'}.`, 'group', {
    run: (q) => (front ? [...q.filter(isIn(group)), ...q.filter(not(isIn(group)))] : [...q.filter(not(isIn(group))), ...q.filter(isIn(group))]),
  });
const special = (id: string, title: string, text: string, art: CardArt, kind: Special, extra: Extra = {}) => make(id, title, text, art, { special: kind, ...extra });

const list: ActionCard[] = [
  forward('elbows', 'Good Elbows', 1),
  forward('excuse', 'Excuse Me, Madam', 2),
  forward('whoiam', 'Do You Know Who I Am?', 3),
  forward('chair', 'Sedan Chair', 4, 1),
  make('ticket', 'Golden Ticket', 'Any noble goes to the front.', 'forward', { ask: ['Tap who goes first'], from: (q) => q.slice(1), run: (q, [who]) => put(q, who, 0) }),
  make('bribe', 'A Small Bribe', 'One of the first 4 goes to the front.', 'forward', { copies: 2, ask: ['Tap who goes first'], from: (q) => q.slice(1, 4), run: (q, [who]) => put(q, who, 0) }),
  make('redcarpet', 'Red Carpet', 'A royal goes to the front.', 'forward', { ask: ['Tap a royal'], from: (q) => q.slice(1).filter(isIn('royal')), run: (q, [who]) => put(q, who, 0) }),

  back('lace', 'Loose Shoelace', 1),
  back('afteryou', 'No, After You', 2),
  back('umbrella', 'Forgot the Umbrella', 3),
  back('letter', 'Important Letter', 4, 1),
  make('wrong', 'Wrong Queue', 'Any noble goes to the back.', 'back', { copies: 2, ask: ['Tap who goes to the back'], from: (q) => q.slice(0, -1), run: (q, [who]) => put(q, who, q.length) }),
  make('toilet', 'Urgent Toilet Break', 'The first noble goes to the back.', 'back', { moves: (q) => [q[0]], run: (q) => put(q, q[0], q.length) }),
  make('wig', 'Wig Emergency', 'The first noble moves 2 places back.', 'back', { copies: 2, moves: (q) => [q[0]], run: (q) => shift(q, q[0], 2) }),
  make('late', 'Famously Late', 'The last noble goes to the front.', 'forward', { moves: (q) => [last(q)], run: (q) => put(q, last(q), 0) }),
  make('trip', 'School Trip', 'The first 2 go to the back.', 'back', { moves: (q) => q.slice(0, 2), run: (q) => [...q.slice(2), ...q.slice(0, 2)] }),
  make('discount', 'Group Discount', 'The first 3 go to the back.', 'back', { moves: (q) => q.slice(0, 3), run: (q) => [...q.slice(3), ...q.slice(0, 3)] }),
  make('side', 'Side Entrance', 'The last 2 go to the front.', 'forward', { moves: (q) => q.slice(-2), run: (q) => [...q.slice(-2), ...q.slice(0, -2)] }),
  make('backrow', 'Back Row First', 'The last 3 go to the front.', 'forward', { moves: (q) => q.slice(-3), run: (q) => [...q.slice(-3), ...q.slice(0, -3)] }),

  make('mistaken', 'Mistaken Identity', 'Swap any two nobles.', 'swap', { copies: 2, ask: ['Tap the first one', 'And who swaps with them?'], from: (q) => [...q], run: (q, [a, b]) => swap(q, a, b) }),
  make('waltz', 'Shall We Dance?', 'Swap two neighbours.', 'swap', {
    copies: 2, ask: ['Tap the first one', 'Tap a neighbour'], from: (q, [a]) => q.filter((_, i) => !a || Math.abs(i - q.indexOf(a)) === 1), run: (q, [a, b]) => swap(q, a, b),
  }),
  make('myplace', 'That Was My Place', 'Swap the first with one you choose.', 'swap', { copies: 2, ask: ['Tap who swaps with the first'], from: (q) => q.slice(1), moves: (q) => [q[0]], run: (q, [who]) => swap(q, q[0], who) }),
  make('ends', 'Both Ends Meet', 'Swap the first and the last.', 'swap', { moves: (q) => [q[0], last(q)], run: (q) => swap(q, q[0], last(q)) }),

  make('about', 'About Turn', 'The whole queue turns around.', 'turn', { chaos: true, run: (q) => [...q].reverse() }),
  make('somersault', 'Somersault', 'The first 4 turn around.', 'turn', { run: (q) => [...q.slice(0, 4).reverse(), ...q.slice(4)] }),
  make('half', 'Cut the Queue', 'The back half goes in front of the front half.', 'turn', { chaos: true, run: (q) => [...q.slice(Math.ceil(q.length / 2)), ...q.slice(0, Math.ceil(q.length / 2))] }),
  make('country', 'Country Dance', 'All swap in pairs: 1 and 2, 3 and 4...', 'swap', { chaos: true, run: (q) => q.map((id, i) => q[i ^ 1] ?? id) }),
  make('goose', 'Angry Goose', 'The whole queue gets mixed up.', 'mix', { chaos: true, run: (q, _, { mix }) => mix(q) }),
  make('banana', 'Banana Peel', 'The first 5 get mixed up.', 'mix', { chaos: true, run: (q, _, { mix }) => [...mix(q.slice(0, 5)), ...q.slice(5)] }),
  make('alphabet', 'Alphabetical Order', 'Sort the queue by name, from A to Z.', 'sort', {
    chaos: true, run: (q) => [...q].sort((a, b) => (NOBLES[a].name.replace(/^The /, '') < NOBLES[b].name.replace(/^The /, '') ? -1 : 1)),
  }),
  make('importance', 'By Importance', 'First 5: the most points go first.', 'sort', { run: (q) => [...byPoints(q.slice(0, 5), 1), ...q.slice(5)] }),
  make('worst', 'Worst First', 'First 5: the fewest points go first.', 'sort', { run: (q) => [...byPoints(q.slice(0, 5), -1), ...q.slice(5)] }),

  groupTo('changing', 'Changing of the Guard', 'guards', 'guard', true),
  groupTo('guardlunch', 'The Guards Eat Now', 'guards', 'guard', false),
  groupTo('royalsfirst', 'Royals First', 'royals', 'royal', true),
  groupTo('royalnap', 'Royal Nap', 'royals', 'royal', false),
  groupTo('burning', 'Something Is Burning', 'kitchen staff', 'kitchen', false),
  groupTo('dinner', 'Dinner Is Served', 'kitchen staff', 'kitchen', true),
  groupTo('applause', 'A Warm Applause', 'beloved', 'beloved', true),
  groupTo('petition', 'The Petition', 'beloved', 'beloved', false),
  groupTo('meeting', 'A Very Long Meeting', 'officials', 'office', false),

  make('touch', 'Do Not Touch', 'No card can pick this noble today.', 'lock', { locks: true, ask: ['Tap who to protect'], from: (q) => [...q] }),
  make('pardon', 'Royal Pardon', 'The first goes home. A new noble takes the place.', 'guest', { copies: 2, moves: (q) => [q[0]], run: (q, _, { fresh }) => [fresh(), ...q.slice(1)] }),
  make('cousin', 'Send a Cousin', 'Any noble goes home. A new one takes the place.', 'guest', { ask: ['Tap who goes home'], from: (q) => [...q], run: (q, [who], { fresh }) => q.map((id) => (id === who ? fresh() : id)) }),
  make('surprise', 'Surprise Guest', 'A new noble arrives, at the front.', 'guest', { run: (q, _, { fresh }) => [fresh(), ...q] }),
  make('onemore', 'One More Guest', 'A new noble joins at the back.', 'guest', { run: (q, _, { fresh }) => [...q, fresh()] }),

  special('twice', 'Two for One', 'Take the next head as well.', 'blade', 'twice'),
  special('lunch', 'Lunch Break', 'Take nobody this turn.', 'lunch', 'nobody', { copies: 2 }),
  special('polish', 'Polished Blade', `The head you take now gets ${POLISH} more points.`, 'blade', 'polish', { copies: 2 }),
  special('hush', 'Quiet, Please', 'The next player cannot play a card.', 'hush', 'hush'),
  special('sleeves', 'Full Sleeves', `Draw ${EXTRA_CARDS} extra cards.`, 'sleeve', 'draw'),
  special('fingers', 'Light Fingers', 'Take a random card from another player.', 'hand', 'steal', { player: 'Take a card from whom?' }),
  special('basket', 'Wrong Basket', 'Swap your newest head with that of a player.', 'basket', 'basket', { player: 'Swap newest heads with whom?' }),
];

export const CARDS: Record<string, ActionCard> = {};
for (const card of list) CARDS[card.id] = card;
export const ALL_CARDS: readonly ActionCard[] = list;

/** The nobles that can be tapped next. */
export const choices = (card: ActionCard, queue: Queue, locked: Queue, chosen: Queue = []) =>
  (card.from?.(queue, chosen) ?? []).filter((id) => !locked.includes(id) && !chosen.includes(id));

/** Whether the queue lets this card do anything. */
export function useful(card: ActionCard, queue: Queue, locked: Queue): boolean {
  if (card.moves?.(queue).some((id) => locked.includes(id))) return false;
  if (card.special === 'twice') return queue.length > 1;
  if (card.ask.length) {
    return choices(card, queue, locked).some((id) => card.ask.length === 1 || choices(card, queue, locked, [id]).length > 0);
  }
  return !card.run || card.run(queue, [], PREVIEW).join() !== queue.join();
}

/** Whether these are exactly the nobles that the card asks for. */
export const fits = (card: ActionCard, queue: Queue, locked: Queue, chosen: Queue) =>
  chosen.length === card.ask.length && chosen.every((id, i) => choices(card, queue, locked, chosen.slice(0, i)).includes(id));
