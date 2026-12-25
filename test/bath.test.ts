import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { bath } = await import('../src/games/bath/server.ts');
const { bigSplash, fits } = await import('../src/games/bath/tub.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(bath));

/** The toys lie in the first rows, one below the other. */
const ROWS = [0, 1, 2, 3].map((y) => ({ x: 0, y, across: true }));

function war(count: number) {
  const players = crew(count);
  const game = bath.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  for (const p of players) {
    game.action(p, 'place', ROWS);
    game.action(p, 'ready', undefined);
  }
  const tubs = () => (game.tvView().data as any).tubs;
  const volley = (aims: number[][], big: number[] = []) => {
    aims.forEach((squares, i) => game.action(players[i], 'fire', { squares, big: big.includes(i) }));
    for (let second = 0; second < 20; second++) mock.timers.tick(1000);
  };
  return { players, game, tubs, volley };
}

test('toys stay inside the tub and never overlap', () => {
  assert.ok(fits(ROWS));
  assert.ok(!fits([{ x: 5, y: 0, across: true }, ...ROWS.slice(1)]));
  assert.ok(!fits([{ x: 0, y: 0, across: false }, ...ROWS.slice(1)]));
  assert.deepEqual(bigSplash(0).sort((a, b) => a - b), [0, 1, 8]);
});

test('a shot hits all the other tubs, but never your own', () => {
  const { tubs, volley } = war(3);
  volley([[0, 1], [62, 63], [54, 55]]);
  const [mine, second, third] = tubs();
  assert.equal(mine.squares.slice(0, 2), '..');
  assert.equal(second.squares.slice(0, 2), 'xx');
  assert.equal(third.squares.slice(0, 2), 'xx');
  assert.equal(mine.squares.slice(62), 'oo');
  assert.equal(second.squares.slice(62), '..');
  assert.deepEqual([mine.score, second.score, third.score], [40, 0, 0]);
});

test('sinking everything ends the war, and wins it', () => {
  const { game, players, volley } = war(2);
  const toys = [0, 1, 2, 3, 8, 9, 10, 16, 17, 18, 24, 25];
  for (let i = 0; i < 4; i++) volley([toys.slice(3 * i, 3 * i + 3), [61 - 3 * i, 62 - 3 * i, 63 - 3 * i]]);
  assert.equal(game.tvView().scene, 'final');
  assert.deepEqual((game.tvView().data as any).scores.map((s: any) => [s.id, s.score]), [[players[0].id, 12 * 10 + 4 * 30 + 4 * 20], [players[1].id, 0]]);
});

test('the big splash works once, and nobody fires twice at what is known', () => {
  const { game, players, tubs, volley } = war(2);
  volley([[9, 40, 41], [61, 62, 63]], [0]);
  assert.deepEqual([1, 8, 9, 10, 17].map((s) => tubs()[1].squares[s]).join(''), 'xxxxx');
  assert.equal((game.playerView(players[0]).data as any).bigLeft, false);
  game.action(players[0], 'fire', { squares: [9, 50, 51], big: true });
  assert.equal((game.playerView(players[0]).data as any).done, false);
  volley([[27, 50, 51], [58, 59, 60]], [0]);
  assert.equal(tubs()[1].squares[26], '.');
});
