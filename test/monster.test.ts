import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { makePuzzle } from '../src/games/monster/puzzles.ts';
import { QUESTIONS } from '../src/games/monster/questions.ts';
import { crew, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { monster } = await import('../src/games/monster/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const ALL = Object.values(QUESTIONS).flat();

function begin(count = 2, junior = false) {
  const players = crew(count);
  players[0].junior = junior;
  const game = monster.create(fakeContext(players).ctx, monster.prepare!().content);
  game.start();
  game.skip();
  const answer = (i: number, right: boolean) => {
    const { text, options } = game.playerView(players[i]).data.question;
    const index = options.indexOf(ALL.find((q) => q.id === text)!.right);
    game.action(players[i], 'answer', right ? index : (index + 1) % 4);
  };
  const crewOf = (i: number) => game.tvView().data.crew.find((c: any) => c.id === players[i].id);
  const until = (scene: string) => {
    for (let i = 0; i < 600 && !game.tvView().scene.startsWith(scene); i++) mock.timers.tick(500);
    assert.ok(game.tvView().scene.startsWith(scene), `${game.tvView().scene} instead of ${scene}`);
  };
  return { players, game, answer, crewOf, until };
}

test('right answers earn coins, wrong ones lead to a minigame, and doing nothing there gets you eaten', () => {
  const { players, game, answer, crewOf, until } = begin();
  answer(0, true);
  answer(1, false);
  assert.equal(crewOf(0).coins, 100);
  until('explain');
  assert.deepEqual(game.tvView().data.minigame.players, ['p1']);
  until('verdict');
  assert.equal(crewOf(1).ghost, true);
  assert.equal(game.playerView(players[1]).data.fate, 'eaten');
  until('question');
  answer(0, true);
  answer(1, true);
  assert.equal(crewOf(1).ghost, false, 'a right answer brings ghosts back');
  until('question-2');
});

test('juniors get their own questions', () => {
  const { players, game } = begin(2, true);
  const text = (i: number) => game.playerView(players[i]).data.question.text;
  assert.ok(QUESTIONS.easy.some((q) => q.id === text(0)));
  assert.ok(QUESTIONS.medium.some((q) => q.id === text(1)));
  assert.equal(game.tvView().data.questions.length, 2);
});

test('sneaking works while the monster sleeps, and moving in front of it does not', () => {
  const { players, game, until } = begin(3);
  game.dev('sneak');
  until('sneak');
  const [a, b] = game.tvView().data.minigame.players.map((id: string) => players.find((p) => p.id === id)!);
  game.action(b, 'hold', true);
  for (let i = 0; i < 200 && game.tvView().scene.startsWith('sneak'); i++) {
    game.action(a, 'hold', game.tvView().data.minigame.data.eyes === 'shut');
    mock.timers.tick(200);
  }
  until('verdict');
  const fate = (id: string) => game.tvView().data.verdict.find((v: any) => v.id === id).fate;
  assert.deepEqual([fate(a.id), fate(b.id)], ['survived', 'eaten']);
});

test('the memory game accepts only the right sequence', () => {
  const { players, game, until } = begin(3);
  game.dev('memory');
  until('memory');
  const { sequence } = game.tvView().data.minigame.data;
  assert.equal(game.playerView(players[0]).data.minigame.stage, 'show');
  mock.timers.tick(1200 + sequence.length * 800);
  const [a, b] = game.tvView().data.minigame.players.map((id: string) => players.find((p) => p.id === id)!);
  for (const pad of sequence) game.action(a, 'pad', pad);
  game.action(b, 'pad', (sequence[0] + 1) % 4);
  assert.match(game.tvView().scene, /^verdict/);
  assert.deepEqual(game.tvView().data.verdict.map((v: any) => v.fate).sort(), ['eaten', 'survived']);
});

test('the chase is won by solving puzzles, and the slow ones get caught but keep running', () => {
  const { players, game, crewOf } = begin();
  game.dev('chase');
  game.skip();
  const run = () => game.playerView(players[0]).data.chase;
  for (let i = 0; i < 130 && game.tvView().scene === 'chase'; i++) {
    game.action(players[0], 'solve', { id: run().puzzle.id, option: 0 });
    mock.timers.tick(1000);
    if (i === 30) assert.equal(crewOf(1).ghost, true);
  }
  assert.equal(game.tvView().scene, 'final');
  assert.deepEqual(game.tvView().data.winners, ['p0']);
});

test('puzzles have one right answer among three different ones', () => {
  for (let i = 0; i < 4000; i++) {
    const { text, options, right } = makePuzzle(i % 2 === 0);
    assert.equal(new Set(options).size, 3, text);
    assert.ok(options.includes(right), text);
  }
});

test('every question has four different options and is asked once', () => {
  assert.ok(ALL.length >= 300);
  assert.equal(new Set(ALL.map((q) => q.id)).size, ALL.length);
  for (const q of ALL) assert.equal(new Set([q.right, ...q.wrong]).size, 4, q.id);
});
