export const TAGS = ['food', 'animal', 'noisy', 'spooky', 'shiny', 'old', 'rubbish'] as const;
export type Tag = (typeof TAGS)[number];
type Who = Tag | 'any';
export type Spot = 'corner' | 'top' | 'bottom' | 'middle';

/** What an object does besides being worth something. "Near" is always above, below, left or right. */
export type Rule =
  | [kind: 'per', who: Who | 'empty', coins: number]
  | [kind: 'give', who: Who, coins: number]
  | [kind: 'double', who: Who]
  | [kind: 'all', who: Tag, coins: number]
  | [kind: 'alone', coins: number]
  | [kind: 'at', where: Spot, coins: number]
  | [kind: 'grow', coins: number, most: number]
  | [kind: 'fade', coins: number]
  | [kind: 'eats', who: Tag, coins: number]
  | [kind: 'becomes', days: number, id: string]
  | [kind: 'days', every: number, coins: number]
  | [kind: 'luck', oneIn: number, coins: number]
  | [kind: 'copy'];

export interface Thing {
  /** Also its drawing. */
  id: string;
  name: string;
  worth: number;
  tags: Tag[];
  rules: Rule[];
  /** 0 comes from the first week, 2 only later. */
  rare: 0 | 1 | 2;
  /** Only comes out of something else. */
  hidden?: boolean;
}

const t = (rare: Thing['rare'], id: string, name: string, worth: number, tags: string, ...rules: Rule[]): Thing =>
  ({ id, name, worth, rare, rules, tags: tags.split(' ').filter(Boolean) as Tag[] });

export const THINGS: Thing[] = [
  // Food
  t(0, 'donut', 'Yesterday\'s doughnut', 2, 'food', ['per', 'food', 1]),
  t(0, 'sandwich', 'Brave sandwich', 3, 'food'),
  t(0, 'milk', 'Milk from March', 5, 'food', ['fade', 1]),
  t(0, 'sausage', 'Lucky sausage', 2, 'food', ['per', 'animal', 2]),
  t(0, 'egg', 'Warm egg', 1, 'food', ['becomes', 4, 'dragon']),
  t(1, 'coffee', 'Very strong coffee', 1, 'food', ['give', 'any', 1]),
  t(0, 'bowl', 'Wax fruit', 2, 'food old', ['per', 'old', 2]),
  t(1, 'cake', 'Wedding cake', 4, 'food', ['alone', 6]),
  t(1, 'chocolate', 'Chocolate', 2, 'food', ['all', 'food', 1]),
  t(1, 'soup', 'Soup of the day', 3, 'food', ['grow', 1, 10]),
  t(2, 'candles', 'Birthday cake', 2, 'food', ['days', 4, 24]),
  t(0, 'cheese', 'Cheese with eyes', 2, 'food animal', ['give', 'animal', 1]),
  // Animals
  t(0, 'goose', 'Angry goose', 4, 'animal noisy', ['give', 'animal', -1]),
  t(0, 'rat', 'Office rat', 2, 'animal', ['eats', 'food', 3]),
  t(1, 'crab', 'Crab', 3, 'animal', ['at', 'bottom', 4]),
  t(1, 'parrot', 'Rude parrot', 1, 'animal noisy', ['copy']),
  t(1, 'monkey', 'Accountant monkey', 2, 'animal', ['give', 'food', 3]),
  t(0, 'frog', 'Royal frog', 2, 'animal', ['luck', 4, 10]),
  t(1, 'goat', 'Goat', 2, 'animal', ['eats', 'rubbish', 5]),
  t(2, 'crocodile', 'Crocodile', 3, 'animal', ['eats', 'animal', 8]),
  t(1, 'snake', 'Long snake', 2, 'animal', ['per', 'empty', 2]),
  t(2, 'dino', 'Dinosaur, some of it', 4, 'animal old', ['all', 'old', 2]),
  t(0, 'duck', 'Rubber duck', 3, 'animal', ['at', 'middle', 2]),
  t(2, 'dragon', 'Small dragon', 12, 'animal shiny', ['per', 'shiny', 3]),
  // Noisy
  t(0, 'bell', 'Bell', 2, 'noisy shiny', ['per', 'noisy', 2]),
  t(1, 'radio', 'Radio with one song', 2, 'noisy', ['give', 'noisy', 2]),
  t(0, 'phone', 'Phone that never stops', 1, 'noisy old', ['luck', 2, 5]),
  t(1, 'gramophone', 'Gramophone', 2, 'noisy old', ['give', 'old', 2]),
  t(2, 'piano', 'Tiny grand piano', 5, 'noisy old', ['double', 'noisy']),
  t(0, 'whistle', 'Referee whistle', 3, 'noisy', ['give', 'animal', 1]),
  t(1, 'clock', 'Clock, almost right', 1, 'noisy old', ['days', 2, 7]),
  // Spooky
  t(0, 'ghost', 'Shy ghost', 2, 'spooky', ['alone', 5]),
  t(0, 'skull', 'Friendly skull', 2, 'spooky old', ['per', 'spooky', 2]),
  t(1, 'spider', 'Knitting spider', 2, 'spooky animal', ['at', 'corner', 5]),
  t(1, 'bat', 'Bat', 2, 'spooky animal', ['at', 'top', 4]),
  t(1, 'mummy', 'Pocket mummy', 2, 'spooky old', ['grow', 1, 12]),
  t(2, 'cauldron', 'Cauldron', 3, 'spooky', ['double', 'spooky']),
  t(1, 'candle', 'Black candle', 1, 'spooky', ['give', 'spooky', 3]),
  t(2, 'shadow', 'Somebody\'s shadow', 1, 'spooky', ['copy']),
  t(0, 'bones', 'Dancing bones', 3, 'spooky', ['give', 'noisy', 1]),
  t(2, 'kraken', 'Bath kraken', 6, 'spooky animal', ['eats', 'food', 6]),
  // Shiny
  t(0, 'keys', 'Keys to something', 2, 'shiny', ['per', 'shiny', 2]),
  t(0, 'trophy', 'Third prize', 3, 'shiny', ['at', 'top', 2]),
  t(1, 'mirror', 'Flattering mirror', 1, 'shiny', ['copy']),
  t(2, 'idol', 'Golden idol', 7, 'shiny old', ['give', 'any', -1]),
  t(1, 'pan', 'Frying pan', 2, 'shiny', ['give', 'food', 2]),
  t(1, 'ring', 'Swimming ring', 3, '', ['per', 'empty', 1]),
  t(0, 'spoon', 'Bent spoon', 1, 'shiny', ['per', 'food', 2]),
  t(2, 'armour', 'Suit of armour', 4, 'shiny old', ['all', 'shiny', 2]),
  t(1, 'rocket', 'Toy rocket', 2, 'shiny', ['grow', 2, 16]),
  // Old
  t(0, 'vase', 'Vase, glued', 3, 'old', ['give', 'noisy', -1]),
  t(0, 'books', 'Unread books', 2, 'old', ['per', 'old', 1]),
  t(1, 'teapot', 'Grumpy teapot', 2, 'old', ['give', 'food', 1], ['give', 'old', 1]),
  t(1, 'globe', 'Globe without Belgium', 2, 'old', ['at', 'middle', 5]),
  t(2, 'chest', 'Pirate chest', 1, 'old shiny', ['grow', 3, 22]),
  t(0, 'hat', 'Magic hat', 2, 'old', ['becomes', 3, 'rabbit']),
  t(1, 'statue', 'Statue without arms', 6, 'old', ['give', 'old', -1]),
  t(2, 'planet', 'Spare planet', 10, '', ['per', 'any', -1]),
  // Rubbish, which is worse than it looks, except for the ones who like it
  t(0, 'sock', 'Left sock', 4, 'rubbish', ['give', 'any', -1]),
  t(0, 'dust', 'Ball of dust', 1, 'rubbish', ['grow', 1, 6]),
  t(0, 'bin', 'Bin', 1, 'rubbish', ['per', 'rubbish', 4]),
  t(1, 'mop', 'Angry mop', 2, '', ['eats', 'rubbish', 6]),
  t(1, 'jar', 'Unknown pickles', 2, 'rubbish food', ['luck', 3, 9]),
  t(1, 'newspaper', 'Old newspaper', 3, 'rubbish old', ['all', 'rubbish', 2]),
  t(2, 'vacuum', 'Vacuum cleaner', 3, 'noisy', ['all', 'rubbish', 3]),
  { ...t(1, 'rabbit', 'Surprised rabbit', 7, 'animal', ['give', 'animal', 2]), hidden: true },
];

const BY_ID = new Map(THINGS.map((x) => [x.id, x]));
export const thing = (id: string) => BY_ID.get(id)!;

const near = (who: Who | 'empty') => (who === 'any' ? 'object' : who === 'empty' ? 'empty place' : who === 'rubbish' ? 'piece of rubbish' : who === 'animal' || who === 'food' ? who : `${who} thing`);
const PLACES: Record<Spot, string> = { corner: 'in a corner', top: 'in the top row', bottom: 'in the bottom row', middle: 'in the 4 middle places' };
const signed = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);
const every = (days: number) => (days === 2 ? 'Every second day' : `Every ${days} days`);

/** The rule in words, so that it always says what really happens. */
export function say(rule: Rule): string {
  switch (rule[0]) {
    case 'per': return `${signed(rule[2])} for each ${near(rule[1])} next to it`;
    case 'give': return `${signed(rule[2])} to each ${near(rule[1])} next to it`;
    case 'double': return `Each ${near(rule[1])} next to it earns double`;
    case 'all': return `${signed(rule[2])} for each other ${near(rule[1])} in the machine`;
    case 'alone': return `${signed(rule[1])} with nothing next to it`;
    case 'at': return `${signed(rule[2])} ${PLACES[rule[1]]}`;
    case 'grow': return `Worth ${signed(rule[1])} more each day, up to ${rule[2]}`;
    case 'fade': return `Worth ${rule[1]} less each day, until it is gone`;
    case 'eats': return `Eats one ${near(rule[1])} next to it each day, and is worth ${rule[2]} more after that`;
    case 'becomes': return `After ${rule[1]} days, something comes out`;
    case 'days': return `${every(rule[1])}: ${signed(rule[2])}`;
    case 'luck': return `One day in ${rule[1]}, by luck: ${signed(rule[2])}`;
    case 'copy': return 'Also earns what its best neighbour is worth';
  }
}
export const describe = ({ rules }: Thing) => rules.map(say).join('. ');
