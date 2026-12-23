import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { QUESTIONS } from '../src/games/knows/questions.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { knows } = await import('../src/games/knows/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('ends at every size, whether people play or not', () => endsAtEverySize(knows));

test('good guesses, being sure and being predictable score', () => {
  const players = crew(4);
  const { ctx } = fakeContext(players);
  const game = knows.create(ctx, knows.prepare!().content);
  game.start();
  game.skip();
  for (let i = 0; i < 2; i++) for (const p of players) game.action(p, 'answer', 2);
  const star = players.find((p) => p.id === game.tvView().data.ask.star)!;
  const [right, sure, wrong] = players.filter((p) => p !== star);
  game.action(star, 'pick', { option: 2 });
  assert.ok(!('truth' in JSON.parse(JSON.stringify(game.playerView(right).data))), 'guessers cannot see the answer');
  game.action(right, 'pick', { option: 2 });
  game.action(sure, 'pick', { option: 2, sure: true });
  game.action(wrong, 'pick', { option: 1, sure: true });
  assert.equal(game.tvView().data.answer, undefined, 'the answer stays secret during the drum roll');
  mock.timers.tick(3000);
  const scoreOf = (p: any) => game.tvView().data.scores.find((s: any) => s.id === p.id).score;
  assert.deepEqual([right, sure, wrong, star].map(scoreOf), [1000, 2000, -500, 650]);
  assert.equal(game.playerView(sure).data.canBeSure, false);
  game.dispose();
});

test('has enough different questions', () => {
  assert.ok(QUESTIONS.length >= 200, String(QUESTIONS.length));
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
  for (const q of QUESTIONS) assert.equal(new Set(q.options).size, 4, q.text);
});
