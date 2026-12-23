import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { ahead, BOARDS, distance } from '../src/games/board/boards.ts';
import { PRICE, START_COINS, TRAP_PAYS } from '../src/games/board/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { board } = await import('../src/games/board/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function begin(count: number, map = BOARDS[0]) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = board.create(ctx, map) as any;
  game.start();
  game.skip();
  const data = () => game.tvView().data;
  const until = (ready: () => boolean) => {
    for (let i = 0; i < 3000 && !ready(); i++) mock.timers.tick(100);
    assert.ok(ready(), JSON.stringify(data()).slice(0, 200));
  };
  until(() => data().step === 'roll');
  /** Everybody else stays on a coin space, far from everything. */
  const roll = (steps: number[]) => players.forEach((p, i) => {
    game.plans.get(p).dice = [steps[i]];
  });
  return { players, game, data, until, roll, seat: (i: number) => game.seat(players[i]), phone: (i: number) => game.playerView(players[i]).data };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(board));

test('every space of every board leads around, and each board has one pair of warps', () => {
  for (const map of BOARDS) {
    for (let i = 0; i < map.spaces.length; i++) assert.ok(distance(map, 0, i) < 40 && distance(map, i, 0) < 40, `${map.id} ${i}`);
    assert.equal(map.spaces.filter((s) => s.type === 'warp').length, 2);
  }
});

test('passing the trophy with enough coins buys it, and the piece moves on', () => {
  const { game, data, until, roll, seat } = begin(2);
  const [first, second, third] = ahead(game.board, 0, 3);
  game.trophy = first;
  seat(0).coins = PRICE;
  roll([2, 1]);
  game.move();
  until(() => data().now?.kind === 'trophy');
  assert.deepEqual([seat(0).trophies, seat(0).coins, seat(0).at], [1, 0, first]);
  until(() => seat(0).at === second);
  assert.notEqual(game.trophy, first);
  assert.ok(seat(1).trophies === 0 && seat(0).at !== third);
  game.dispose();
});

test('a trap makes others pay its owner, a banana stops them, and an umbrella saves them once', () => {
  const { players, game, data, until, roll, seat } = begin(3);
  const path = ahead(game.board, 0, 6);
  game.trophy = ahead(game.board, 0, 20)[19];
  game.traps = [{ at: path[1], by: 'p2' }, { at: path[2], by: 'p2' }];
  game.bananas = [{ at: path[4], by: 'p2' }];
  seat(1).items = ['umbrella'];
  roll([2, 3, 6]);
  game.move();
  until(() => data().step !== 'show' || data().now?.kind === 'slip');
  assert.equal(seat(0).coins, START_COINS - TRAP_PAYS);
  assert.deepEqual([seat(1).coins, seat(1).items], [START_COINS, []]);
  assert.equal(seat(2).at, path[4]);
  assert.deepEqual([game.traps, game.bananas], [[], []]);
  assert.equal(players.length, 3);
  game.dispose();
});

test('nobody else sees an item, a bet or an offer before it matters', () => {
  const { players, game, data, seat, phone, until } = begin(3);
  seat(0).items = ['glove'];
  game.action(players[0], 'use', { item: 'glove', target: 'p0' });
  assert.equal(phone(0).plan.item, undefined, 'nobody steals from themselves');
  game.action(players[0], 'use', { item: 'glove', target: 'p1' });
  assert.equal(phone(0).plan.target, 'p1');
  assert.ok([data(), phone(1), phone(2)].every((view) => !JSON.stringify(view).includes('"target"')));
  game.openContest('bet');
  until(() => data().stage === 'bet');
  game.action(players[0], 'bet', 5);
  assert.ok(data().seats[0].ready && data().seats[0].bet === undefined);
  assert.equal(phone(0).me.bet, 5);
  game.dispose();
});

test('the better player of a duel takes the coins, and a lost bet is gone', () => {
  const { players, game, data, until, seat } = begin(2);
  game.duels = [{ by: players[0], rival: players[1], stake: 5 }];
  game.openContest('bet');
  until(() => data().stage === 'bet');
  for (const p of players) game.action(p, 'bet', 5);
  for (let i = 0; i < 3; i++) {
    until(() => data().stage === 'play');
    game.action(players[0], 'result', 'fail');
    game.action(players[1], 'result', 'win');
    until(() => data().stage !== 'play');
  }
  until(() => data().stage === 'done');
  assert.deepEqual([seat(0).coins, seat(1).coins], [0, START_COINS + 3 + 5 + 5]);
  assert.equal(data().duels[0].winner, 'p1');
  game.dispose();
});

test('in the race everybody plays on alone, and each result counts once', () => {
  const { players, game, data, until, phone } = begin(3);
  game.openContest('race');
  until(() => data().stage === 'race');
  for (let at = 0; at < 4; at++) {
    game.action(players[0], 'result', { at, result: 'win' });
    game.action(players[0], 'result', { at, result: 'win' });
  }
  assert.equal(phone(0).me.wins, 4);
  assert.equal(data().stage, 'race');
  mock.timers.tick(1000);
  game.action(players[1], 'result', { at: 0, result: 'fail' });
  assert.deepEqual([phone(1).race.at, phone(1).me.wins], [1, 0]);
  for (let at = 1; at < 5; at++) game.action(players[1], 'result', { at, result: 'win' });
  assert.equal(data().stage, 'done', 'the last one has nothing left to win');
  assert.deepEqual(data().seats.map((s: any) => s.place), [1, 2, 3]);
  game.dispose();
});
