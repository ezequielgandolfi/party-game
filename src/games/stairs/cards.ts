export interface Effect {
  /** Damage of each hit, and how many hits. */
  hit?: number;
  times?: number;
  /** As much damage as the player has cover. */
  bash?: true;
  /** More damage for each other card in the hand. */
  crowd?: number;
  cover?: number;
  shame?: number;
  /** Doubles the shame. */
  again?: true;
  wobbly?: number;
  tired?: number;
  grumpy?: number;
  prickly?: number;
  draw?: number;
  energy?: number;
  heal?: number;
  /** What it costs the player in health. */
  hurt?: number;
  /** Gone for the rest of the fight. */
  once?: true;
}
export interface Card extends Effect {
  name: string;
  cost: number;
}

const card = (name: string, cost: number, effect: Effect): Card => ({ name, cost, ...effect });
export const CARDS: Record<string, Card> = {
  poke: card('Umbrella Poke', 1, { hit: 6 }),
  coat: card('Thick Coat', 1, { cover: 5 }),
  remark: card('Rude Remark', 1, { hit: 4, wobbly: 2 }),
  slipper: card('Thrown Slipper', 0, { hit: 4 }),
  pan: card('Frying Pan', 2, { hit: 15 }),
  pigeons: card('Three Pigeons', 1, { hit: 3, times: 3 }),
  doormat: card('Pulled Doormat', 1, { hit: 7, wobbly: 1 }),
  cushions: card('Cushion Fort', 2, { cover: 14 }),
  photos: card('Baby Photos', 1, { shame: 5 }),
  gossip: card('Gossip', 0, { shame: 2 }),
  trombone: card('Bad Trombone', 1, { hit: 5, tired: 2 }),
  mop: card('Wet Mop', 1, { hit: 5, cover: 5 }),
  coffee: card('Strong Coffee', 0, { energy: 2, once: true }),
  list: card('Shopping List', 1, { draw: 3 }),
  gum: card('Old Chewing Gum', 1, { cover: 6, tired: 1 }),
  cactus: card('Friendly Cactus', 1, { cover: 4, prickly: 3 }),
  ladder: card('Folding Ladder', 1, { cover: 6, draw: 1 }),
  poem: card('Very Long Poem', 2, { shame: 9 }),
  piano: card('Small Piano', 3, { hit: 28 }),
  yodel: card('Loud Yodel', 1, { grumpy: 2, once: true }),
  alarm: card('Alarm Clock', 1, { hit: 7, draw: 1 }),
  sandwich: card('Egg Sandwich', 1, { heal: 6, once: true }),
  mirror: card('Heavy Mirror', 1, { bash: true }),
  speech: card('Wedding Speech', 1, { again: true, once: true }),
  bees: card('Jar of Bees', 2, { hit: 4, times: 4 }),
  trolley: card('Loose Trolley', 1, { hit: 13, hurt: 3 }),
  nap: card('Power Nap', 1, { cover: 8, heal: 2, once: true }),
  keys: card('Bunch of Keys', 0, { cover: 3, draw: 1 }),
  lamp: card('Standing Lamp', 1, { hit: 9 }),
  letter: card('Angry Letter', 1, { wobbly: 2, tired: 2 }),
  blanket: card('Heavy Blanket', 2, { cover: 11, tired: 2 }),
  boots: card('Big Boots', 2, { hit: 10, cover: 8 }),
  karaoke: card('Karaoke', 1, { hit: 4, shame: 4 }),
  diet: card('Strict Diet', 2, { grumpy: 4, once: true }),
  vacuum: card('Vacuum Cleaner', 1, { hit: 4, crowd: 2 }),
  balloon: card('Water Balloon', 0, { hit: 2, wobbly: 1 }),
  board: card('Ironing Board', 1, { cover: 8 }),
  pillow: card('Scream in a Pillow', 0, { grumpy: 1, hurt: 2 }),
  grandma: card('Call Grandma', 3, { hit: 14, cover: 14, heal: 4, once: true }),
  diary: card('Secret Diary', 1, { shame: 3, draw: 1 }),
};
/** Only the enemies hand these out. They fill up the hand. */
export const LEAFLET = 'leaflet';
export const START = ['poke', 'poke', 'poke', 'poke', 'poke', 'coat', 'coat', 'coat', 'coat', 'remark'];
export const REWARDS = Object.keys(CARDS).filter((id) => !START.includes(id));

export const isBetter = (id: string) => id.endsWith('+');
export const kindOf = (id: string) => id.replace('+', '');

/** What a practised card is like: the numbers grow, or it gets cheaper. */
function improve(base: Card): Card {
  const better = { ...base, name: `${base.name}+` };
  const grow = (key: 'hit' | 'cover' | 'shame' | 'heal' | 'draw' | 'grumpy' | 'energy', by: number) => {
    if (base[key]) better[key] = base[key]! + by;
  };
  if (base.hit || base.cover || base.shame || base.heal) {
    grow('hit', base.times ? 1 : base.hit! >= 13 ? 5 : 3);
    grow('cover', base.cover! >= 10 ? 4 : 3);
    grow('shame', base.shame! >= 9 ? 4 : 2);
    grow('heal', 2);
  } else if (base.cost) better.cost = base.cost - 1;
  else {
    grow('grumpy', 1);
    grow('energy', 1);
  }
  return better;
}
const BETTER: Record<string, Card> = Object.fromEntries(Object.entries(CARDS).map(([id, c]) => [`${id}+`, improve(c)]));
export const cardOf = (id: string): Card | undefined => CARDS[id] ?? BETTER[id];
export const nameOfCard = (id: string) => cardOf(id)?.name ?? 'Pizza Leaflet';

/** What a card says. With the numbers of the fight, it shows what really happens. */
export function describe(id: string, damage: (hit: number) => number = (n) => n, others = 0): string {
  const c = cardOf(id);
  if (!c) return 'It does nothing at all';
  const parts = [
    c.hit && `${damage(c.hit + (c.crowd ?? 0) * others)}${c.times ? ` × ${c.times}` : ''} damage`,
    c.crowd && `+${c.crowd} per other card`,
    c.bash && 'damage equal to your cover',
    c.cover && `${c.cover} cover`,
    c.shame && `${c.shame} shame`,
    c.again && 'doubles the shame',
    c.wobbly && `${c.wobbly} wobbly`,
    c.tired && `${c.tired} tired`,
    c.grumpy && `${c.grumpy} grumpy`,
    c.prickly && `${c.prickly} prickly`,
    c.draw && `draw ${c.draw}`,
    c.energy && `${c.energy} energy`,
    c.heal && `heal ${c.heal}`,
    c.hurt && `lose ${c.hurt} health`,
    c.once && 'once per fight',
  ];
  const text = parts.filter(Boolean).join(', ');
  return text[0].toUpperCase() + text.slice(1);
}

/** Decides its colour. */
export function styleOf(id: string): 'attack' | 'cover' | 'shame' | 'trick' | 'junk' {
  const c = cardOf(id);
  if (!c) return 'junk';
  if (c.shame || c.again) return 'shame';
  if (c.hit || c.bash) return 'attack';
  return c.cover ? 'cover' : 'trick';
}

export interface Item {
  name: string;
  text: string;
}
export const ITEMS: Record<string, Item> = {
  thermos: { name: 'Thermos', text: '1 more energy on the first turn' },
  socks: { name: "Grandpa's Socks", text: '7 cover at the start of a fight' },
  whistle: { name: 'Referee Whistle', text: 'Enemies start 2 wobbly' },
  badge: { name: 'Fake Badge', text: 'You start each fight 1 grumpy' },
  snack: { name: 'Bag of Nuts', text: 'Heal 4 after each fight' },
  album: { name: 'Photo Album', text: 'Enemies start with 4 shame' },
  bag: { name: 'Shopping Bag', text: 'Draw 2 more on the first turn' },
  doorstop: { name: 'Hedgehog', text: 'You start each fight 3 prickly' },
  helmet: { name: 'Bicycle Helmet', text: '1 less damage from every hit' },
  vitamins: { name: 'Vitamins', text: '12 more health, right now' },
  scarf: { name: 'Endless Scarf', text: '2 cover on every turn' },
  duck: { name: 'Rubber Duck', text: 'Your third attack in a turn does 6 more' },
};
