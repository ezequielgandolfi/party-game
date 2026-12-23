import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { sameAnswer } from '../src/games/brain/match.ts';
import { QUESTIONS } from '../src/games/brain/questions.ts';
import { crew, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { brain } = await import('../src/games/brain/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
});

function begin() {
  const players = crew(3);
  const game = brain.create(fakeContext(players).ctx, brain.prepare!().content);
  game.start();
  game.skip();
  const answer = (...texts: string[]) => texts.forEach((text, i) => game.action(players[i], 'answer', text));
  const agree = () => players.forEach((p) => game.action(p, 'ready', undefined));
  const groups = () => game.tvView().data.groups;
  const scoreOf = (i: number) => game.tvView().data.scores.find((s: any) => s.id === `p${i}`).score;
  return { players, game, answer, agree, groups, scoreOf };
}

test('forgives spelling, but not different words', () => {
  for (const [a, b] of [['A Sock', 'socks'], ['strawberries', 'Strawbery'], ['my dishes', 'the dish'], ['chocolate', 'choclate']]) {
    assert.ok(sameAnswer(a, b), `${a} = ${b}`);
  }
  for (const [a, b] of [['boat', 'goat'], ['cat', 'cap'], ['100 cookies', '200 cookies'], ['mother', 'brother']]) {
    assert.ok(!sameAnswer(a, b), `${a} != ${b}`);
  }
});

test('gives points for shared answers, also after joining them by hand', () => {
  const { players, game, answer, agree, groups, scoreOf } = begin();
  answer('Sofa', 'couch', 'Lamp');
  assert.equal(groups().length, 3);
  game.action(players[0], 'ready', undefined);
  game.action(players[1], 'join', [groups()[0].id, groups()[1].id]);
  assert.deepEqual(game.tvView().data.done, [], 'a change needs a new agreement');
  agree();
  assert.match(game.tvView().scene, /^reveal/);
  assert.deepEqual([0, 1, 2].map(scoreOf), [250, 250, 0]);
});

test('flip rounds reward unique answers, unless most of the others call them nonsense', () => {
  const { players, game, answer, agree, groups, scoreOf } = begin();
  game.dev('flip');
  answer('Apple', 'Apples', 'Xyzzy');
  const odd = groups().find((g: any) => g.members[0] === 'p2');
  game.action(players[0], 'object', odd.id);
  assert.equal(groups().find((g: any) => g.id === odd.id).struck, false);
  game.action(players[1], 'object', odd.id);
  assert.equal(groups().find((g: any) => g.id === odd.id).struck, true);
  game.action(players[1], 'object', odd.id);
  agree();
  assert.deepEqual([0, 1, 2].map(scoreOf), [0, 0, 500]);
});

test('has enough different questions', () => {
  assert.ok(QUESTIONS.length >= 200);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
});
