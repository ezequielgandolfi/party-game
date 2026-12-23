import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { PAIRS } from '../src/games/dial/pairs.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { dial } = await import('../src/games/dial/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('ends at every size, whether people play or not', () => endsAtEverySize(dial));

test('close dials score for the guesser and for the clue', () => {
  const players = crew(4);
  const { ctx, rejected } = fakeContext(players);
  const game = dial.create(ctx, undefined);
  game.start();
  game.skip();
  const secrets = new Map(players.map((p) => [p.id, game.playerView(p).data.secret]));
  game.action(players[0], 'clue', 'number 7');
  assert.equal(rejected.length, 1);
  // The last player never writes, so there are only three clues.
  for (const p of players.slice(0, 3)) game.action(p, 'clue', `zz ${p.id.replace(/\d/, (d) => 'abc'[Number(d)])}`);
  game.skip();
  const { card } = game.tvView().data;
  assert.equal(card.of, 3);
  const { target } = secrets.get(card.giver);
  const guessers = players.filter((p) => p.id !== card.giver);
  const away = (by: number) => (target > 50 ? target - by : target + by);
  [0, 12, 40].forEach((by, i) => {
    game.action(guessers[i], 'dial', away(by));
    game.action(guessers[i], 'lock', undefined);
  });
  assert.equal(game.tvView().data.target, undefined, 'the target stays secret during the drum roll');
  mock.timers.tick(3000);
  const { scores, target: shown } = game.tvView().data;
  assert.equal(shown, target);
  const scoreOf = (id: string) => scores.find((s: any) => s.id === id).score;
  assert.deepEqual(guessers.map((p) => scoreOf(p.id)), [1000, 600, 0]);
  assert.equal(scoreOf(card.giver), 530);
  game.dispose();
});

test('has enough different pairs', () => {
  assert.ok(PAIRS.length >= 200, String(PAIRS.length));
  assert.ok(PAIRS.filter((p) => p.easy).length >= 120);
  assert.equal(new Set(PAIRS.map((p) => p.id)).size, PAIRS.length);
  assert.ok(PAIRS.every((p) => p.left && p.right));
});
