import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { offersFor, optionsFor, thinking } = await import('../src/games/thinking/server.ts');
const { differ, fits, THINGS } = await import('../src/games/thinking/things.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(thinking));

test('every two things have a question that tells them apart', () => {
  assert.ok(THINGS.length >= 200);
  assert.equal(new Set(THINGS.map((t) => t.id)).size, THINGS.length);
  THINGS.forEach((a, i) => THINGS.slice(i + 1).forEach((b) => assert.ok(differ(a, b).length, `${a.id} and ${b.id}`)));
});

test('the offered questions lead to a few things, and the thing itself is always one of them', () => {
  let left = 0;
  for (const thing of THINGS) {
    const asked: Parameters<typeof offersFor>[1] = [];
    for (let i = 0; i < 12; i++) {
      const [q] = offersFor(thing, asked);
      if (!q) break;
      asked.push({ q, answer: thing.answers[q], by: 'p0' });
    }
    assert.ok(fits(thing, asked));
    left += THINGS.filter((t) => fits(t, asked)).length;
    const options = optionsFor(thing, asked);
    assert.ok(options.includes(thing.id));
    assert.equal(new Set(options).size, 6);
  }
  assert.ok(left / THINGS.length < 8, `${left / THINGS.length} left on average`);
});

test('an early guess is worth more, and a wrong one costs points and a turn', () => {
  const players = crew(2);
  const things = THINGS.slice(0, 2);
  const game = thinking.create(fakeContext(players).ctx, things) as any;
  game.start();
  game.skip();
  mock.timers.tick(1300);
  const [asker, other] = game.asker === players[0] ? players : [players[1], players[0]];
  game.action(other, 'ask', game.offers[0]);
  assert.equal(game.asked.length, 0);
  game.action(asker, 'ask', game.offers[0]);
  game.action(other, 'guess', 'Piano');
  game.action(other, 'guess', things[0].id);
  assert.equal(game.seatOf(other).solvedAt, undefined);
  game.action(asker, 'guess', things[0].id);
  assert.equal(game.seatOf(asker).points, 120);
  mock.timers.tick(3500);
  game.action(other, 'ask', game.offers[0]);
  game.action(other, 'guess', things[0].id);
  assert.equal(game.seatOf(other).points, 100);
  mock.timers.tick(3500);
  assert.equal(game.stage, 'reveal');
  assert.equal(game.board.of(asker), 120);
  game.dispose();
});
