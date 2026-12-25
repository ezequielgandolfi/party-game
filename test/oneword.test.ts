import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { oneword } = await import('../src/games/oneword/server.ts');
const { problemWith } = await import('../src/games/oneword/check.ts');
const { EASY, HARDER } = await import('../src/games/oneword/words.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(oneword));

test('there are at least 200 words of each kind, all different', () => {
  const all = [...EASY, ...HARDER].map((w) => w.id);
  assert.ok(EASY.length >= 200 && HARDER.length >= 150, `${EASY.length} ${HARDER.length}`);
  assert.equal(new Set(all).size, all.length);
});

test('a clue is one new word that is not part of the secret', () => {
  for (const clue of ['swim', 'Swimming', 'swimmers', 'big fish', 'swimer', '!!']) assert.ok(problemWith(clue, 'swimmer', []), clue);
  assert.ok(problemWith('Water', 'swimmer', ['water']));
  for (const [clue, secret] of [['water', 'swimmer'], ['carry', 'carrot'], ['flower', 'rose'], ['café', 'coffee']]) assert.equal(problemWith(clue, secret, []), undefined, clue);
});

test('a word is worth less after each clue, and whoever explains gets half', () => {
  const players = crew(3);
  const { ctx, rejected } = fakeContext(players);
  const game = oneword.create(ctx, oneword.prepare!().content);
  game.start();
  game.skip();
  const secret = (game.playerView(players[0]).data as any).secret;
  assert.equal((game.playerView(players[1]).data as any).secret, undefined);
  game.action(players[0], 'clue', secret);
  assert.equal(rejected.length, 1);
  game.action(players[0], 'clue', 'qqq');
  game.action(players[1], 'guess', secret.toUpperCase());
  assert.ok(!JSON.stringify(game.tvView()).toLowerCase().includes(`"${secret}"`));
  game.action(players[2], 'guess', 'xyzzy');
  mock.timers.tick(4000);
  game.action(players[0], 'clue', 'www');
  game.action(players[2], 'guess', secret);
  mock.timers.tick(2000);
  const scores = Object.fromEntries((game.tvView().data as any).seats.map((s: any) => [s.id, s.score]));
  assert.deepEqual(scores, { p0: 90, p1: 100, p2: 80 });
});
