import type { AccusationPhone, AccusationTv, ScorePhone, ScoresTv } from '../common/view.ts';
import type { Kind } from './pairs.ts';

export const POINTS = { escaped: 800, fooled: 100, caught: 400, vote: 250 };
export const MAX_ANSWER = 30;

export interface AnswerView {
  /** Empty if the answer is a player. */
  text?: string;
  who?: string;
  /** Norbert answered, because the player did not. */
  norbert?: boolean;
}

export interface OwnedAnswer extends AnswerView {
  id: string;
}

export type LineupStage = 'ask' | 'answers' | 'wonder' | 'question' | 'talk';
export type TruthStage = 'suspense' | 'innocent' | 'none' | 'impostor' | 'asking' | 'asked';
/** What the group decided: one player (or only impostors, in a tie), that there is nobody, or nothing at all. */
export type Verdict = 'person' | 'nobody' | 'tie' | 'silence';

export interface ImpostorTv extends Partial<ScoresTv> {
  round: number;
  rounds: number;
  kind: Kind;
  stage?: LineupStage | TruthStage;
  /** Only the ones that everybody may see already. */
  answers: OwnedAnswer[];
  /** Who has answered, or is ready to vote. */
  ready: string[];
  /** Whoever stands in the light. */
  lamp?: string;
  /** What everybody was asked, once it is on the wall. */
  question?: string;
  vote?: AccusationTv;
  verdict?: Verdict;
  accused: string[];
  /** These three only once everybody may know. */
  impostors?: string[];
  right?: boolean;
  odd?: string;
}

/** What the secret card says. */
export interface CardView {
  odd: boolean;
  asked: string;
  tip: string;
}

export interface ImpostorPhone extends Partial<ScorePhone> {
  kind: Kind;
  /** The own question while answering, and later the one on the TV. */
  question?: string;
  max: number;
  answer?: AnswerView;
  card?: CardView;
  /** The light on the TV points at this player. */
  lamp: boolean;
  talking: boolean;
  ready: boolean;
  vote?: AccusationPhone;
  /** To show next to the suspects. */
  answers: OwnedAnswer[];
  result?: { title: string; notes: string[] };
}
