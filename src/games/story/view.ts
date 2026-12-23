import type { BallotPhone, ScorePhone, ScoresTv } from '../common/view.ts';

export type SettingId =
  | 'bus' | 'space' | 'wedding' | 'detective' | 'football' | 'hotel' | 'kitchen' | 'pirates' | 'castle' | 'camp' | 'farm' | 'beach';

export type GapKind = 'who' | 'with' | 'where' | 'thing' | 'do' | 'say' | 'reply' | 'wrong' | 'news' | 'end';

/** What people should write for each kind of gap. */
export const HINTS: Record<GapKind, string> = {
  who: 'Somebody, or something alive',
  with: 'Somebody, or something alive',
  where: 'A place',
  thing: 'A thing',
  do: 'Doing something, like "eating a hat"',
  say: 'A sentence, as if you say it',
  reply: 'A sentence, as if you say it',
  wrong: 'Something that happens',
  news: 'A sentence',
  end: 'A few words, or a sentence',
};

export const SPOKEN: GapKind[] = ['say', 'reply'];
export const ANSWER_MAX = 60;
export const LAUGH = 'Ha!';

export type TaleStage = 'cover' | 'norbert' | 'reading' | 'shown' | 'end';

export interface PartView {
  kind: GapKind;
  text: string;
  /** Missing until the reader has started to say it. */
  answer?: string;
  laughs: number;
}

export interface TaleView {
  number: number;
  count: number;
  title: string;
  art: SettingId;
  reader: string;
  parts: PartView[];
  of: number;
}

export interface CoverView {
  title: string;
  art: SettingId;
  /** The part that people laughed about most. */
  line: string;
  /** Won the vote of its round. */
  best: boolean;
}

export interface CreditView {
  kind: GapKind;
  text: string;
  answer: string;
  /** Norbert, if it's missing. */
  author?: string;
}

export interface LineView {
  id: number;
  title: string;
  kind: GapKind;
  text: string;
  answer: string;
  /** Only once the votes are counted. */
  award?: { author?: string; gold: number; silver: number; points: number; favourite: boolean };
}

export interface StoryTv extends ScoresTv {
  done: string[];
  stage: string;
  round: number;
  rounds: number;
  multiplier: number;
  /** How far everybody is with writing. */
  writers: { id: string; written: number; of: number }[];
  /** How many parts of each story exist already. */
  books: { written: number; of: number }[];
  tale?: TaleView;
  covers: CoverView[];
  best?: CoverView & { credits: CreditView[]; gold: number; silver: number; points: number };
  lines: LineView[];
}

export interface StoryPhone extends ScorePhone, BallotPhone {
  stage: string;
  role?: 'reader' | 'listener';
  task?: { at: number; of: number; question: string; hint: string; kind: GapKind };
  /** What this player wrote in this round. */
  written: string[];
  tale?: {
    title: string;
    reader: string;
    part?: PartView;
    /** Whether there is something to laugh about yet. */
    heard: boolean;
    /** Whether this player wrote it. */
    own: boolean;
    laughed: boolean;
    last: boolean;
  };
  won?: { points: number; parts: number };
}
