import type { ScorePhone, ScoresTv } from '../common/view.ts';

export type HireStage = 'choose' | 'talk' | 'decide' | 'hired';

export const SKILLS_TO_CHOOSE = 2;

export interface ApplicantView {
  id: string;
  /** Hidden until it's their turn to talk. */
  skills: string[];
  flaw?: string;
  hired?: boolean;
  favourite?: boolean;
}

export interface HireTv extends ScoresTv {
  done: string[];
  stage: HireStage;
  number: number;
  of: number;
  job: string;
  boss: string;
  applicants: ApplicantView[];
  talking?: string;
}

export interface HirePhone extends ScorePhone {
  job: string;
  boss: string;
  role: 'boss' | 'applicant' | 'crowd';
  /** What this applicant can choose from. */
  options: string[];
  skills?: string[];
  flaw?: string;
  talking?: string;
  applicants: { id: string; skills: string[] }[];
  voted?: string;
  points?: number;
}
