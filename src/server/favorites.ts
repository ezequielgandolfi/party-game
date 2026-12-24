import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FOLDER = process.env.DATA_DIR ?? 'data';
const FILE = join(FOLDER, 'favorites.json');

/** Ids of the favorite games. They belong to the house, not to a phone, so they stay when somebody else has the remote. */
export function readFavorites(): string[] {
  try {
    const saved: unknown = JSON.parse(readFileSync(FILE, 'utf8'));
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
  } catch {
    // First run, or the file was deleted.
    return [];
  }
}

export function saveFavorite(id: string, on: boolean) {
  const others = readFavorites().filter((f) => f !== id);
  try {
    mkdirSync(FOLDER, { recursive: true });
    writeFileSync(FILE, JSON.stringify(on ? [...others, id] : others));
  } catch (err) {
    console.warn('Could not save the favorites:', err);
  }
}
