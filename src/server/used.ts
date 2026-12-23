import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { shuffle } from './random.ts';

const FOLDER = process.env.DATA_DIR ?? 'data';

/**
 * Draws random items, remembering the used ones across restarts so that nothing repeats until all have been played.
 * After that, it only draws from the half that was played longest ago.
 */
export function drawUnused<T extends { id: string }>(name: string, items: readonly T[], count: number): T[] {
  const file = join(FOLDER, `used-${name}.json`);
  const byId = new Map(items.map((item) => [item.id, item]));
  let used: string[] = [];
  try {
    used = (JSON.parse(readFileSync(file, 'utf8')) as string[]).filter((id) => byId.has(id));
  } catch {
    // First run, or the file was deleted.
  }
  const unused = items.map((item) => item.id).filter((id) => !used.includes(id));
  const oldest = used.slice(0, Math.max(count, Math.ceil(used.length / 2)));
  const drawn = [...shuffle(unused), ...shuffle(oldest)].slice(0, count);
  try {
    mkdirSync(FOLDER, { recursive: true });
    writeFileSync(file, JSON.stringify([...used.filter((id) => !drawn.includes(id)), ...drawn]));
  } catch (err) {
    console.warn(`Could not save the used ${name}:`, err);
  }
  return drawn.map((id) => byId.get(id)!);
}
