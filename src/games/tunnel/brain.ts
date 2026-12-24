import { pick } from '../../server/random.ts';
import { explore, foundIn, GOALS, isDead, isTrick, loose, stepsTo, waysToDig, type Kind, type Mine } from './mine.ts';

export interface Play {
  /** Which card of the hand. */
  card: number;
  cell?: number;
  tile?: string;
  target?: string;
}

interface Situation {
  hand: Kind[];
  mine: Mine;
  paid: boolean;
  stuck: boolean;
  /** What this player knows about the goals that are still buried. */
  known: Map<number, boolean>;
  buried: number[];
  others: { id: string; stuck: boolean; suspicion: number }[];
  me: string;
}

/** What a virtual player does. It also tests whether both sides can win. */
export function decide({ hand, mine, paid, stuck, known, buried, others, me }: Situation): Play {
  const gold = buried.filter((g) => known.get(g));
  const goals = gold.length ? gold : buried.filter((g) => !known.has(g));
  const now = stepsTo(mine, goals);
  const cards = hand.map((kind, card) => ({ kind, card }));
  const of = (kind: Kind) => cards.find((c) => c.kind === kind)?.card;

  const fix = of('fix');
  const breaks = of('break');
  if (stuck && fix !== undefined) return { card: fix, target: me };
  const map = of('map');
  if (map !== undefined && goals.length > 1) return { card: map, cell: pick(goals) };
  if (paid && now < 6) {
    const victim = others.filter((o) => !o.stuck);
    if (breaks !== undefined && victim.length) return { card: breaks, target: pick(victim).id };
    const rock = of('rock');
    const best = rock !== undefined && loose(mine).map((cell) => ({ cell, steps: stepsTo(mine.map((t, i) => (i === cell ? '' : t)), goals) })).sort((a, b) => b.steps - a.steps)[0];
    if (best && best.steps > now) return { card: rock!, cell: best.cell };
  }
  if (!stuck) {
    const digs = cards.filter((c) => !isTrick(c.kind)).flatMap(({ kind, card }) => waysToDig(mine, kind).map((way) => {
      const after = mine.map((t, i) => (i === way.cell ? way.tile : t));
      const wins = foundIn(after).some((g) => goals.includes(g));
      return { card, ...way, steps: wins ? 0 : stepsTo(after, goals), ends: explore(after).ends.size };
    })).sort((a, b) => a.steps - b.steps || b.ends - a.ends);
    const best = paid ? digs.filter((d) => d.steps > now || (now > 5 && d.steps === now)).pop() : digs[0];
    if (best && (paid || best.steps < now || (best.steps === now && Math.random() < 0.4))) return { card: best.card, cell: best.cell, tile: best.tile };
  }
  if (!paid) {
    const rock = of('rock');
    const block = rock !== undefined && loose(mine).filter((cell) => isDead(mine[cell])).find((cell) => stepsTo(mine.map((t, i) => (i === cell ? '' : t)), goals) < now);
    if (block) return { card: rock!, cell: block };
    const friend = others.filter((o) => o.stuck).sort((a, b) => a.suspicion - b.suspicion)[0];
    if (fix !== undefined && friend) return { card: fix, target: friend.id };
    const suspect = others.filter((o) => !o.stuck && o.suspicion > 0).sort((a, b) => b.suspicion - a.suspicion)[0];
    if (breaks !== undefined && suspect) return { card: breaks, target: suspect.id };
  }
  const useless = cards.find((c) => (paid ? !isTrick(c.kind) && !isDead(c.kind) : isDead(c.kind) || c.kind === 'rock' || c.kind === 'break'));
  return { card: (useless ?? pick(cards)).card };
}

export const buriedIn = (mine: Mine) => GOALS.filter((g) => !mine[g]);
