import type { Stroke } from '../../shared/drawing.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';

export const TEXT_MAX = 70;
/** Hearts for the author of a page when somebody calls it their favourite. */
export const GOLD = 3;

export const REACTIONS = ['laugh', 'heart', 'shock'] as const;
export type Reaction = (typeof REACTIONS)[number];

export type Verdict = 'through' | 'crackle' | 'wrong';
export type PageKind = 'text' | 'drawing';

export interface PageView {
  at: number;
  kind: PageKind;
  /** Nobody means Norbert. */
  author?: string;
  /** Who should have made it, when Norbert had to. */
  asleep?: string;
  hearts: number;
  /** Missing until the page is shown. */
  text?: string;
  strokes?: Stroke[];
}

export type AwardKind = 'lost' | 'clear' | 'caption' | 'drawing';

export interface AwardView {
  kind: AwardKind;
  /** The rest is missing until the envelope is open. */
  player?: string;
  hearts?: number;
  first?: string;
  last?: string;
  text?: string;
  strokes?: Stroke[];
}

export type Stage = 'cover' | 'wait' | 'shown' | 'compare' | 'vote' | 'gold';

export interface TelephoneTv extends Partial<PodiumTv> {
  stage?: Stage;
  round: number;
  rounds: number;
  step: number;
  steps: number;
  /** How far everybody is, without anything of what they make. */
  desks: { id: string; done: boolean; lines: number }[];
  book?: {
    number: number;
    count: number;
    owner: string;
    turner: string;
    of: number;
    /** The last two while turning pages, all of them for the verdict. */
    pages: PageView[];
  };
  verdict?: { kind?: Verdict; first: string; last: string; voted: string[]; gold?: number; votes?: number };
  award?: AwardView;
}

/** What `ctx.stream` sends to the TV. */
export type TelephoneStream =
  | { ink: string; lines: number }
  | { ball: [from: string, to: string] }
  | { react: Reaction; by: string; at?: number; hearts?: number };

export interface TelephonePhone extends Partial<PodiumPhone> {
  stage?: Stage;
  step: number;
  steps: number;
  /** The sentences to choose from. */
  options: string[];
  /** What to draw. */
  sentence?: string;
  /** What to describe. */
  look?: Stroke[];
  /** The book started with this player, who knows too much. */
  back: boolean;
  /** What this player has made in this step. */
  strokes: Stroke[];
  wrote?: string;
  /** Who is still working. */
  busy: string[];
  book?: {
    owner: string;
    turner: string;
    at: number;
    of: number;
    kind?: PageKind;
    author?: string;
    mine: boolean;
    given: Reaction[];
  };
  vote?: { options: { at: number; kind: PageKind; author: string; text?: string }[]; given?: number };
}
