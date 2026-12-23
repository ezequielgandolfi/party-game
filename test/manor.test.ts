import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { manor } = await import('../src/games/manor/server.ts');
const { nextTo, ROOMS, ROUTE } = await import('../src/games/manor/house.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** Without staff. Everybody starts in the given rooms, and the count in the Observatory, so he goes to 1 and then 2. */
function evening(...rooms: number[]) {
  const players = crew(rooms.length);
  const game = manor.create(fakeContext(players).ctx, undefined);
  const inside = game as any;
  inside.staff = [];
  inside.count = 0;
  inside.guests.forEach((g: any, i: number) => Object.assign(g, { room: rooms[i], luck: 5, tricks: [], weapons: [{ id: 'soap', name: 'Soap', kind: 'fall', power: 4, room: 2 }] }));
  game.start();
  game.skip();
  game.skip();
  const data = () => game.tvView().data as any;
  const phone = (i: number) => game.playerView(players[i]).data as any;
  const until = (done: () => boolean) => {
    for (let i = 0; i < 600 && !done(); i++) mock.timers.tick(100);
    assert.ok(done());
  };
  const go = (...goals: (number | object)[]) => goals.forEach((g, i) => game.action(players[i], 'go', typeof g === 'number' ? { room: g } : g));
  /** Player 0 tries this, and the others give luck. */
  const attempt = (id: string, ...luck: number[]) => {
    until(() => data().phase === 'chance');
    game.action(players[0], 'attempt', id);
    until(() => data().stage === 'luck');
    luck.forEach((n, i) => game.action(players[i + 1], 'luck', n));
    until(() => data().stage === 'result');
  };
  return { players, game, inside, data, phone, until, go, attempt };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(manor));

test('the count can walk his whole route', () => {
  assert.equal(new Set(ROUTE).size, ROOMS.length);
  ROUTE.forEach((room, i) => assert.ok(nextTo(room).includes(ROUTE[(i + 1) % ROUTE.length])));
});

test('people move at most two rooms, unless they have a secret passage, and nobody else sees the goal', () => {
  const { players, game, inside, data, phone, go } = evening(1, 8, 8);
  go(11);
  go({ room: 11, trick: 'passage' });
  assert.equal(data().guests[0].ready, false);
  inside.guests[0].tricks = ['passage'];
  go({ room: 11, trick: 'passage' });
  assert.deepEqual([data().guests[0].ready, phone(0).goal], [true, 11]);
  assert.ok(!/goal|"trick"|passage/.test(JSON.stringify([data(), phone(1)])));
  game.action(players[1], 'go', { room: 8 });
  game.action(players[2], 'go', { room: 8 });
  assert.equal(data().trick.trick, 'passage');
});

test('somebody across an arch is a witness, except in the dark', () => {
  const lit = evening(1, 2, 8);
  lit.go(1, 2, 8);
  lit.until(() => lit.data().phase === 'search');
  assert.deepEqual(lit.phone(0).seenBy, ['p1']);
  lit.until(() => lit.data().phase === 'stroll');

  const dark = evening(1, 2, 8);
  dark.inside.guests[2].tricks = ['dark'];
  dark.go(1, 2, { room: 8, trick: 'dark' });
  dark.until(() => dark.data().phase === 'chance');
  assert.equal(dark.data().alone, 'p0');
});

test('enough luck saves the count, stays secret until the end, and is gone', () => {
  const { players, game, data, phone, until, go } = evening(1, 8, 8);
  go(1, 8, 8);
  until(() => data().phase === 'chance');
  game.action(players[1], 'attempt', 'soap');
  assert.equal(data().phase, 'chance', 'only whoever is alone with him');
  game.action(players[0], 'attempt', 'soap');
  until(() => data().stage === 'luck');
  const before = phone(1).luck;
  game.action(players[1], 'luck', before + 1);
  assert.deepEqual(data().decided, []);
  game.action(players[1], 'luck', 3);
  assert.deepEqual([data().decided, data().total, data().spent], [['p1'], 0, undefined]);
  assert.equal(phone(2).plot.given, undefined);
  game.action(players[2], 'luck', 1);
  until(() => data().stage === 'result');
  assert.deepEqual([data().result, data().spent.map((s: any) => s.luck)], ['saved', [3, 1]]);
  assert.deepEqual([phone(0).grudge, phone(1).luck], [1, before - 3]);
});

test('a plan that works costs an angel first, and wins without angels', () => {
  const first = evening(1, 8, 8);
  first.go(1, 8, 8);
  first.attempt('soap', 3, 0);
  assert.deepEqual([first.data().result, first.data().angels, first.phone(0).grudge], ['angel', 2, 3]);

  const last = evening(1, 8, 8);
  last.inside.angels = 0;
  last.go(1, 8, 8);
  last.attempt('push', 0, 0);
  assert.equal(last.data().result, 'gone');
  last.until(() => last.game.tvView().scene === 'final');
  assert.equal(last.data().places[0].id, 'p0');
});

test('the right room, a grudge and the night make a plan stronger', () => {
  const { inside, data, go, attempt } = evening(2, 8, 8);
  Object.assign(inside.guests[0], { grudge: 2 });
  inside.round = 13;
  go(2, 8, 8);
  attempt('soap', 0, 0);
  assert.deepEqual(data().strength, { weapon: 4, place: 2, grudge: 2, night: 1, total: 9 });
});
