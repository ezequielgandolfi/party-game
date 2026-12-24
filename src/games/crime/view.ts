import type { ScorePhone, ScoresTv } from '../common/view.ts';
import type { Icon } from './cards.ts';

export const POINTS = { solved: 300, solver: [300, 200, 100], murderer: 600, accomplice: 450 };

/** Co-op: the murderer runs away in this many steps, and this is where each of them ends. */
export const ESCAPE = ['Door', 'Street', 'Station', 'Train', 'Gone'];
/** Co-op: the most stars that one case gives. */
export const STARS = 3;

export interface CardView {
  id: string;
  name: string;
  icon: Icon;
}

export interface Portrait {
  seed: number;
  female: boolean;
}

export interface SuspectView {
  /** The id of a player, or of an invented person. */
  id: string;
  name: string;
  motive: string;
  /** Only for invented people. */
  face?: Portrait;
  job?: string;
  weapons: CardView[];
  evidence: CardView[];
}

export interface PageView {
  id: string;
  title: string;
  options: string[];
  mark?: number;
  /** Arrived after the first set. */
  extra: boolean;
}

export interface Accused {
  suspect: string;
  weapon: string;
  evidence: string;
}

/** An accusation while the TV shows it. */
export interface ClaimView extends Accused {
  by: string[];
  stage: 'claim' | 'suspense' | 'right' | 'wrong';
}

export type Role = 'expert' | 'murderer' | 'accomplice' | 'witness' | 'detective';

export interface EndView {
  stage: 'murderer' | 'weapon' | 'evidence' | 'roles';
  solution: { suspect: string; weapon?: CardView; evidence?: CardView };
  solved: boolean;
  roles?: { id: string; role: Role; points: number }[];
  stars?: number;
}

export type Moment = 'pick' | 'mark' | 'argue' | 'swap' | 'last';

/** The murderer is caught, and looks for the witness. */
export interface HuntView {
  stage: 'choosing' | 'said' | 'found' | 'safe';
  murderer: string;
  accomplice?: string;
  suspects: string[];
  guess?: string;
  /** Only at the end. */
  witness?: string;
}

export interface CrimeTv extends Partial<ScoresTv> {
  case: number;
  cases: number;
  coop: boolean;
  expert: string;
  victim?: { name: string; text: string; find: string; face: Portrait };
  suspects: SuspectView[];
  pages: PageView[];
  /** The page that the expert fills in now, during the first set. */
  page?: string;
  step: Moment;
  round: number;
  rounds: number;
  /** Who has nothing more to say. */
  ready: string[];
  /** Who can still accuse somebody. */
  badges: string[];
  /** Co-op: how far the murderer got. */
  escape: number;
  warrant?: Accused & { by: string };
  claim?: ClaimView;
  /** Who was accused, and by whom, without success. */
  wrong: (Accused & { by: string[] })[];
  /** How many of each secret role there are. */
  roles?: [role: Role, count: number][];
  hunt?: HuntView;
  end?: EndView;
  /** Co-op: the stars of each finished case. */
  stars?: number[];
}

/** 1 is suspicious, 2 is ruled out. */
export type Marks = Record<string, number>;

export interface CrimePhone extends Partial<ScorePhone> {
  coop: boolean;
  expert: string;
  suspects: SuspectView[];
  pages: PageView[];
  /** The page to fill in now, during the first set. */
  page?: string;
  secret: { title: string; text: string };
  marks: Marks;
  step: Moment;
  round: number;
  rounds: number;
  ready: boolean;
  badge: boolean;
  accusing: boolean;
  /** Co-op: waits for the other detective. */
  warrant?: Accused & { by: string };
  /** What this player picked while everybody picked something. */
  picked?: { weapon?: string; evidence?: string };
  /** Only for the expert. */
  solution?: { suspect: string; weapon: CardView; evidence: CardView };
  next?: { page: PageView; mark?: number; drop?: string; can: string[] };
  /** Only for the murderer, after being caught. */
  hunt?: { suspects: string[]; guess?: string };
  result?: { solved: boolean; role: Role; notes: string[] };
  stars?: number[];
}
