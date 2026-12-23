import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { WORDS } from '../src/games/agents/words.ts';
import type { AgentsPhoneBoard } from '../src/games/agents/view.ts';
import { crew, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { agents } = await import('../src/games/agents/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
});

function begin(count: number) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players);
  const game = agents.create(ctx, undefined);
  game.start();
  game.skip();
  if (count > 3) players.forEach((p) => game.action(p, 'ready', undefined));
  const view = (i: number) => game.playerView(players[i]).data as AgentsPhoneBoard;
  const chief = () => players.findIndex((_, i) => view(i).chief && view(i).myTurn);
  const guessers = () => players.filter((_, i) => !view(i).chief && view(i).myTurn);
  /** Everybody in the team points at the first card of a kind, as seen on the chief's map. */
  const choose = (side: unknown) => {
    const cards = view(chief()).cards;
    const index = cards.findIndex((c) => c.side === side && !c.revealed);
    guessers().forEach((p) => game.action(p, 'point', index));
    mock.timers.tick(2300);
    return index;
  };
  const clue = (text: string, count = 1) => game.action(players[chief()], 'clue', { text, count });
  return { players, rejected, game, view, chief, guessers, choose, clue };
}

test('only chiefs see the map, and clues cannot use the board', () => {
  const { game, view, chief, rejected, clue, guessers } = begin(3);
  const other = [0, 1, 2].find((i) => i !== chief())!;
  assert.ok(view(chief()).cards.every((c) => c.side !== undefined));
  assert.ok(view(other).cards.every((c) => c.side === undefined));
  assert.ok(game.tvView().data.cards.every((c: any) => c.side === undefined));
  clue(view(0).cards[0].word);
  clue('two words');
  clue('');
  assert.equal(rejected.length, 2);
  clue('Zzyzx');
  assert.equal(game.tvView().data.phase, 'guess');
  assert.equal(guessers().length, 2);
});

test('three players win a mission by finding all seven words, and the trap ends it', () => {
  const { game, view, chief, choose, clue } = begin(3);
  clue('Zzyzx', 6);
  for (let i = 0; i < 7; i++) choose(0);
  assert.equal(game.tvView().data.phase, 'over');
  assert.equal(game.tvView().data.winner, 0);
  const first = chief();
  game.skip();
  assert.notEqual(chief(), first, 'somebody else gives the clues');
  clue('Zzyzx');
  choose('trap');
  assert.equal(game.tvView().data.trapped, true);
  assert.equal(view(0).winner, 'nobody');
});

test('teams have to agree, and a wrong word passes the turn', () => {
  const { game, view, players, guessers, choose, clue } = begin(6);
  const { turn } = game.tvView().data;
  clue('Zzyzx', 2);
  const [a, b] = guessers();
  game.action(a, 'point', 0);
  game.action(b, 'point', 1);
  mock.timers.tick(5000);
  assert.ok(game.tvView().data.cards.every((c: any) => !c.revealed));
  game.action(a, 'point', 0);
  game.action(b, 'point', 1);
  choose(1 - turn);
  mock.timers.tick(3000);
  assert.equal(game.tvView().data.turn, 1 - turn);
  assert.equal(game.tvView().data.phase, 'clue');
  assert.equal(players.filter((_, i) => view(i).chief).length, 2);
  clue('Zzyzx');
  choose('trap');
  assert.equal(game.tvView().data.winner, turn);
});

test('has enough short words', () => {
  assert.ok(WORDS.length >= 400);
  assert.ok(WORDS.filter((w) => w.easy).length >= 200);
  assert.equal(new Set(WORDS.map((w) => w.id)).size, WORDS.length);
  for (const w of WORDS) assert.ok(w.id.length <= 10, w.id);
});
