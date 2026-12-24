/** How many suspects and how many things to find out about each of them. */
export const CASES = [{ suspects: 3, kinds: 2 }, { suspects: 4, kinds: 2 }, { suspects: 4, kinds: 3 }, { suspects: 5, kinds: 3 }, { suspects: 5, kinds: 3 }];
export const CULPRIT_POINTS = 100;
export const NOTE_POINTS = 10;
export const HINT_POINTS = 20;
/** Wrong accusations until the culprit gets away. */
export const CHANCES = 2;

export const SUSPECTS = [
  'Aunt Mildred', 'Colonel Crumb', 'Cousin Keith', 'Doctor Drizzle', 'Granny Pepper', 'Lord Soggy', 'Miss Twig', 'Chef Blot',
  'Captain Noodle', 'Professor Moth', 'Madame Fig', 'Uncle Boris',
];

export interface Kind {
  id: 'place' | 'thing' | 'stain';
  title: string;
  /** Completes "Aunt Mildred ..." and "Whoever ...". */
  yes(name: string): string;
  no(name: string): string;
  /** For the second half of "had the spoon or ...". */
  or(name: string): string;
  /** What the police found next to the empty plate. */
  evidence(name: string): string;
  names: string[];
}

const article = (word: string) => (/^[aeiou]/.test(word) ? 'an' : 'a');

export const KINDS: Kind[] = [
  {
    id: 'place', title: 'Where', yes: (n) => `was in the ${n}`, no: (n) => `was not in the ${n}`, or: (n) => `in the ${n}`, evidence: (n) => `The empty plate was in the ${n}.`,
    names: ['attic', 'library', 'kitchen', 'garden', 'cellar', 'bath', 'garage', 'ballroom'],
  },
  {
    id: 'thing', title: 'With', yes: (n) => `had the ${n}`, no: (n) => `did not have the ${n}`, or: (n) => `the ${n}`, evidence: (n) => `The ${n} was next to the empty plate.`,
    names: ['trumpet', 'spoon', 'umbrella', 'candle', 'pillow', 'duck', 'clock', 'plant'],
  },
  {
    id: 'stain', title: 'Stain', yes: (n) => `had ${article(n)} ${n} stain`, no: (n) => `had no ${n} stain`, or: (n) => `${article(n)} ${n} one`, evidence: (n) => `There was ${n} all over the empty plate.`,
    names: ['mustard', 'jam', 'ink', 'gravy', 'glue', 'slime', 'soot', 'paint'],
  },
];

export const YES = 1;
export const NO = 2;

export interface CakeCase {
  round: number;
  /** Indexes of `SUSPECTS`, from left to right. */
  suspects: number[];
  /** For each kind of `KINDS`, the indexes of its names that this case uses. */
  values: number[][];
  evidence: { kind: number; value: number };
  clues: { text: string; used: boolean }[];
  /** `notes[kind][suspect][value]`: `YES`, `NO` or 0. */
  notes: number[][][];
  /** The suspects who were accused by mistake. */
  innocent: number[];
  score: number;
  hints: number;
  /** Once the case is closed. */
  result?: { culprit: number; caught: boolean; points: number; solution: number[][] };
}
