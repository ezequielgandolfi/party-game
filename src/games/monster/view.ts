import type { Stroke } from '../../shared/drawing.ts';
import type { MinigameId } from './minigames.ts';

export interface CrewView {
  id: string;
  coins: number;
  ghost: boolean;
}

export interface QuestionView {
  text: string;
  options: string[];
  /** Who has to answer it. Empty when it's for everybody. */
  players: string[];
  /** Index of the right answer, once the time is up. */
  right?: number;
  /** Player ids by option, once the time is up. */
  picks: string[][];
}

export type Fate = 'survived' | 'eaten' | 'revived' | 'still-ghost';

export interface MinigameView {
  id: MinigameId;
  stage: string;
  title: string;
  rules: string;
  players: string[];
  data: any;
}

export interface RunnerView {
  id: string;
  step: number;
  ghost: boolean;
  frozen: boolean;
}

export interface ChaseView {
  steps: number;
  monster: number;
  runners: RunnerView[];
}

export interface MonsterTv {
  round: number;
  rounds: number;
  prize: number;
  crew: CrewView[];
  done: string[];
  questions: QuestionView[];
  minigame?: MinigameView;
  verdict: { id: string; fate: Fate; note?: string }[];
  chase?: ChaseView;
  winners: string[];
}

export interface PuzzleView {
  id: number;
  text: string;
  options: string[];
}

export interface MonsterPhone {
  coins: number;
  ghost: boolean;
  question?: { text: string; options: string[]; picked?: number; right?: number };
  minigame?: Omit<MinigameView, 'players'> & { playing: boolean };
  fate?: Fate;
  chase?: { step: number; steps: number; monster: number; frozen: boolean; puzzle: PuzzleView };
  won: boolean;
}

// What each minigame sends to the screens.
export interface MemoryTv { sequence: number[]; stepMs: number; progress: { id: string; step: number; of: number; out: boolean }[] }
export interface MemoryPhone { step: number; of: number; out: boolean }
export interface DoorsTv { doors: number; picks: string[][]; trapped: number[] }
export interface DoorsPhone { doors: number; picked?: number }
export interface MashTv { progress: { id: string; part: number }[] }
export interface MashPhone { taps: number; needed: number }
export interface MoustacheTv { drawings: { id: string; strokes: Stroke[] }[]; votes?: Record<string, string[]> }
export interface MoustachePhone { strokes: Stroke[]; finished: boolean; options: { id: string; name: string; strokes: Stroke[] }[]; voted?: string }
export interface ClockTv { target: number; running: number; stopped: string[] }
export interface ClockPhone { target: number; stopped: boolean }
export interface SneakTv { eyes: 'shut' | 'stirring' | 'open'; runners: { id: string; part: number; moving: boolean; out: boolean }[] }
export interface SneakPhone { part: number; out: boolean }
