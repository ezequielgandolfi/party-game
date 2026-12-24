import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { lift } from '../src/games/lift/server.ts';
import { complaintsIn } from '../src/games/lift/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function table() {
  const players = crew(3);
  const game = lift.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  const data = () => game.tvView().data as any;
  const until = (phase: string) => {
    for (let i = 0; i < 300 && data().phase !== phase; i++) mock.timers.tick(100);
    assert.equal(data().phase, phase);
  };
  /** Puts these passengers in the lifts and in the hands, instead of what was dealt. */
  const deal = (lifts: number[][], hands: number[][]) => {
    (game as any).lifts = lifts;
    players.forEach((p, i) => (game as any).hands.set(p, hands[i]));
  };
  const send = (...cards: number[]) => cards.forEach((n, i) => game.action(players[i], 'send', n));
  const totals = () => players.map((p) => data().rows.find((r: any) => r.id === p.id).total);
  return { players, game, data, until, deal, send, totals };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(lift));

test('passengers enter from the lowest up, each behind the closest lower number', () => {
  const { game, data, deal, send, totals } = table();
  deal([[10], [20], [30]], [[33, 1], [12, 2], [29, 3]]);
  send(33, 12, 29);
  assert.deepEqual(data().rows.map((r: any) => r.card), [12, 29, 33]);
  for (let i = 0; i < 80; i++) mock.timers.tick(100);
  assert.deepEqual(data().lifts, [[10, 12], [20, 29], [30, 33]]);
  assert.deepEqual(totals(), [0, 0, 0]);
  game.dispose();
});

test('one passenger too many empties the lift, and its owner gets the complaints of those inside', () => {
  const { game, data, until, deal, send, totals } = table();
  const inside = [5, 10, 11];
  deal([inside, [20], [30]], [[14, 1], [22, 3], [31, 4]]);
  send(14, 22, 31);
  until('overload');
  assert.deepEqual(totals(), [0, 0, 0]);
  until('blame');
  assert.deepEqual(data().lifts[0], [14]);
  assert.deepEqual(totals(), [complaintsIn(inside), 0, 0]);
  assert.equal(complaintsIn(inside), 10);
  game.dispose();
});

test('the owner of a number that is too low chooses the lift, and nobody else, without waiting for the clock', () => {
  const { players, game, data, until, deal, send, totals } = table();
  deal([[10], [20, 22], [55]], [[3, 1], [23, 2], [60, 4]]);
  send(3, 23, 60);
  until('pick');
  game.action(players[1], 'take', 0);
  game.action(players[0], 'take', 7);
  assert.equal(data().phase, 'pick');
  assert.ok(game.tvView().timer!.endsIn > 5000);
  game.action(players[0], 'take', 2);
  assert.equal(data().phase, 'blame');
  assert.deepEqual(data().lifts, [[10], [20, 22], [3]]);
  assert.deepEqual(totals(), [7, 0, 0]);
  game.dispose();
});

test('nobody sees a choice before the reveal, and a player can only send their own', () => {
  const { players, game, data, deal } = table();
  deal([[10], [20], [30]], [[41, 1], [42, 2], [43, 3]]);
  game.action(players[0], 'send', 42);
  assert.equal(data().rows[0].ready, false);
  game.action(players[0], 'send', 41);
  assert.equal(data().rows[0].ready, true);
  // `faces` only picks the drawings, and may be 41 by chance.
  assert.doesNotMatch(JSON.stringify([{ ...data(), faces: 0 }, game.playerView(players[1]).data]), /\b41\b/);
  game.dispose();
});
