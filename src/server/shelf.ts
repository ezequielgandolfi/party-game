import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SORTS, type GameInfo, type Sort } from '../shared/protocol.ts';

const FOLDER = process.env.DATA_DIR ?? 'data';
const FILE = join(FOLDER, 'shelf.json');

/** The order of the games in this house, and how often each one was played. */
interface Shelf {
  sort: Sort;
  plays: Record<string, number>;
}

let shelf: Shelf | undefined;

function read(): Shelf {
  if (shelf) return shelf;
  let saved: Partial<Shelf> | undefined;
  try {
    saved = JSON.parse(readFileSync(FILE, 'utf8'));
  } catch {
    // First run, or the file was deleted.
  }
  shelf = { sort: isSort(saved?.sort) ? saved.sort : 'name', plays: saved?.plays ?? {} };
  return shelf;
}

function save(change: Partial<Shelf>) {
  shelf = { ...read(), ...change };
  try {
    mkdirSync(FOLDER, { recursive: true });
    writeFileSync(FILE, JSON.stringify(shelf));
  } catch (err) {
    console.warn('Could not save the order of the games:', err);
  }
}

export const isSort = (value: unknown): value is Sort => typeof value === 'string' && Object.hasOwn(SORTS, value);
export const readSort = () => read().sort;
export const saveSort = (sort: Sort) => save({ sort });
export const countPlay = (id: string) => save({ plays: { ...read().plays, [id]: (read().plays[id] ?? 0) + 1 } });

/** Like in a library, "The Cellar" is under C. */
const title = (name: string) => name.replace(/^(the|an?) /i, '');

export function sortGames<T extends Pick<GameInfo, 'id' | 'name' | 'minutes'>>(games: T[]): T[] {
  const { sort, plays } = read();
  const count = (g: T) => plays[g.id] ?? 0;
  const first: Record<Sort, (a: T, b: T) => number> = {
    name: () => 0,
    played: (a, b) => count(b) - count(a),
    fresh: (a, b) => count(a) - count(b),
    short: (a, b) => a.minutes - b.minutes,
  };
  return [...games].sort((a, b) => first[sort](a, b) || title(a.name).localeCompare(title(b.name), 'en'));
}
