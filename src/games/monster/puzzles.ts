import { pick, shuffle } from '../../server/random.ts';

export interface Puzzle {
  text: string;
  options: string[];
  right: string;
}

const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

const GROUPS: Record<string, string[]> = {
  'an animal': ['Dog', 'Horse', 'Tiger', 'Rabbit', 'Goat', 'Snake', 'Whale', 'Camel', 'Hippo', 'Mouse', 'Zebra', 'Parrot'],
  food: ['Pizza', 'Cheese', 'Bread', 'Carrot', 'Soup', 'Rice', 'Cake', 'Butter', 'Sausage', 'Pancake', 'Noodles', 'Yogurt'],
  'a colour': ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Pink', 'Grey', 'Brown'],
  'a vehicle': ['Bus', 'Train', 'Bicycle', 'Lorry', 'Tram', 'Tractor', 'Helicopter', 'Scooter', 'Submarine', 'Taxi'],
  furniture: ['Chair', 'Sofa', 'Bed', 'Wardrobe', 'Desk', 'Shelf', 'Stool', 'Cupboard'],
  clothes: ['Hat', 'Sock', 'Shirt', 'Scarf', 'Glove', 'Coat', 'Jumper', 'Trousers', 'Shoe', 'Belt'],
  'a body part': ['Elbow', 'Knee', 'Nose', 'Thumb', 'Ear', 'Shoulder', 'Ankle', 'Chin'],
  'an instrument': ['Piano', 'Drum', 'Violin', 'Trumpet', 'Flute', 'Guitar', 'Harp', 'Banjo'],
};
const WORDS = Object.values(GROUPS).flat();

/** Two wrong numbers close to the right one. */
function numbers(right: number, spread: number) {
  const near = Array.from({ length: spread * 2 + 1 }, (_, i) => right - spread + i).filter((n) => n !== right && n >= 0);
  return shuffle([right, ...shuffle(near).slice(0, 2)]).map(String);
}

const number = (text: string, right: number, spread: number): Puzzle => ({ text, options: numbers(right, spread), right: String(right) });

const MAKERS: ((junior: boolean) => Puzzle)[] = [
  (junior) => {
    const [a, b] = junior ? [between(2, 9), between(1, 9)] : [between(13, 58), between(14, 39)];
    return number(`${a} + ${b}`, a + b, junior ? 2 : 3);
  },
  (junior) => {
    const a = junior ? between(6, 14) : between(41, 95);
    const b = junior ? between(1, 5) : between(13, 38);
    return number(`${a} - ${b}`, a - b, junior ? 2 : 3);
  },
  (junior) => {
    const [a, b] = junior ? [2, between(2, 9)] : [between(3, 9), between(6, 12)];
    return number(`${a} x ${b}`, a * b, junior ? 2 : 4);
  },
  (junior) => {
    const count = junior ? between(4, 8) : between(9, 14);
    return number(`How many? ${Array(count).fill('●').join(' ')}`, count, 2);
  },
  (junior) => {
    const [start, step] = junior ? [between(1, 6), between(1, 3)] : [between(3, 30), between(4, 9)];
    const row = [0, 1, 2].map((i) => start + step * i);
    return number(`What comes next? ${row.join(', ')}...`, start + step * 3, 3);
  },
  (junior) => {
    const from = junior ? 10 : 1000;
    const all = new Set<number>();
    while (all.size < 3) all.add(between(from, from * 10 - 1));
    return { text: 'Which is the largest?', options: [...all].map(String), right: String(Math.max(...all)) };
  },
  () => {
    const [home, away] = shuffle(Object.keys(GROUPS));
    const right = pick(GROUPS[away]);
    return { text: `Which one is not ${home}?`, options: shuffle([right, ...shuffle(GROUPS[home]).slice(0, 2)]), right };
  },
  (junior) => {
    const right = pick(WORDS);
    const letter = right[0];
    if (junior) {
      return { text: `Which one starts with ${letter}?`, options: shuffle([right, ...shuffle(WORDS.filter((w) => w[0] !== letter)).slice(0, 2)]), right };
    }
    const backwards = [...right.toUpperCase()].reverse().join('');
    const distance = (word: string) => Math.abs(word.length - right.length);
    const wrong = shuffle(WORDS.filter((w) => w !== right)).sort((a, b) => distance(a) - distance(b)).slice(0, 2);
    return { text: `Read it backwards: ${backwards}`, options: shuffle([right, ...wrong]), right };
  },
];

/** Endless, so the final chase never repeats. `avoid` is the previous text. */
export function makePuzzle(junior: boolean, avoid = ''): Puzzle {
  for (;;) {
    const puzzle = pick(MAKERS)(junior);
    if (puzzle.text !== avoid) return puzzle;
  }
}
