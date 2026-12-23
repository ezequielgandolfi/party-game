import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { shuffle } from './random.ts';

const FOLDER = process.env.DATA_DIR ?? 'data';
const fileOf = (name: string) => join(FOLDER, `used-${name}.json`);

function readUsed(name: string): string[] {
  try {
    return JSON.parse(readFileSync(fileOf(name), 'utf8'));
  } catch {
    // First run, or the file was deleted.
    return [];
  }
}

/**
 * Picks random items that haven't been played, even before a restart. Once all have been played, it picks from the
 * half that was played longest ago. Call `markUsed` when they're really played.
 */
export function pickUnused<T extends { id: string }>(name: string, items: readonly T[], count: number): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const used = readUsed(name).filter((id) => byId.has(id));
  const unused = items.map((item) => item.id).filter((id) => !used.includes(id));
  const oldest = used.slice(0, Math.max(count, Math.ceil(used.length / 2)));
  return [...shuffle(unused), ...shuffle(oldest)].slice(0, count).map((id) => byId.get(id)!);
}

export function markUsed(name: string, items: readonly { id: string }[]) {
  const ids = items.map((item) => item.id);
  try {
    mkdirSync(FOLDER, { recursive: true });
    writeFileSync(fileOf(name), JSON.stringify([...readUsed(name).filter((id) => !ids.includes(id)), ...ids]));
  } catch (err) {
    console.warn(`Could not save the used ${name}:`, err);
  }
}
