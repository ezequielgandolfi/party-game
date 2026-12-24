import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { disappoint, helpWith } = await import('../src/games/disappoint/server.ts');
const { LEVELS } = await import('../src/games/disappoint/questions.ts');
const { QUESTIONS } = await import('../src/games/monster/questions.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(disappoint));

test('there are enough questions, with four different answers, and none is also in Monster Trivia', () => {
  const all = LEVELS.flat();
  assert.ok(all.length >= 300 && LEVELS.every((l) => l.length >= 60));
  assert.equal(new Set(all.map((q) => q.id)).size, all.length);
  const known = new Set(Object.values(QUESTIONS).flat().map((q) => q.id));
  for (const q of all) {
    assert.equal(new Set([q.right, ...q.wrong]).size, 4, q.id);
    assert.ok(!known.has(q.id), q.id);
  }
});

test('the helps never take the right answer away, and add up to 100 percent', () => {
  for (let i = 0; i < 500; i++) {
    const half = helpWith('half', 2, [1]);
    assert.ok(half.kind === 'half' && half.struck.length === 1 && !half.struck.includes(2) && !half.struck.includes(1));
    const poll = helpWith('audience', 0, [3]);
    assert.ok(poll.kind === 'audience' && poll.shares[3] === 0 && poll.shares.reduce((a, b) => a + b, poll.bread) === 100);
    const friend = helpWith('friend', 0, [3]);
    assert.ok(friend.kind === 'friend' && friend.option !== 3);
  }
});

test('stopping keeps the prize, a wrong answer falls to the last safe step', () => {
  const players = crew(3);
  const game = disappoint.create(fakeContext(players).ctx, disappoint.prepare!().content) as any;
  game.start();
  game.skip();
  const answer = (choices: ('right' | 'wrong' | 'stop')[]) => {
    players.forEach((p, i) => (choices[i] === 'stop' ? game.action(p, 'stop') : game.action(p, 'answer', choices[i] === 'right' ? game.right : (game.right + 1) % 4)));
    mock.timers.tick(1000);
    mock.timers.tick(6000);
  };
  game.action(players[0], 'stop');
  assert.equal(game.isDone(players[0]), false);
  for (let i = 0; i < 3; i++) answer(['right', 'right', 'right']);
  answer(['right', 'wrong', 'stop']);
  const prizes = () => game.seats.map((s: any) => game.prizeOf(s));
  assert.deepEqual(prizes(), [80, 20, 40]);
  answer(['wrong', 'right', 'wrong']);
  assert.equal(game.stage, 'end');
  assert.deepEqual(players.map((p) => game.board.of(p)), [20, 30, 40]);
  game.dispose();
});
