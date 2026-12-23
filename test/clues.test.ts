import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { SECRETS } from '../src/games/clues/secrets.ts';
import { BANKS, blanksOf, givesAway, TEMPLATES } from '../src/games/clues/tiles.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { clues } = await import('../src/games/clues/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('ends at every size, whether people play or not', () => endsAtEverySize(clues));

function firstTurn() {
  const players = crew(4);
  const { ctx } = fakeContext(players);
  const game = clues.create(ctx, undefined);
  game.start();
  game.skip();
  const knower = players.find((p) => game.playerView(p).data.mine)!;
  const { text } = game.playerView(knower).data.choices[1];
  game.action(knower, 'choose', 1);
  // The phase starts once Norbert is quiet.
  mock.timers.tick(5000);
  return { game, players, knower, secret: text as string, guessers: players.filter((p) => p !== knower) };
}

test('builds a clue from the dealt tiles only', () => {
  const { game, knower, secret } = firstTurn();
  const machine = () => game.playerView(knower).data.machine;
  assert.equal(machine().secret, secret);
  game.action(knower, 'tile', 'It is a secret of mine');
  assert.equal(machine().draft, undefined);
  for (let i = 0; i < 3 && !game.tvView().data.sentences.length; i++) game.action(knower, 'tile', machine().tiles[0]);
  const [sentence] = game.tvView().data.sentences;
  assert.ok(sentence && !sentence.includes('{'));
  game.dispose();
});

test('the first right guess gets the most, and the turn ends once all have it', () => {
  const { game, players, knower, secret, guessers } = firstTurn();
  game.action(guessers[0], 'guess', 'zzzz');
  assert.equal(game.tvView().data.guesses[0].text, 'zzzz');
  guessers.forEach((p) => game.action(p, 'guess', secret.toUpperCase()));
  const { scores, secret: shown, guesses } = game.tvView().data;
  assert.equal(shown, secret);
  assert.ok(guesses.slice(1).every((g: any) => g.text === undefined), 'the TV never shows a right guess');
  const scoreOf = (id: string) => scores.find((s: any) => s.id === id).score;
  assert.deepEqual(guessers.map((p) => scoreOf(p.id)), [1000, 800, 650]);
  assert.ok(scoreOf(knower.id) > 1100);
  assert.equal(players.length, 4);
  game.dispose();
});

test('goes on without a knower who left', () => {
  const { game, knower } = firstTurn();
  knower.connected = false;
  game.presence(knower);
  mock.timers.tick(9000);
  assert.match(game.tvView().scene, /^reveal/);
  game.dispose();
});

test('has enough secrets, with enough tiles that do not give them away', () => {
  assert.ok(SECRETS.length >= 200, String(SECRETS.length));
  assert.ok(SECRETS.filter((s) => s.easy).length >= 120);
  assert.equal(new Set(SECRETS.map((s) => s.id)).size, SECRETS.length);
  for (const t of TEMPLATES) assert.ok(blanksOf(t).length && blanksOf(t).every((b) => BANKS[b]), t);
  for (const s of SECRETS) {
    for (const [name, words] of Object.entries({ ...BANKS, TEMPLATES })) {
      assert.ok(words.filter((w) => !givesAway(w, s)).length >= 14, `${s.id}: ${name}`);
    }
  }
});
