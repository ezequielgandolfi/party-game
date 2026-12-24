import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { town } = await import('../src/games/town/server.ts');
const { GOALS } = await import('../src/games/town/goals.ts');
const { build, EMPTY, worth } = await import('../src/games/town/plan.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** A town from its first rows. */
const draw = (...rows: string[]) => rows.map((r) => r.padEnd(6, '.')).join('').padEnd(36, '.');
const goal = (id: string) => GOALS.find((g) => g.id === id)!;

test('it ends at every size, whether people play or not', () => endsAtEverySize(town));

test('what a town is worth depends on who lives next to whom', () => {
  assert.equal(worth(draw('hr')), 3 + 1);
  assert.equal(worth(draw('h')), 1);
  assert.equal(worth(draw('rhf')), 1 + 1 + 4);
  assert.equal(worth(draw('fhf')), 8, 'a house is never worth less than nothing');
  assert.equal(worth(draw('hsh')), 1 + 4 + 1);
  assert.equal(worth(draw('hps', '.p')), 1 + 2 + 0);
  assert.equal(worth(draw('ww')), 4);
  assert.equal(worth(draw('rr.r', '.r')), 3);
});

test('a piece needs two empty tiles inside the town', () => {
  assert.equal(build(EMPTY, 'hr', 5, 0), undefined);
  assert.equal(build(EMPTY, 'hr', 0, 3), undefined);
  assert.equal(build(draw('.h'), 'hr', 0, 0), undefined);
  assert.equal(build(EMPTY, 'hr', 7, 2), draw('', 'rh'));
});

test('goals', () => {
  assert.ok(goal('across').met(draw('rr', '.rrrrr')));
  assert.ok(!goal('across').met(draw('rr', '..rrrr')));
  assert.ok(goal('everything').met(draw('rhpsfw')));
  assert.ok(goal('block').met(draw('.hh', '.hh')));
  assert.ok(!goal('block').met(draw('hh', '.hh')));
  assert.ok(goal('poison').met(draw('wfw')));
  assert.ok(goal('diagonal').met(draw('h', '.h', '..h', '...h', '....h', '.....h')));
  assert.ok(goal('diagonal').met(draw('.....h', '....h', '...h', '..h', '.h', 'h')));
});

test('the first to reach a goal gets more than the ones who follow', () => {
  const players = crew(3);
  const content = { goals: [goal('smoke')] };
  const game = town.create(fakeContext(players).ctx, content);
  game.start();
  game.skip();
  (game as any).pairs = Array.from({ length: 24 }, () => 'ff');
  const put = (i: number, cell: number, turn: number, round: number) => game.action(players[i], 'build', { offer: 0, cell, turn, round });
  const by = () => (game.tvView().data as any).goals[0].by;
  (game as any).pairs[0] = 'hf';
  game.action(players[0], 'build', { offer: 1, cell: 0, turn: 0, round: 1 });
  put(1, 0, 0, 1);
  put(2, 0, 0, 1);
  assert.deepEqual(by(), [{ id: 'p0', points: 6 }]);
  mock.timers.tick(5000);
  put(1, 6, 0, 1);
  assert.equal((game.playerView(players[1]).data as any).me.done, false, 'a tap for the last turn does not count');
  put(1, 6, 0, 2);
  put(0, 6, 0, 2);
  put(2, 30, 0, 2);
  assert.deepEqual(by().map((b: any) => b.points), [6, 3, 3]);
});
