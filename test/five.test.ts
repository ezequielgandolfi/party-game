import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { KIND_IDS, makeChallenge, SHOUTS } from '../src/games/five/challenges.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { five } = await import('../src/games/five/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('ends at every size, whether people play or not', () => endsAtEverySize(five));

test('every challenge can be won, and Norbert knows what to shout', () => {
  assert.ok(KIND_IDS.length >= 15);
  for (const id of KIND_IDS) {
    for (let i = 0; i < 300; i++) {
      const c = makeChallenge(id, i % 8);
      assert.ok(SHOUTS.includes(c.text), c.text);
      if (c.way !== 'pick') continue;
      assert.ok(c.right!.length && c.right!.every((at) => c.items![at] !== undefined), id);
      const good = c.right!.map((at) => c.items![at]);
      const bad = c.items!.filter((_, at) => !c.right!.includes(at));
      assert.ok(good.every((item) => !bad.includes(item)), `${id} has a wrong answer that looks right`);
    }
  }
});

test('three failures put a player out, and three wins in a row bring them back once', () => {
  const [a, b, c] = crew(3);
  const { ctx } = fakeContext([a, b, c]);
  const game = five.create(ctx, undefined);
  game.start();
  game.skip();
  const round = (loser?: object) => {
    game.skip();
    for (const p of [a, b, c]) game.action(p, 'result', p === loser ? 'fail' : 'win');
    assert.equal(game.tvView().data.stage, 'result');
    const lives = game.tvView().data.seats.map((s: any) => s.lives);
    game.skip();
    return lives;
  };
  assert.deepEqual(round(c), [3, 3, 2]);
  round(c);
  assert.deepEqual(round(c), [3, 3, 0]);
  round();
  round();
  assert.deepEqual(round(), [3, 3, 1]);
  round(c);
  for (let i = 0; i < 3; i++) round();
  assert.equal(game.tvView().data.seats[2].lives, 0, 'only once');
  for (let i = 0; i < 3; i++) round(b);
  assert.deepEqual(game.tvView().data.places.map((p: any) => [p.id, p.place]), [['p0', 1], ['p1', 2], ['p2', 3]]);
  game.dispose();
});

test('a round that would leave nobody costs nothing', () => {
  const [a, b] = crew(2);
  const { ctx } = fakeContext([a, b]);
  const game = five.create(ctx, undefined);
  game.start();
  game.skip();
  for (let i = 0; i < 3; i++) {
    game.skip();
    for (const p of [a, b]) game.action(p, 'result', 'fail');
    game.skip();
  }
  assert.deepEqual(game.tvView().data.seats.map((s: any) => s.lives), [1, 1]);
  game.dispose();
});
