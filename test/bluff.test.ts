import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { FACTS } from '../src/games/bluff/facts.ts';
import { normalize } from '../src/server/text.ts';
import { crew, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { bluff } = await import('../src/games/bluff/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
});

function begin(count = 3, speech = 0) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players, speech);
  const game = bluff.create(ctx, bluff.prepare!().content);
  game.start();
  game.skip();
  const fact = () => FACTS.find((f) => f.text === game.tvView().data.text)!;
  const optionId = (text: string) => game.tvView().data.options.find((o: any) => o.text === text).id;
  const scoreOf = (i: number) => game.tvView().data.scores.find((s: any) => s.id === players[i].id).score;
  return { players, rejected, game, fact, optionId, scoreOf };
}

test('scores the truth and every fooled player, and offers at least five options', () => {
  const { players, game, fact, optionId, scoreOf } = begin();
  players.forEach((p, i) => game.action(p, 'lie', `lie ${i}`));
  assert.equal(game.tvView().data.options.length, 5);

  game.action(players[0], 'vote', optionId('lie 0'));
  assert.equal(game.playerView(players[0]).data.voted, undefined, 'own lie is not votable');

  game.action(players[0], 'vote', optionId(fact().truth));
  game.action(players[1], 'vote', optionId('lie 0'));
  game.action(players[2], 'vote', optionId('lie 0'));
  while (!game.tvView().scene.startsWith('scores')) mock.timers.tick(500);
  assert.deepEqual([0, 1, 2].map(scoreOf), [2000, 0, 0]);
});

test('rejects the truth, its alternatives and duplicates', () => {
  const { players, rejected, game, fact } = begin();
  const { truth, alts } = fact();
  for (const answer of [` The ${truth.toUpperCase()}! `, ...alts]) game.action(players[0], 'lie', answer);
  assert.equal(rejected.length, 1 + alts.length);
  game.action(players[0], 'lie', 'My Lie');
  game.action(players[1], 'lie', 'my lie!');
  assert.equal(rejected.length, 2 + alts.length);
});

test('plays to the end when nobody answers, without waiting for absent players', () => {
  const { players, game } = begin();
  players[2].connected = false;
  game.presence(players[2]);
  players.slice(0, 2).forEach((p, i) => game.action(p, 'lie', `x${i}`));
  assert.match(game.tvView().scene, /^vote/);
  for (let i = 0; i < 3000 && game.tvView().scene !== 'final'; i++) mock.timers.tick(500);
  assert.equal(game.tvView().scene, 'final');
});

test('no built-in decoy is secretly the truth or repeated', () => {
  for (const f of FACTS) {
    const all = [...f.decoys, f.truth].map(normalize);
    assert.equal(new Set(all).size, 5, f.id);
    assert.ok(f.text.includes('____'), f.id);
    for (const alt of f.alts) assert.ok(!f.decoys.map(normalize).includes(normalize(alt)), f.id);
  }
});

test('virtual players finish a round, and dev mode decides who wins', () => {
  const { players, game } = begin(10);
  for (const phase of ['lie', 'vote']) {
    for (let i = 0; i < 1000 && game.tvView().scene.startsWith(phase); i++) players.forEach((p) => game.autoplay(p));
  }
  assert.match(game.tvView().scene, /^reveal/);

  game.dev('round', players[4]);
  assert.match(game.tvView().scene, /^scores/);
  assert.equal(game.tvView().data.scores[0].id, 'p4');
  game.skip();
  game.dev('game', players[7]);
  assert.equal(game.tvView().scene, 'final');
  assert.equal(game.tvView().data.scores[0].id, 'p7');
  assert.ok(game.tvView().data.scores[0].score > game.tvView().data.scores[1].score);
});

test('fast players wait until Norbert has read the question', () => {
  const { players, game } = begin(3, 5000);
  mock.timers.tick(5000);
  players.forEach((p, i) => game.action(p, 'lie', `lie ${i}`));
  assert.match(game.tvView().scene, /^lie/);
  mock.timers.tick(5500);
  assert.match(game.tvView().scene, /^vote/);
});
