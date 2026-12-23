import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { markUsed, pickUnused } = await import('../src/server/used.ts');

test('repeats nothing until everything was played, then keeps recent items away', () => {
  const items = Array.from({ length: 42 }, (_, i) => ({ id: `item${i}` }));
  const played: string[] = [];
  for (let game = 0; game < 40; game++) {
    const picked = pickUnused('items', items, 5);
    markUsed('items', picked);
    const drawn = picked.map((i) => i.id);
    assert.equal(new Set(drawn).size, 5);
    const recent = played.slice(-15);
    assert.ok(!drawn.some((id) => recent.includes(id)), `game ${game} repeated a recent item`);
    played.push(...drawn);
  }
  assert.equal(new Set(played.slice(0, 42)).size, 42);
});
