import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { letters } = await import('../src/games/letters/server.ts');
const { lettersFor, newPair, nextTo, reaches, solve } = await import('../src/games/letters/ladder.ts');
const { LEVELS } = await import('../src/games/letters/view.ts');
const { THINGS, WORDS } = await import('../src/games/letters/words.ts');
const { shuffle } = await import('../src/server/random.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(letters));

test('every word has its length, is there once, and things are words too', () => {
  for (const length of [3, 4]) {
    assert.ok(WORDS[length].every((w) => w.length === length));
    assert.equal(new Set(WORDS[length]).size, WORDS[length].length);
    assert.deepEqual(THINGS[length].filter((w) => !WORDS[length].includes(w)), []);
  }
});

test('every round has a pair with exactly the wanted distance', () => {
  for (const { letters: length, steps } of LEVELS) {
    for (let i = 0; i < 10; i++) {
      const { from, to } = newPair(steps, shuffle(THINGS[length]));
      const route = solve(from, to)!;
      assert.equal(route.length, steps);
      assert.ok(reaches(from, to, route));
    }
  }
});

test('only steps of one letter count, and only through words', () => {
  assert.ok(reaches('cat', 'dog', ['cot', 'dot', 'dog']));
  for (const route of [[], ['dog'], ['cot', 'dog'], ['cot', 'dot'], ['cat', 'cot', 'dot', 'dog'], ['caq', 'cat']]) assert.ok(!reaches('cat', 'dog', route), route.join());
  assert.ok(lettersFor('cat', 0).includes('h'));
  assert.ok(!lettersFor('cat', 0).includes('c'));
  assert.ok(nextTo('cat').every((w) => WORDS[3].includes(w)));
});

test('a phone cannot invent a way', () => {
  const [player] = crew(1);
  const game = letters.create(fakeContext([player]).ctx, undefined);
  game.start();
  game.skip();
  const view = () => game.playerView(player).data as any;
  const { from, to } = view();
  for (const route of [[to], 'cat', [3], null, [[to]]]) game.action(player, 'route', route);
  assert.equal(view().best, undefined);
  game.action(player, 'route', solve(from, to));
  assert.ok(view().perfect);
  game.dispose();
});
