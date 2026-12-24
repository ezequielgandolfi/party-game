export const PRIZES = [10, 20, 40, 80, 150, 250, 400, 700];
/** After these steps, nobody can fall below what they have. */
export const SAFE_STEPS = [2, 5];
export const AUDIENCE_POINTS = 10;

export const HELPS = ['half', 'friend', 'audience'] as const;
export type Help = (typeof HELPS)[number];
export const HELP_NAMES: Record<Help, string> = { half: 'Fifty-fifty', friend: 'Call a friend', audience: 'Ask the audience' };

export type HelpResult =
  | { kind: 'half'; struck: number[] }
  | { kind: 'friend'; who: string; option: number; sure: number }
  /** What the audience chose, in percent. The rest of them shouted "bread". */
  | { kind: 'audience'; shares: number[]; bread: number };

export type State = 'climbing' | 'stopped' | 'fallen' | 'top';

export interface DisappointSeat {
  id: string;
  score: number;
  state: State;
  /** Steps climbed on this ladder. */
  step: number;
  /** What this ladder is worth for them now. */
  prize: number;
  done: boolean;
  /** Helps that they are using for this question. */
  helps: Help[];
  /** Shown with the answer. */
  choice?: number;
}

export interface DisappointView {
  stage: 'start' | 'ask' | 'answer' | 'end';
  ladder: number;
  ladders: number;
  /** The step that this question is for, from 0. */
  step: number;
  question: string;
  options: string[];
  right?: number;
  seats: DisappointSeat[];
}

export interface DisappointPhone {
  stage: DisappointView['stage'];
  ladder: number;
  step: number;
  options: string[];
  /** Options that this player doesn't get, so a junior chooses from three. */
  hidden: number[];
  right?: number;
  state: State;
  prize: number;
  climbed: number;
  choice?: number;
  /** Helps they still have. */
  helps: Help[];
  results: HelpResult[];
}
