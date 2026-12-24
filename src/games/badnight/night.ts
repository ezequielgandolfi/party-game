import type { Role } from './roles.ts';

/** Places on the table: first the players, in their order, and then the three cards in the middle. */
export type Slot = number;
export const MIDDLE = 3;

/** What somebody has to tap at night. Everybody taps something, so that all phones look alike. */
export type PickRule = 'player' | 'two players' | 'middle' | 'player or two middle' | 'any' | 'any two';

/** Whether these taps are complete, a good start, or not allowed. */
export function checkPick(rule: PickRule, picks: Slot[], players: number): 'done' | 'more' | 'wrong' {
  const people = picks.filter((s) => s < players).length;
  const middle = picks.length - people;
  if (!picks.length) return 'more';
  if (rule === 'any' || rule === 'any two') {
    const need = rule === 'any' ? 1 : 2;
    return picks.length === need ? 'done' : picks.length < need ? 'more' : 'wrong';
  }
  if (rule === 'middle') return !people && middle === 1 ? 'done' : 'wrong';
  if (rule === 'player') return people === 1 && !middle ? 'done' : 'wrong';
  if (rule === 'two players') return middle || people > 2 ? 'wrong' : people === 2 ? 'done' : 'more';
  if (people) return people === 1 && !middle ? 'done' : 'wrong';
  return middle === 2 ? 'done' : middle === 1 ? 'more' : 'wrong';
}

export type Deed = 'pack' | 'lone' | 'fan' | 'twins' | 'spy' | 'rob' | 'mix' | 'sleepwalk' | 'bake' | 'check';

export interface NightEvent {
  kind: Deed;
  by: Slot[];
  at: Slot[];
  /** What was seen, in the order of `at`. */
  cards: Role[];
  /** Whether the checked card was swapped. */
  moved?: boolean;
  /** Which card lies where after this. A card has the number of the place where it was dealt. */
  places: number[];
}

/** Everybody has already chosen, so this does it all in the fixed order. */
export function playNight(dealt: Role[], picks: Slot[][], players: number) {
  const places = dealt.map((_, i) => i);
  const events: NightEvent[] = [];
  const swapped = new Set<Slot>();
  const holders = (role: Role) => dealt.map((r, i) => (r === role && i < players ? i : -1)).filter((i) => i >= 0);
  const cardAt = (slot: Slot) => dealt[places[slot]];
  const swap = (a: Slot, b: Slot) => {
    [places[a], places[b]] = [places[b], places[a]];
    swapped.add(a).add(b);
  };
  const tell = (event: Omit<NightEvent, 'places' | 'cards'> & { cards?: Role[] }) => events.push({ cards: [], ...event, places: [...places] });
  const each = (role: Role, act: (by: Slot, picked: Slot[]) => void) => holders(role).forEach((by) => act(by, picks[by]));

  const wolves = holders('wolf');
  if (wolves.length > 1) tell({ kind: 'pack', by: wolves, at: [] });
  else each('wolf', (by, at) => tell({ kind: 'lone', by: [by], at, cards: at.map(cardAt) }));
  each('fan', (by) => tell({ kind: 'fan', by: [by], at: wolves }));
  if (holders('twin').length) tell({ kind: 'twins', by: holders('twin'), at: [] });
  each('neighbour', (by, at) => tell({ kind: 'spy', by: [by], at, cards: at.map(cardAt) }));
  each('pickpocket', (by, at) => {
    swap(by, at[0]);
    tell({ kind: 'rob', by: [by], at, cards: [cardAt(by)] });
  });
  each('postman', (by, at) => {
    swap(at[0], at[1]);
    tell({ kind: 'mix', by: [by], at });
  });
  each('sleepwalker', (by, at) => {
    swap(by, at[0]);
    tell({ kind: 'sleepwalk', by: [by], at });
  });
  each('baker', (by) => tell({ kind: 'bake', by: [by], at: [], cards: [cardAt(by)] }));
  each('constable', (by, at) => tell({ kind: 'check', by: [by], at, moved: swapped.has(at[0]) }));
  return { events, places, final: places.map((card) => dealt[card]) };
}

export type Outcome = 'village' | 'calm' | 'wolves' | 'tourist' | 'both' | 'nobody';

/**
 * Who wins with these final cards of the players. Without a werewolf among them, the fan counts as one. The shepherd
 * takes along whoever got the vote of the shepherd.
 */
export function judge(cards: Role[], votedOut: Slot[], voteOf: (slot: Slot) => Slot | undefined) {
  const gone = [...votedOut];
  for (const slot of gone) {
    const next = cards[slot] === 'shepherd' ? voteOf(slot) : undefined;
    if (next !== undefined && !gone.includes(next)) gone.push(next);
  }
  const hunted = cards.includes('wolf') ? 'wolf' : 'fan';
  const prey = cards.map((c, i) => (c === hunted ? i : -1)).filter((i) => i >= 0);
  const caught = gone.some((s) => prey.includes(s));
  const homesick = gone.filter((s) => cards[s] === 'tourist');
  const outcome: Outcome = caught ? (homesick.length ? 'both' : 'village')
    : homesick.length ? 'tourist' : prey.length ? 'wolves' : gone.length ? 'nobody' : 'calm';
  const evil = (c: Role) => c === 'wolf' || c === 'fan';
  const winners = cards.map((_, i) => i).filter((s) => {
    if (cards[s] === 'tourist') return homesick.includes(s);
    return evil(cards[s]) ? outcome === 'wolves' : caught || outcome === 'calm';
  });
  return { gone, prey, outcome, winners };
}
