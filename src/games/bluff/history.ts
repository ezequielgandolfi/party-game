import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { shuffle } from '../../server/random.ts';
import { FACTS, type Fact } from './facts.ts';

const FILE = join(process.env.DATA_DIR ?? 'data', 'used-facts.json');

/** Remembers used facts across restarts, so nobody meets the same question until all have been played. */
export function drawFacts(count: number): Fact[] {
  let used: string[] = [];
  try {
    used = JSON.parse(readFileSync(FILE, 'utf8'));
  } catch {
    // First run, or the file was deleted.
  }
  let fresh = FACTS.filter((f) => !used.includes(f.id));
  if (fresh.length < count) {
    used = [];
    fresh = FACTS;
  }
  const drawn = shuffle(fresh).slice(0, count);
  try {
    mkdirSync(dirname(FILE), { recursive: true });
    writeFileSync(FILE, JSON.stringify([...used, ...drawn.map((f) => f.id)]));
  } catch (err) {
    console.warn('Could not save the used facts:', err);
  }
  return drawn;
}
