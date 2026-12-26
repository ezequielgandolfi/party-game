export const MAX_ANSWER = 28;
/** The host says that an answer isn't on the list. */
export const NOWHERE = -1;

export interface Answer {
  text: string;
  /** How many of about 100 people said it. */
  count: number;
  /** Other ways to say it. */
  also: string[];
}

export interface Survey {
  id: string;
  question: string;
  answers: Answer[];
}

export type Side = 0 | 1;
export const FAMILIES = ['The Crumbs', 'The Pickles'];
/** What the points count for in each round. After these comes sudden death, if nobody has enough. */
export const TIMES = [1, 1, 2, 3];
export const SUDDEN_TIMES = 3;
export const GOAL = 300;
export const STRIKES = 3;

/**
 * ready: two players are called to the buttons. button: they can press. answer: `speaker` answers. check: the host
 * looks for it. shown: right or wrong. choose: play or pass. result: all the answers.
 */
export type Stage = 'ready' | 'button' | 'answer' | 'check' | 'shown' | 'choose' | 'result';
/** Why somebody answers: after the button, for the family that plays, or to steal the points. */
export type Reason = 'duel' | 'play' | 'steal';

export interface RowView {
  /** Nothing while it's hidden. */
  text?: string;
  count?: number;
  by?: string;
}

export interface SaidView {
  id: string;
  /** Nothing if it was said out loud, or not at all. */
  text?: string;
  /** Once it's shown. */
  right?: boolean;
  late?: boolean;
}

export interface FamilyView {
  score: number;
  members: string[];
}

export interface SurveyView {
  stage: Stage;
  reason: Reason;
  round: number;
  times: number;
  sudden: boolean;
  /** Nothing until the buttons work. */
  question?: string;
  rows: RowView[];
  families: FamilyView[];
  duel: string[];
  speaker?: string;
  said?: SaidView;
  /** The family that plays. */
  control?: Side;
  strikes: number;
  /** What is at stake, already multiplied. */
  bank: number;
  /** Who got the points, at the end of the round. */
  won?: Side;
  host?: string;
  /** The host looks for the answer on the list. */
  deciding: boolean;
}

export type Wish = Side | 'host';
export interface SetupView {
  wishes: { id: string; wish: Wish }[];
}

export interface SetupPhone {
  wish?: Wish;
}

export interface GuessPhone {
  role: 'guess';
  stage: Stage;
  reason: Reason;
  question?: string;
  family: Side;
  score: number;
  /** Stands at the button. */
  duel: boolean;
  /** Has to answer, or to choose between playing and passing. */
  asked: boolean;
  /** Counts the answers, so that a new one empties the text box. */
  turn: number;
  speaker?: string;
  speakerFamily?: Side;
  hasHost: boolean;
  /** For juniors: a hidden answer with most letters missing. */
  hint?: string;
  won?: Side;
}

/** It must never tell how many people gave an answer, not even by the order. */
export interface HostPhone {
  role: 'host';
  stage: Stage;
  question?: string;
  options: { id: number; text: string }[];
  /** Counts the answers, so that a late tap doesn't decide about the next one. */
  turn: number;
  speaker?: string;
  /** What the speaker typed. */
  current?: string;
  /** What the computer would choose for it. */
  suggestion: number;
  /** Can decide now, also about something that was said out loud. */
  open: boolean;
  /** Nothing if no clock runs that the host could stop. */
  clock?: 'running' | 'stopped';
}

const SHORT = /\b(tv|dvd|dmv|gps|ufo|vcr|cd|suv)(s?)\b/g;
export const label = (text: string) => {
  const long = text.replace(SHORT, (_, name: string, s: string) => name.toUpperCase() + s);
  return long.charAt(0).toUpperCase() + long.slice(1);
};
