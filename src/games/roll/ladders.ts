/** The ladders go from 2 to 12, so the first one has index 0. The ones that are hard to roll are short. */
export const HEIGHTS = [3, 4, 5, 6, 8, 9, 8, 6, 5, 4, 3];
export const MOST_CLIMBERS = 3;

/** How high somebody is on each ladder. */
export type Climb = number[];
export const GROUND: Climb = HEIGHTS.map(() => 0);

export interface Position {
  /** Where this player is safe. */
  safe: Climb;
  /** Where this player is in this turn, by ladder. */
  now: Map<number, number>;
  /** Ladders that somebody has already finished. */
  closed: Set<number>;
}

const heightOn = ({ safe, now }: Position, ladder: number) => now.get(ladder) ?? safe[ladder];
const canClimb = (p: Position, ladder: number) =>
  !p.closed.has(ladder) && heightOn(p, ladder) < HEIGHTS[ladder] && (p.now.has(ladder) || p.now.size < MOST_CLIMBERS);

export function climb(p: Position, ladders: number[]): Position {
  const now = new Map(p.now);
  for (const ladder of ladders) now.set(ladder, (now.get(ladder) ?? p.safe[ladder]) + 1);
  return { ...p, now };
}

/** What four dice allow: each choice says which ladders to climb by one. Without any, the player falls. */
export function choicesFor(p: Position, [a, b, c, d]: number[]): number[][] {
  const choices = new Map<string, number[]>();
  const add = (ladders: number[]) => choices.set(ladders.join(), ladders);
  for (const [x, y] of [[a + b, c + d], [a + c, b + d], [a + d, b + c]]) {
    const [first, second] = [x - 2, y - 2].sort((m, n) => m - n);
    const [one, two] = [canClimb(p, first), canClimb(p, second)];
    if (one && canClimb(climb(p, [first]), second)) add([first, second]);
    else {
      if (one) add([first]);
      if (two && second !== first) add([second]);
    }
  }
  return [...choices.values()];
}

/** How rare a ladder is, for whoever has to decide by calculating. */
const rarity = (ladder: number) => Math.abs(ladder - 5) + 1;

/** The well-known rule for this game: count how far you are, and stop at 28. */
export function shouldStop({ now, safe }: Position) {
  if ([...now].some(([ladder, height]) => height >= HEIGHTS[ladder])) return true;
  if (now.size < MOST_CLIMBERS) return false;
  const ladders = [...now.keys()];
  let count = ladders.reduce((sum, l) => sum + rarity(l) * (now.get(l)! - safe[l] + 1), 0);
  if (ladders.every((l) => l % 2)) count += 2;
  if (ladders.every((l) => l % 2 === 0)) count -= 2;
  if (ladders.every((l) => l < 5) || ladders.every((l) => l > 5)) count += 4;
  return count >= 26;
}

export function bestChoice(p: Position, choices: number[][]) {
  const worth = (ladders: number[]) => ladders.reduce((sum, l) => {
    const height = heightOn(p, l) + 1;
    return sum + rarity(l) + (12 * height) / HEIGHTS[l] - (p.now.has(l) ? 0 : 7 + rarity(l));
  }, 0);
  return choices.reduce((best, c) => (worth(c) > worth(best) ? c : best));
}
