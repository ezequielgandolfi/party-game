import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import type { CountPhone, CountTv } from '../src/games/count/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { CountGame, count } = await import('../src/games/count/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** Two players at the start of level 2, with 10 and 40 against 20 and 30. */
function levelTwo() {
  const players = crew(2);
  const { ctx } = fakeContext(players);
  const game = new CountGame(ctx, () => [10, 40, 20, 30]);
  const tv = () => game.tvView().data as CountTv;
  const cards = (i: number) => (game.playerView(players[i]).data as CountPhone).cards;
  const ready = () => players.forEach((p) => game.action(p, 'ready', undefined));
  game.start();
  mock.timers.tick(2000);
  ready();
  game.action(players[0], 'play', 10);
  game.action(players[1], 'play', 40);
  mock.timers.tick(6000);
  ready();
  return { game, players, tv, cards };
}

test('Quiet Countdown ends at every size, whether people play or not', () => endsAtEverySize(count));

test('playing over a lower card costs a life and drops the lower cards', () => {
  const { game, players, tv, cards } = levelTwo();
  const { lives } = tv();
  game.action(players[0], 'play', 40);
  assert.deepEqual(cards(0), [10, 40], 'only the lowest card can be played');
  game.action(players[1], 'play', 20);
  assert.equal(tv().lives, lives - 1);
  assert.deepEqual(tv().gone, [{ id: 'p0', card: 10 }]);
  game.action(players[1], 'play', 30);
  assert.deepEqual(cards(1), [30], 'nobody plays while Norbert comments');
  mock.timers.tick(5000);
  game.action(players[1], 'play', 30);
  game.action(players[0], 'play', 40);
  assert.match(game.tvView().scene, /^clear-2/);
});

test('focus needs everybody, and drops the lowest card of each', () => {
  const { game, players, tv, cards } = levelTwo();
  const { focus } = tv();
  game.action(players[0], 'focus', undefined);
  assert.deepEqual(tv().raised, ['p0']);
  game.action(players[1], 'focus', undefined);
  assert.equal(tv().focus, focus - 1);
  assert.deepEqual([cards(0), cards(1)], [[40], [30]]);
});

test('the level waits for a lost phone, and then goes on without its cards', () => {
  const { game, players, tv, cards } = levelTwo();
  players[0].connected = false;
  game.presence(players[0]);
  game.action(players[1], 'play', 20);
  assert.equal(tv().stage, 'paused');
  assert.deepEqual(cards(1), [20, 30]);
  mock.timers.tick(46_000);
  assert.equal(tv().stage, 'play');
  assert.deepEqual(cards(0), []);
});
