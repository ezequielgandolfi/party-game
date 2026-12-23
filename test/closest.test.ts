import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { QUESTIONS } from '../src/games/closest/questions.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { closest } = await import('../src/games/closest/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('ends at every size, whether people play or not', () => endsAtEverySize(closest));

test('the closest guess and the chips on it score, and an exact guess scores double', () => {
  const players = crew(4);
  const { ctx } = fakeContext(players);
  const questions = [{ id: 'a', text: 'A?', answer: 100 }, { id: 'b', text: 'B?', answer: 50 }];
  const game = closest.create(ctx, questions);
  const step = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };
  const scores = () => players.map((p) => game.tvView().data.scores.find((s: any) => s.id === p.id).score);
  game.start();
  game.skip();
  game.action(players[0], 'guess', -4);
  [90, 120, 300, 90].forEach((v, i) => game.action(players[i], 'guess', v));
  game.action(players[0], 'bet', [90, 91]);
  assert.deepEqual(game.tvView().data.done, [], 'only the guesses on the table can get a bet');
  [[90, 90], [90, 300], [300, 300], [120, 120]].forEach((b, i) => game.action(players[i], 'bet', b));
  assert.equal(game.tvView().data.answer, undefined);
  step(3);
  assert.deepEqual(scores(), [2200, 600, 0, 1000]);
  step(6);
  players.forEach((p) => game.action(p, 'guess', 50));
  step(3);
  assert.deepEqual(scores(), [4200, 2600, 2000, 3000], 'nothing to bet on when all agree');
  game.dispose();
});

test('has enough different questions', () => {
  assert.ok(QUESTIONS.length >= 200, String(QUESTIONS.length));
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
  for (const q of QUESTIONS) assert.ok(Number.isInteger(q.answer) && q.answer < 1e9, q.text);
});
