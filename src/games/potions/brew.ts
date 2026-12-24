import { pick, shuffle } from '../../server/random.ts';

/** What a potion can do. `says` is how a customer complains who needs it. */
export const EFFECTS = {
  float: { name: 'Floating', says: ['I am too heavy for my chair.', 'My feet hurt from all the ground.', 'I want to look down on people.'], side: 'floats away' },
  giant: { name: 'Growing', says: ['Nobody ever sees me.', 'I cannot reach the biscuits.', 'My brother is taller. It must end.'], side: 'is much too big' },
  tiny: { name: 'Shrinking', says: ['My bed is too short.', 'I want to hide from my mother.', 'My coat got smaller, and I did not.'], side: 'is as small as a mouse' },
  upside: { name: 'Hanging', says: ['My cave has no floor.', 'I sleep better on the ceiling.', 'All blood should be in my head.'], side: 'is upside down' },
  clear: { name: 'Fading', says: ['People keep waving at me.', 'I owe somebody money.', 'I want to be see-through for a party.'], side: 'is nearly invisible' },
  spin: { name: 'Spinning', says: ['My life is so slow.', 'I want to dance, but I am lazy.', 'I need to see behind me.'], side: 'cannot stop spinning' },
  glow: { name: 'Glowing', says: ['It is dark in my cellar.', 'I lost my lamp, and my candle.', 'I want to be brilliant for once.'], side: 'shines like a lamp' },
  rainbow: { name: 'Colours', says: ['I look so grey today.', 'My wallpaper is prettier than me.', 'I want to match all my socks.'], side: 'changes colour all the time' },
  shiver: { name: 'Shivering', says: ['It is much too hot in here.', 'I cannot shake my drinks.', 'I sweat like a cheese.'], side: 'is shaking with cold' },
  long: { name: 'Stretching', says: ['My neck is an embarrassment.', 'I never see anything at the theatre.', 'My trousers are too long.'], side: 'is stretched like chewing gum' },
  hair: { name: 'Hair', says: ['My head is cold.', 'My comb is so lonely.', 'The birds slide off my head.'], side: 'has far too much hair' },
  antlers: { name: 'Antlers', says: ['I have nowhere to hang my hat.', 'I want to impress a moose.', 'My neighbour needs a fright.'], side: 'has antlers now' },
  bubbles: { name: 'Bubbles', says: ['I have not washed since spring.', 'My bath is boring.', 'My words need more air.'], side: 'is full of bubbles' },
  flowers: { name: 'Flowers', says: ['Somebody told me that I smell.', 'I forgot a birthday present.', 'Bees do not like me.'], side: 'has flowers on the head' },
  fire: { name: 'Fire', says: ['My soup is always cold.', 'I cannot light my candles.', 'Nobody is afraid of my cough.'], side: 'coughs fire' },
} as const;
export type Effect = keyof typeof EFFECTS;

export const INGREDIENTS = {
  spider: 'Spider', bat: 'Bat', egg: 'Old egg', skull: 'Skull', frog: 'Frog', candle: 'Black candle', cheese: 'Cheese', milk: 'Milk', sock: 'Left sock', snake: 'Snake', crab: 'Crab', dust: 'Dust', jar: 'Pickles', duck: 'Rubber duck',
  rat: 'Rat', sausage: 'Sausage', coffee: 'Cold coffee', chocolate: 'Chocolate', keys: 'Rusty keys', mushroom: 'Mushroom', eyeball: 'Eyeball', feather: 'Feather', flower: 'Moon flower', slime: 'Slime', bone: 'Bone', leaf: 'Itchy leaf',
} as const;
export type Ingredient = keyof typeof INGREDIENTS;

export const DAYS = 3;
/** New ingredients each day. They have the effects that are new on that day. */
export const FRESH = 5;
/** How many effects each customer wants, day by day, and how many of them are new. */
const ORDERS: [size: number, fresh: number][][] = [[[2, 2], [2, 2], [3, 3], [3, 3]], [[2, 2], [3, 2], [3, 3], [4, 3]], [[3, 2], [3, 3], [4, 3], [4, 3]]];
export const CUSTOMERS = ORDERS[0].length;
export const TRIES = 4;

export interface Day {
  ingredients: Ingredient[];
  /** Shown in another order than the ingredients. */
  effects: Effect[];
  orders: Effect[][];
}
export type Secret = Partial<Record<Ingredient, Effect>>;
export interface Shop {
  days: Day[];
  secret: Secret;
}

export interface Brew {
  mix: Ingredient[];
  wants: Effect[];
  /** How many of the wanted effects it has. */
  right: number;
  /** One effect that it has and nobody wanted. */
  side?: Effect;
}

export function newShop(): Shop {
  const ingredients = shuffle(Object.keys(INGREDIENTS) as Ingredient[]);
  const effects = shuffle(Object.keys(EFFECTS) as Effect[]);
  const secret: Secret = {};
  const days = ORDERS.map((sizes, day): Day => {
    const from = day * FRESH;
    const mine = ingredients.slice(from, from + FRESH);
    const fresh = effects.slice(from, from + FRESH);
    mine.forEach((id, i) => (secret[id] = fresh[i]));
    // Goes around, so that each new effect is asked for.
    const round = [...shuffle(fresh), ...shuffle(fresh), ...shuffle(fresh)];
    const orders = sizes.map(([size, count]) => {
      const wants: Effect[] = [];
      while (wants.length < count) wants.push(round.splice(round.findIndex((e) => !wants.includes(e)), 1)[0]);
      return shuffle([...wants, ...shuffle(effects.slice(0, from)).slice(0, size - count)]);
    });
    return { ingredients: mine, effects: shuffle(fresh), orders };
  });
  return { days, secret };
}

export function brew(secret: Secret, mix: Ingredient[], wants: Effect[]): Brew {
  const effects = mix.map((i) => secret[i]!);
  const wrong = effects.filter((e) => !wants.includes(e));
  return { mix, wants, right: effects.length - wrong.length, side: wrong.length ? pick(wrong) : undefined };
}

/** Whether a brew could have gone like this with these effects. */
export function agrees(secret: Secret, { mix, wants, right, side }: Brew) {
  const effects = mix.map((i) => secret[i]!);
  return effects.filter((e) => wants.includes(e)).length === right && (!side || effects.includes(side));
}

function orderings<T>(items: T[]): T[][] {
  return items.length < 2 ? [items] : items.flatMap((x, i) => orderings([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest]));
}

/** All that the ingredients could be after these brews, day by day, so that there are never too many to check. */
export function possible(days: Day[], log: Brew[]): Secret[] {
  let all: Secret[] = [{}];
  days.forEach(({ ingredients, effects }, d) => {
    const known = new Set(days.slice(0, d + 1).flatMap((x) => x.ingredients));
    const useful = log.filter((b) => b.mix.every((i) => known.has(i)));
    all = all.flatMap((old) => orderings(effects).map((order): Secret => ({ ...old, ...Object.fromEntries(ingredients.map((id, i) => [id, order[i]])) })))
      .filter((secret) => useful.every((b) => agrees(secret, b)));
  });
  return all;
}

/** The mix that would be right most often, as far as anybody can know. */
export function bestMix(options: Secret[], wants: Effect[]): Ingredient[] {
  const counts = new Map<string, number>();
  for (const secret of shuffle(options)) {
    const mix = (Object.keys(secret) as Ingredient[]).filter((i) => wants.includes(secret[i]!)).sort().join();
    counts.set(mix, (counts.get(mix) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0][0].split(',') as Ingredient[];
}

/** What a customer pays: less after every try that went wrong. */
export const priceOf = (size: number, tries: number) => size * 5 * (TRIES - tries);
