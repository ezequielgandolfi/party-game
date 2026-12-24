import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { idea } = await import('../src/games/idea/server.ts');
const { chooseNext, IDS, minigame } = await import('../src/games/idea/minigames.ts');
const { saveRecord } = await import('../src/server/records.ts');
type Kind = (typeof IDS)[number];

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function begin(count: number) {
  const players = crew(count);
  const game = idea.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  const phone = (i: number) => game.playerView(players[i]).data as any;
  /** Until the mini-game of the next round can be played. */
  const play = () => {
    for (let i = 0; i < 300 && phone(0).stage === 'result'; i++) mock.timers.tick(100);
    for (let i = 0; i < 100 && phone(0).stage !== 'play'; i++) mock.timers.tick(100);
  };
  const result = (i: number, name: string, left = 0) => game.action(players[i], 'result', { result: name, left });
  return { game, players, phone, play, result };
}

test('it ends at every size, whether people play or not', () => endsAtEverySize(idea));

test('mini-games rest before they return, and a gesture never comes twice in a row', () => {
  for (let run = 0; run < 200; run++) {
    const played: Kind[] = [];
    for (let i = 0; i < 24; i++) {
      const next = chooseNext(played);
      assert.ok(!played.slice(-8).includes(next));
      if (i) assert.notEqual(minigame(next).gesture, minigame(played[i - 1]).gesture);
      played.push(next);
    }
  }
});

test('quick survivors get more, and touching what is forbidden never takes points below zero', () => {
  const { phone, play, result } = begin(3);
  play();
  const { steady } = minigame(phone(0).kind);
  result(0, 'win', 1);
  result(1, 'fail');
  result(2, 'wrong');
  assert.equal(phone(0).score, steady ? 125 : 150);
  assert.equal(phone(1).score, 0);
  assert.equal(phone(2).score, 0);
  play();
  result(0, 'wrong');
  assert.equal(phone(0).gained, -50);
});

test('nobody can claim more time than was left', () => {
  const { phone, play, result } = begin(2);
  do {
    play();
    if (!minigame(phone(0).kind).steady) break;
    result(0, 'fail');
    result(1, 'fail');
  } while (true);
  mock.timers.tick(Math.round(phone(0).ms * 0.8));
  result(0, 'win', 1);
  assert.ok(phone(0).gained < 125, String(phone(0).gained));
});

test('the last four rounds count double', () => {
  const { game, phone, play, result } = begin(2);
  game.dev('end');
  play();
  assert.equal(phone(0).round, 24);
  result(0, 'fail');
  result(1, 'win');
  assert.equal(phone(1).gained, minigame(phone(1).kind).steady ? 250 : 200);
});

test('records remember the best score of a name', () => {
  assert.deepEqual(saveRecord('x', 'Ana', 100), { best: 100, beaten: false });
  assert.deepEqual(saveRecord('x', 'ana ', 90), { best: 100, beaten: false });
  assert.deepEqual(saveRecord('x', 'Ana', 120), { best: 120, beaten: true });
  assert.deepEqual(saveRecord('y', 'Ana', 10), { best: 10, beaten: false });
});
