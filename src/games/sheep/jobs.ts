import { pick, shuffle } from '../../server/random.ts';
import { PLACES, type PlaceId } from './view.ts';

const HOLD_MS = 3000;
const VISIT_MS = 1000;

export interface JobStep {
  /** A place, or the index of a sheep to stand next to. */
  at: PlaceId | number;
  graze: boolean;
  ms: number;
}

export interface Job {
  text: string;
  steps: JobStep[];
  step: number;
  /** The ms spent in the current step without a break. */
  held: number;
}

const SIMPLE: Record<PlaceId, { text: string; graze: boolean }> = {
  flowers: { text: 'Eat the red flowers', graze: true },
  hay: { text: 'Eat some hay', graze: true },
  trough: { text: 'Eat from the trough', graze: true },
  pond: { text: 'Drink at the pond', graze: true },
  gate: { text: 'Stand still at the gate', graze: false },
  scarecrow: { text: 'Stand still by the scarecrow', graze: false },
  tree: { text: 'Stand still under the tree', graze: false },
};

const job = (text: string, steps: JobStep[]): Job => ({ text, steps, step: 0, held: 0 });

export const friendJob = (sheep: number) => job(`Stand next to sheep ${sheep + 1}`, [{ at: sheep, graze: false, ms: HOLD_MS }]);

/** After the first of two places, only the second one matters. */
export const jobText = ({ text, steps, step }: Job) =>
  step === 1 && steps.length === 2 ? `Now stop at the ${PLACES[steps[1].at as PlaceId].label.toLowerCase()}` : text;

export const jobDone = ({ step, steps }: Job) => step >= steps.length;

/** Juniors only get the easy ones. `friends` are sheep that the game controls. */
export function dealJobs(junior: boolean, friends: number[]): Job[] {
  const [a, b, c, d, e] = shuffle(Object.keys(PLACES) as PlaceId[]);
  const simple = [a, b, c].map((at) => job(SIMPLE[at].text, [{ at, graze: SIMPLE[at].graze, ms: HOLD_MS }]));
  if (junior) return simple;
  const visit = job(`Stop at the ${PLACES[d].label.toLowerCase()}, then at the ${PLACES[e].label.toLowerCase()}`,
    [d, e].map((at) => ({ at, graze: false, ms: VISIT_MS })));
  return [...simple, friends.length && Math.random() < 0.5 ? friendJob(pick(friends)) : visit];
}
