import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { roll } = await import('../src/games/roll/server.ts');
const { choicesFor, climb, GROUND, HEIGHTS, shouldStop } = await import('../src/games/roll/ladders.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(roll));

const at = (now: [number, number][] = [], closed: number[] = [], safe = GROUND) => ({ safe, now: new Map(now), closed: new Set(closed) });

test('four dice make three different pairs, and a fourth climber stays on the ground', () => {
  assert.deepEqual(choicesFor(at(), [1, 2, 3, 6]), [[1, 7], [2, 6], [3, 5]]);
  assert.deepEqual(choicesFor(at(), [3, 3, 3, 3]), [[4, 4]]);
  assert.deepEqual(choicesFor(at([[0, 1], [1, 1]]), [1, 2, 3, 6]), [[1, 7], [2], [6], [3], [5]]);
  assert.deepEqual(choicesFor(at([[0, 1], [1, 1], [10, 1]]), [2, 3, 3, 4]), []);
});

test('closed ladders and the top cannot be climbed', () => {
  assert.deepEqual(choicesFor(at([], [4]), [3, 3, 3, 3]), []);
  const almost = GROUND.map((_, l) => (l === 4 ? HEIGHTS[4] - 1 : 0));
  assert.deepEqual(choicesFor(at([], [], almost), [3, 3, 3, 3]), [[4]]);
  const top = climb(at([], [], almost), [4]);
  assert.deepEqual(choicesFor(top, [3, 3, 3, 3]), []);
  assert.ok(shouldStop(top));
});

test('stopping keeps the steps, falling loses them, and the first at the top closes the ladder for everybody', () => {
  const players = crew(2);
  const game = roll.create(fakeContext(players).ctx, undefined) as any;
  game.start();
  game.skip();
  const [me, other] = game.seats;
  const turn = (ladders: [number, number][]) => {
    game.stage = 'decide';
    game.now = new Map(ladders);
  };
  other.safe = GROUND.map((_, l) => (l === 0 ? 2 : 0));
  turn([[0, HEIGHTS[0]], [5, 2]]);
  game.settle();
  assert.deepEqual([me.safe[0], me.safe[5], other.safe[0]], [HEIGHTS[0], 2, 0]);
  assert.equal(game.owners[0], me);
  mock.timers.tick(5000);
  assert.equal(game.seat, other);
  turn([[5, 4]]);
  game.fall();
  assert.equal(other.safe[5], 0);
  game.dispose();
});
