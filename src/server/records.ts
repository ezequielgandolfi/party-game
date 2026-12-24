import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FOLDER = process.env.DATA_DIR ?? 'data';
const FILE = join(FOLDER, 'records.json');

function readRecords(): Record<string, Record<string, number>> {
  try {
    return JSON.parse(readFileSync(FILE, 'utf8'));
  } catch {
    // First run, or the file was deleted.
    return {};
  }
}

export interface RecordResult {
  best: number;
  /** Whether this score beats an earlier one. The first score of all has nothing to beat. */
  beaten: boolean;
}

/** Keeps the best score of each player name in a game, even after a restart. */
export function saveRecord(game: string, name: string, score: number): RecordResult {
  const all = readRecords();
  const key = name.trim().toLowerCase();
  const before = all[game]?.[key];
  if (before !== undefined && before >= score) return { best: before, beaten: false };
  all[game] = { ...all[game], [key]: score };
  try {
    mkdirSync(FOLDER, { recursive: true });
    writeFileSync(FILE, JSON.stringify(all));
  } catch (err) {
    console.warn('Could not save the records:', err);
  }
  return { best: score, beaten: before !== undefined };
}
