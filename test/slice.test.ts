import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { slice, cutAnyhow } = await import('../src/games/slice/server.ts');
const { bake, sharesOf } = await import('../src/games/slice/cakes.ts');
const { areaOf, cut } = await import('../src/games/slice/cut.ts');
type Point = [number, number];

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(slice));

test('every cake can be cut for 8, and no cake or topping gets lost', () => {
  for (let i = 0; i < 300; i++) {
    const cake = bake('Test', 5);
    let pieces: Point[][] = [cake.shape];
    while (pieces.length < 8) pieces = cutAnyhow(pieces);
    assert.ok(Math.abs(pieces.reduce((sum, p) => sum + areaOf(p), 0) - areaOf(cake.shape)) < 1);
    const shares = sharesOf(cake, pieces);
    cake.spots.forEach((_, s) => assert.ok(Math.abs(shares.reduce((sum, p) => sum + p[s], 0) - 1) < 0.001));
  }
});

test('a swipe cuts only the piece under it, and never leaves a crumb', () => {
  const square: Point[] = [[0, 0], [100, 0], [100, 100], [0, 100]];
  const two = cut([square], [50, 10], [50, 60])!;
  assert.deepEqual(two.map(areaOf), [5000, 5000]);
  const three = cut(two, [10, 50], [40, 50])!;
  assert.deepEqual(three.map(areaOf).sort(), [2500, 2500, 5000]);
  assert.equal(cut([square], [2, 10], [2, 60]), undefined);
  assert.equal(cut([square], [200, 10], [200, 60]), undefined);
});

test('the others choose first, and the cutter gets the last slice', () => {
  const players = crew(3);
  const game = slice.create(fakeContext(players).ctx, slice.prepare!().content) as any;
  game.start();
  game.skip();
  game.action(players[1], 'cut', [280, 100, 280, 300]);
  assert.equal(game.pieces.length, 1);
  game.action(players[0], 'serve');
  assert.equal(game.stage, 'cut');
  game.dev('serve');
  game.action(players[2], 'take', 0);
  game.action(players[1], 'take', 0);
  game.action(players[2], 'take', 0);
  game.action(players[2], 'take', 2);
  assert.deepEqual(game.seats.map((s: any) => s.piece), [1, 0, 2]);
  game.dispose();
});
