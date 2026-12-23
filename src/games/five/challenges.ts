import { shuffle } from '../../server/random.ts';
import { LOOK_COUNT } from '../../shared/protocol.ts';
import type { Challenge, Way } from './view.ts';

const roll = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
const any = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];
const some = <T>(items: readonly T[], n: number) => shuffle([...items]).slice(0, n);

type Made = Omit<Challenge, 'id' | 'way' | 'text' | 'pace' | 'seed'> & { text?: string };

interface Kind {
  way: Way;
  texts: string[];
  pace?: number;
  /** Not in the first rounds. */
  hard?: boolean;
  make?(level: number): Made;
}

/** Puts the right answers among the wrong ones, in a random order. */
function mixed(right: string[], wrong: string[], extra: Partial<Made> = {}): Made {
  const all = shuffle([...right.map((text, i) => ({ text, i })), ...wrong.map((text) => ({ text, i: -1 }))]);
  return { items: all.map((a) => a.text), right: right.map((_, i) => all.findIndex((a) => a.i === i)), ...extra };
}

const grid = (level: number) => (level < 2 ? 6 : level < 4 ? 9 : 12);
const COLOURS = ['red', 'blue', 'green', 'yellow', 'pink'];
const FOOD = ['Cheese', 'Pizza', 'Bread', 'Apple', 'Soup', 'Rice', 'Carrot', 'Cake', 'Egg', 'Banana', 'Pasta', 'Honey'];
const ANIMALS = ['Horse', 'Tiger', 'Snail', 'Whale', 'Goat', 'Duck', 'Frog', 'Camel', 'Bear', 'Wolf', 'Crab', 'Mouse'];
const THINGS = ['Chair', 'Lamp', 'Spoon', 'Brick', 'Sock', 'Door', 'Ladder', 'Bucket', 'Clock', 'Pencil', 'Bell', 'Carpet'];
const OPPOSITES = [
  ['Hot', 'Cold'], ['Big', 'Small'], ['Fast', 'Slow'], ['Day', 'Night'], ['Wet', 'Dry'], ['Open', 'Closed'], ['Loud', 'Quiet'],
  ['Full', 'Empty'], ['Old', 'New'], ['Up', 'Down'], ['Happy', 'Sad'], ['Heavy', 'Light'], ['Win', 'Lose'], ['Push', 'Pull'],
];
const LOOKALIKES = [['O', 'Q'], ['E', 'F'], ['M', 'N'], ['6', '9'], ['P', 'R'], ['V', 'Y'], ['C', 'G'], ['3', '8'], ['b', 'd'], ['1', '7']];
const WORDS = ['CAT', 'SUN', 'DOG', 'HAT', 'BEE', 'PIG', 'JAM', 'OWL', 'BOX', 'FOX', 'ANT', 'CUP', 'TEA', 'EGG'];
const looks = (n: number) => some(Array.from({ length: LOOK_COUNT }, (_, i) => i), n);

const KINDS: Record<string, Kind> = {
  target: { way: 'target', texts: ['Hit the target!', 'Get the target!', 'Poke the target!'], make: (level) => ({ n: 3 + Math.min(2, level >> 1) }) },
  dodge: { way: 'dodge', texts: ['Do not touch!', 'Hands off!', 'Touch nothing!'] },
  swipe: {
    way: 'swipe', pace: 0.8, texts: [],
    make: () => {
      const direction = any(['left', 'right', 'up', 'down'] as const);
      return { direction, text: `Swipe ${direction}!` };
    },
  },
  hold: { way: 'hold', texts: ['Press and hold!', 'Hold it down!', 'Press, and do not let go!'], make: () => ({ n: 1.6 }) },
  mash: { way: 'mash', texts: ['Pump it up!', 'Tap like mad!', 'More air! Tap!'], make: (level) => ({ n: 10 + level * 2 }) },
  catch: { way: 'catch', texts: ['Catch the cake!', 'Save the cake!', 'Do not drop the cake!'] },
  wait: { way: 'wait', texts: ['Wait for green!', 'Tap only on green!', 'Green means tap!'], make: () => ({ n: 0.3 + Math.random() * 0.35 }) },
  rub: { way: 'rub', texts: ['Clean the window!', 'Wipe it clean!', 'Scrub it!'] },
  slide: { way: 'slide', texts: ['Lock the door!', 'Slide it shut!', 'Close the bolt!'] },
  stop: { way: 'stop', hard: true, texts: ['Stop in the middle!', 'Stop it on yellow!', 'Hit the yellow part!'] },
  steer: { way: 'steer', hard: true, texts: ['Stay on the road!', 'Do not crash!', 'Dodge the rocks!'] },
  colour: {
    way: 'pick', texts: [],
    make: () => {
      const [right, ...wrong] = some(COLOURS, 4);
      return mixed([`ink:${right}:`], wrong.map((c) => `ink:${c}:`), { text: `Tap ${right}!` });
    },
  },
  ink: {
    way: 'pick', hard: true, pace: 1.15, texts: ['Which word is in its own colour?', 'Find the word with the right colour!', 'Only one word has its own colour!'],
    make: () => {
      const [right, ...wrong] = some(COLOURS, 4);
      return mixed([`word:${right}:${right}`], wrong.map((c, i) => `word:${c}:${wrong[(i + 1) % wrong.length]}`));
    },
  },
  odd: {
    way: 'pick', texts: ['Find the odd one out!', 'One is different!', 'Who does not belong?'],
    make: (level) => {
      const [same, other] = looks(2);
      return mixed([`face:${other}`], Array(grid(level) - 1).fill(`face:${same}`));
    },
  },
  sad: {
    way: 'pick', texts: ['Find the sad one!', 'Tap the sad face!', 'Somebody is sad. Who?'],
    make: (level) => {
      const [sad, ...happy] = looks(grid(level));
      return mixed([`sad:${sad}`], happy.map((i) => `face:${i}`));
    },
  },
  lookalike: {
    way: 'pick', texts: ['Which sign is different?', 'Find the different sign!', 'One of these is wrong!'],
    make: (level) => {
      const [a, b] = shuffle([...any(LOOKALIKES)]);
      return mixed([a], Array(Math.min(12, grid(level) + 3) - 1).fill(b));
    },
  },
  sum: {
    way: 'pick', texts: ['Do the maths!', 'Quick, the answer!', 'Count fast!'],
    make: (level) => {
      const [a, b] = level < 2 ? [roll(1, 5), roll(1, 5)] : [roll(4, 12), roll(3, 9)];
      const plus = Math.random() < 0.6 || a <= b;
      const sum = plus ? a + b : a - b;
      const wrong = some([sum - 2, sum - 1, sum + 1, sum + 2, sum + 3].filter((n) => n >= 0), 3);
      return mixed([String(sum)], wrong.map(String), { puzzle: `${a} ${plus ? '+' : '-'} ${b}` });
    },
  },
  order: {
    way: 'pick', texts: ['Count up! Start with the lowest!', 'From low to high!', 'Tap them in order!'], pace: 1.1,
    make: (level) => {
      const numbers = some(Array.from({ length: level < 2 ? 9 : 40 }, (_, i) => i + 1), level < 3 ? 4 : 5).sort((a, b) => a - b);
      return mixed(numbers.map(String), [], { ordered: true });
    },
  },
  biggest: {
    way: 'pick', texts: ['Tap the biggest number!', 'The biggest number!', 'Which number is the biggest?'],
    make: (level) => {
      const [top, ...rest] = some(Array.from({ length: level < 2 ? 20 : 90 }, (_, i) => i + 10), 6).sort((a, b) => b - a);
      return mixed([String(top)], rest.map(String));
    },
  },
  smallest: {
    way: 'pick', texts: ['Tap the smallest number!', 'The smallest number!', 'Which number is the smallest?'],
    make: (level) => {
      const [low, ...rest] = some(Array.from({ length: level < 2 ? 20 : 90 }, (_, i) => i + 10), 6).sort((a, b) => a - b);
      return mixed([String(low)], rest.map(String));
    },
  },
  sheep: {
    way: 'pick', texts: ['How many sheep?', 'Count the sheep!', 'How many sheep are there?'], pace: 1.1,
    make: (level) => {
      const n = roll(4, level < 2 ? 7 : 11);
      return mixed([String(n)], some([n - 2, n - 1, n + 1, n + 2], 3).map(String), { puzzle: `sheep:${n}` });
    },
  },
  balloons: {
    way: 'pick', texts: ['Pop them all!', 'Pop every balloon!', 'No balloon may live!'],
    make: (level) => mixed(Array(Math.min(8, 5 + level)).fill('art:balloon'), [], { moving: true }),
  },
  bees: {
    way: 'pick', texts: ['Swat the flies, not the bee!', 'Only the flies! Not the bee!', 'Flies, yes. Bee, no!'],
    make: (level) => mixed(Array(3 + Math.min(2, level >> 1)).fill('art:fly'), ['art:bee'], { moving: true }),
  },
  chicks: {
    way: 'pick', texts: ['Wake them all up!', 'Tap everybody who is asleep!', 'Wake up the sleepers!'],
    make: (level) => mixed(Array(3 + Math.min(2, level >> 1)).fill('art:asleep'), Array(3).fill('art:awake')),
  },
  letter: {
    way: 'pick', texts: [],
    make: () => {
      const [right, ...wrong] = some([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], 12);
      return mixed([right], wrong, { text: `Find the letter ${right}!` });
    },
  },
  spell: {
    way: 'pick', texts: ['Spell the word!', 'Tap the letters in order!', 'Write this word!'], pace: 1.15,
    make: () => {
      const word = any(WORDS);
      const wrong = some([...'KLMNRSVWZ'].filter((c) => !word.includes(c)), 3);
      // A letter that comes twice is two items, and either of them counts.
      return mixed([...word], wrong, { ordered: true, puzzle: word });
    },
  },
  food: {
    way: 'pick', texts: ['Tap the food!', 'Which one can you eat?', 'Only one of these is food!'],
    make: () => mixed([any(FOOD)], some(THINGS, 5)),
  },
  animal: {
    way: 'pick', texts: ['Tap the animal!', 'Which one is an animal?', 'Find the animal!'],
    make: () => mixed([any(ANIMALS)], some(THINGS, 3).concat(some(FOOD, 2))),
  },
  noanimal: {
    way: 'pick', texts: ['Which one is not an animal?', 'Tap the one that is not an animal!', 'No animals, please!'], hard: true,
    make: () => mixed([any(THINGS)], some(ANIMALS, 5)),
  },
  opposite: {
    way: 'pick', texts: ['Tap the opposite!', 'The opposite, please!', 'What is the opposite?'],
    make: () => {
      const [[a, b], ...rest] = some(OPPOSITES, 3);
      const turned = Math.random() < 0.5;
      return mixed([turned ? a : b], [turned ? b : a, ...rest.map((r) => any(r))], { puzzle: turned ? b : a });
    },
  },
  pair: {
    way: 'pick', texts: ['Find the two twins!', 'Two are the same!', 'Tap both twins!'],
    make: () => {
      const [twin, ...others] = looks(5);
      return mixed([`face:${twin}`, `face:${twin}`], others.map((i) => `face:${i}`));
    },
  },
  memory: {
    way: 'pick', hard: true, texts: ['Remember this one!', 'Keep this face in mind!', 'Look, and do not forget!'], pace: 1.2,
    make: (level) => {
      const [right, ...wrong] = looks(level < 4 ? 6 : 9);
      return mixed([`face:${right}`], wrong.map((i) => `face:${i}`), { peek: `face:${right}` });
    },
  },
};

export const KIND_IDS = Object.keys(KINDS);
export const isHard = (id: string) => Boolean(KINDS[id].hard);

/** Everything that Norbert can shout, to record it before the game. */
export const SHOUTS = [
  ...Object.values(KINDS).flatMap((k) => k.texts),
  ...['left', 'right', 'up', 'down'].map((d) => `Swipe ${d}!`),
  ...COLOURS.map((c) => `Tap ${c}!`),
  ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => `Find the letter ${c}!`),
];

export function makeChallenge(id: string, level: number): Challenge {
  const { way, texts, pace = 1, make } = KINDS[id];
  return { id, way, text: any(texts), pace, seed: Math.random(), ...make?.(level) } as Challenge;
}
