import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { dice } = await import('../src/games/dice/server.ts');

/** In small steps, so that timers can start other timers. */
const tick = (ms: number) => {
  for (let t = 0; t < ms; t += 100) mock.timers.tick(100);
};

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function begin(...cups: number[][]) {
  const players = crew(cups.length);
  const { ctx, rejected } = fakeContext(players);
  const game = dice.create(ctx, undefined);
  const inner = game as any;
  inner.active = players[0];
  game.start();
  game.skip();
  cups.forEach((cup, i) => inner.cups.set(players[i], cup));
  const seat = (i: number) => game.tvView().data.seats[i];
  const settle = () => tick(20_000);
  return { game, players, rejected, seat, settle };
}

test("Liar's Dice ends at every size, whether people play or not", () => endsAtEverySize(dice));

test('a bid must be higher, and only the active player can bid', () => {
  const { game, players, rejected } = begin([2, 2], [3, 3], [4, 4]);
  game.action(players[1], 'bid', { count: 5, face: 2 });
  assert.equal(game.tvView().data.bid, undefined);
  game.action(players[0], 'bid', { count: 2, face: 4 });
  game.action(players[1], 'bid', { count: 2, face: 3 });
  assert.equal(rejected.length, 1);
  game.action(players[1], 'bid', { count: 7, face: 3 });
  game.action(players[1], 'bid', { count: 2, face: 1 });
  assert.equal(game.tvView().data.bid.count, 2);
  game.action(players[1], 'bid', { count: 3, face: 2 });
  assert.equal(game.tvView().data.turn, 'p2');
});

test('ones are wild, and a wrong accusation costs a die', () => {
  const { game, players, seat, settle } = begin([1, 4], [4, 2], [1, 6]);
  game.action(players[0], 'bid', { count: 4, face: 4 });
  assert.equal(seat(0).faces, undefined, 'dice stay secret');
  game.action(players[1], 'call', undefined);
  settle();
  assert.deepEqual([0, 1, 2].map((i) => seat(i).dice), [2, 1, 2]);
  assert.equal(game.tvView().data.turn, 'p1', 'the loser starts');
});

test('whoever loses all dice is out, and predicts the next call', () => {
  const { game, players, seat, settle } = begin([6], [2, 2], [3, 3]);
  game.action(players[0], 'bid', { count: 4, face: 6 });
  game.action(players[1], 'call', undefined);
  settle();
  assert.equal(seat(0).out, true);
  assert.equal(game.tvView().data.turn, 'p1');
  game.action(players[1], 'bid', { count: 1, face: 2 });
  game.action(players[2], 'call', undefined);
  game.action(players[1], 'predict', true);
  assert.equal(game.tvView().data.phase, 'call', 'only those who are out predict');
  game.action(players[0], 'predict', true);
  assert.equal(game.tvView().data.phase, 'reveal');
});

test('plays for someone who lost the connection, after a moment', () => {
  const { game, players } = begin([6, 6], [2, 2]);
  players[0].connected = false;
  game.presence(players[0]);
  assert.equal(game.tvView().data.turn, 'p0');
  tick(6000);
  assert.deepEqual(game.tvView().data.bid, { count: 1, face: 6, by: 'p0' });
  assert.equal(game.tvView().data.turn, 'p1');
});
