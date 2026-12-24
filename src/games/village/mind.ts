import { clashes, type Round } from './view.ts';

/** How a sensible villager thinks. Only virtual players use it, and it only knows what is public. */
export interface Known {
  /** Everybody who plays, also those who were banished. */
  players: string[];
  /** Friends of the goose, with the Grand Gander. */
  geese: number;
  rounds: Round[];
  /** Certainly not the Grand Gander. */
  cleared: string[];
}

export type Doubts = Map<string, { goose: number; gander: number }>;

/** The chance of a goose law, by how many of the mayor and the clerk are friends of the goose. */
const GOOSE_LAW = [0.24, 0.6, 0.84];
/** People never trust their conclusions completely. */
const CAUTION = 0.75;

function* groups(ids: string[], size: number, from = 0): Generator<string[]> {
  if (!size) yield [];
  else for (let i = from; i <= ids.length - size; i++) for (const rest of groups(ids, size - 1, i + 1)) yield [ids[i], ...rest];
}

function chance(group: string[], { rounds }: Known) {
  let all = 1;
  for (const r of rounds) {
    const both = [r.mayor, r.clerk].filter((id) => group.includes(id)).length;
    if (r.passed && r.law && !r.lucky) {
      const goose = GOOSE_LAW[both];
      all *= (r.law === 'goose' ? goose : 1 - goose) ** CAUTION;
      if (clashes(r.mayorClaim, r.clerkClaim) && !both) all *= 0.04;
    }
    if (r.power?.kind !== 'inspect' || !r.power.said) continue;
    const truth = group.includes(r.power.target!) ? 'goose' : 'village';
    if (group.includes(r.mayor)) all *= 0.5;
    else if (r.power.said !== truth) all *= 0.03;
  }
  return all;
}

/** How likely everybody is to be on the side of the goose. `me` is somebody who knows to be a villager. */
export function doubts(known: Known, me?: string): Doubts {
  const suspects = known.players.filter((id) => id !== me);
  const sums = new Map(known.players.map((id) => [id, { goose: 0, gander: 0 }]));
  let total = 0;
  for (const group of groups(suspects, known.geese)) {
    const leaders = group.filter((id) => !known.cleared.includes(id));
    if (!leaders.length) continue;
    const weight = chance(group, known);
    total += weight;
    for (const id of group) sums.get(id)!.goose += weight;
    for (const id of leaders) sums.get(id)!.gander += weight / leaders.length;
  }
  for (const sum of sums.values()) {
    sum.goose /= total || 1;
    sum.gander /= total || 1;
  }
  return sums;
}
