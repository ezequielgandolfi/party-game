import type { Card } from './cards.ts';
import { fit, type Tile } from './tiles.ts';
import type { Accused } from './view.ts';

interface Hand {
  id: string;
  weapons: Card[];
  evidence: Card[];
}
export interface Page {
  tile: Tile;
  mark?: number;
}

const SURE = 1.1;

/** The option that says most about both cards, with some human doubt. */
export function markFor(tile: Tile, weapon: Card, evidence: Card, doubt = 0.8) {
  const scores = tile.options.map((_, i) => fit(weapon, tile, i) + fit(evidence, tile, i) + Math.random() * doubt);
  return scores.indexOf(Math.max(...scores));
}

const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

/** What one person associates with things. It stays the same for a whole case, and `doubt` is how odd it is. */
export class Mind {
  private odd = new Map<string, number>();
  constructor(private doubt: number) {}

  private feel(card: Card, tile: Tile, option: number) {
    const key = `${card.id} ${tile.id} ${option}`;
    let odd = this.odd.get(key);
    if (odd === undefined) this.odd.set(key, (odd = gauss() * this.doubt));
    return fit(card, tile, option) + odd;
  }

  /** Every possible crime, the most likely first, with how likely it is. */
  guess(hands: Hand[], pages: Page[], not: Accused[]): { accused: Accused; chance: number }[] {
    const marked = pages.filter((p) => p.mark !== undefined);
    const all = hands.flatMap((h) => h.weapons.flatMap((w) => h.evidence.map((e) => ({
      accused: { suspect: h.id, weapon: w.id, evidence: e.id },
      score: marked.reduce((sum, { tile, mark }) => {
        const odds = tile.options.map((_, i) => Math.exp(SURE * (this.feel(w, tile, i) + this.feel(e, tile, i))));
        return sum + Math.log(odds[mark!] / odds.reduce((a, b) => a + b));
      }, 0),
    })))).filter(({ accused: a }) => !not.some((n) => n.suspect === a.suspect && n.weapon === a.weapon && n.evidence === a.evidence));
    const best = Math.max(...all.map((a) => a.score));
    const total = all.reduce((sum, a) => sum + Math.exp(a.score - best), 0);
    return all.map((a) => ({ accused: a.accused, chance: Math.exp(a.score - best) / total })).sort((a, b) => b.chance - a.chance);
  }
}
