import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { friends } from '../src/games/friends/server.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

/** P0 starts. The hands are fixed, because the deal is random. */
function table(...hands: string[][]) {
  const players = crew(hands.length);
  const { ctx } = fakeContext(players);
  const game = friends.create(ctx, undefined) as any;
  hands.forEach((hand, i) => (game.seat(players[i]).hand = [...hand]));
  game.active = players[0];
  game.start();
  game.skip();
  const data = () => game.tvView().data;
  const seat = (i: number) => data().seats[i];
  const act = (i: number, action: string, value?: unknown) => game.action(players[i], action, value);
  return { players, game, data, seat, act };
}

const none = ['lawyer', 'lawyer'];

test('ends at every size, whether people play or not', () => endsAtEverySize(friends));

test('a lie that nobody doubts works', () => {
  const { game, data, seat, act } = table(none, none, none);
  act(0, 'move', { kind: 'tax' });
  act(0, 'accept');
  act(1, 'accept');
  assert.equal(data().phase, 'react');
  act(2, 'accept');
  assert.equal(seat(0).coins, 5);
  wait(3);
  assert.equal(data().turn, 'p1');
  act(1, 'move', { kind: 'exile', target: 'p0' });
  assert.equal(data().phase, 'turn', 'too expensive');
  game.dispose();
});

test('a caught liar gets the coins back but loses a friend', () => {
  const { game, data, seat, act } = table(none, none, none);
  game.dev('rich');
  act(0, 'move', { kind: 'scandal', target: 'p1' });
  assert.equal(seat(0).coins, 4);
  act(2, 'doubt');
  assert.deepEqual([data().doubt.honest, seat(0).coins], [false, 7]);
  wait(4);
  act(0, 'drop', 'lawyer');
  assert.deepEqual(seat(0).lost, ['lawyer']);
  wait(3);
  assert.deepEqual([data().turn, seat(1).friends], ['p1', 2]);
  game.dispose();
});

test('whoever doubts the truth loses a friend, and the target can still stop the move', () => {
  const { game, data, seat, act } = table(['reporter', 'banker'], none, none);
  game.dev('rich');
  act(0, 'move', { kind: 'scandal', target: 'p1' });
  act(2, 'block', 'lawyer');
  assert.equal(data().phase, 'react', 'only the target can stop a scandal');
  act(1, 'doubt');
  wait(4);
  act(1, 'drop', 'lawyer');
  wait(3);
  assert.equal(data().phase, 'react');
  act(2, 'doubt');
  assert.equal(data().phase, 'react', 'it was proven already');
  act(1, 'block', 'lawyer');
  act(0, 'accept');
  act(2, 'accept');
  assert.equal(data().phase, 'result');
  wait(3);
  assert.deepEqual([data().turn, seat(1).friends, seat(0).coins], ['p1', 1, 4]);
  game.dispose();
});

test('a lie to stop a scandal can cost both friends', () => {
  const { game, data, seat, act } = table(none, ['banker', 'thief'], none);
  game.dev('rich');
  act(0, 'move', { kind: 'scandal', target: 'p1' });
  act(1, 'block', 'lawyer');
  act(0, 'doubt');
  wait(4);
  act(1, 'drop', 'thief');
  wait(3);
  assert.equal(seat(1).friends, 0);
  wait(3);
  assert.equal(data().turn, 'p2');
  game.dispose();
});

test('a swap keeps as many friends as before, and the TV does not tell', () => {
  const { players, game, data, seat, act } = table(['diplomat', 'banker'], none, none);
  act(0, 'move', { kind: 'swap' });
  act(1, 'accept');
  act(2, 'accept');
  const { hand } = game.playerView(players[0]).data;
  assert.deepEqual([hand.length, seat(0).friends], [4, 2]);
  act(0, 'keep', [3, 3]);
  assert.equal(data().phase, 'swap');
  act(0, 'keep', [0, 3]);
  assert.deepEqual(game.playerView(players[0]).data.hand, [hand[0], hand[3]]);
  game.dispose();
});
