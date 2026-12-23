import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { carry, emptyTrack, ranking } from '../src/games/snails/race.ts';
import { snails } from '../src/games/snails/server.ts';
import { START_COINS, TRACK } from '../src/games/snails/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

const [ROCKET, BRENDA, KEVIN, DUCHESS, PICKLE] = [0, 1, 2, 3, 4];

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function derby(spaces: Record<number, number[]> = { 1: [ROCKET], 2: [BRENDA], 3: [KEVIN], 4: [DUCHESS], 5: [PICKLE] }) {
  const players = crew(3);
  const { ctx, rejected } = fakeContext(players);
  const game = snails.create(ctx, undefined);
  const inside = game as any;
  game.start();
  game.skip();
  inside.track = emptyTrack().map((_, space) => spaces[space] ?? []);
  const data = () => game.tvView().data as any;
  const until = (phase: string) => {
    for (let i = 0; i < 600 && inside.phase !== phase; i++) mock.timers.tick(100);
    assert.equal(inside.phase, phase);
  };
  const plan = (snail: number, steps: number) => (inside.planned = { snail, steps });
  const choose = (...choices: object[]) => choices.forEach((c, i) => game.action(players[i], 'choose', c));
  const purses = () => players.map((p) => data().rows.find((r: any) => r.id === p.id).coins - START_COINS);
  return { players, game, inside, data, until, plan, choose, purses, rejected };
}

const wait = { do: 'wait' };

test('ends at every size, whether people play or not', () => endsAtEverySize(snails));

test('a snail carries those on its back, and the highest is ahead', () => {
  const track = emptyTrack();
  track[3] = [ROCKET, BRENDA, KEVIN];
  track[5] = [DUCHESS, PICKLE];
  carry(track, BRENDA, 2);
  assert.deepEqual([track[3], track[5]], [[ROCKET], [DUCHESS, PICKLE, BRENDA, KEVIN]]);
  assert.deepEqual(ranking(track), [KEVIN, BRENDA, PICKLE, DUCHESS, ROCKET]);
});

test('the same ticket at the same time has the same price, and the next one is cheaper until it is sold out', () => {
  const { game, players, data, until, plan, choose } = derby();
  const ticket = { do: 'ticket', snail: PICKLE };
  plan(ROCKET, 1);
  choose(ticket, ticket, wait);
  assert.deepEqual(data().rows.map((r: any) => r.tickets.map((t: any) => t.pays)), [[5], [5], []]);
  for (const [snail, prices] of [[BRENDA, [5, 3]], [KEVIN, [5, 3, 2]]] as const) {
    until('choose');
    plan(snail, 1);
    choose(ticket, wait, wait);
    assert.deepEqual(data().rows[0].tickets.map((t: any) => t.pays), prices);
  }
  until('choose');
  game.action(players[0], 'choose', ticket);
  assert.equal(data().rows[0].ready, false);
  game.dispose();
});

test('a leg pays the price for the first snail, 1 for the second, and costs 1 for the others', () => {
  const { game, inside, until, choose, purses } = derby();
  choose(...[PICKLE, DUCHESS, ROCKET].map((snail) => ({ do: 'ticket', snail })));
  inside.waiting = [ROCKET];
  inside.planned = { snail: ROCKET, steps: 1 };
  until('pay');
  assert.deepEqual(purses(), [5, 1, -1]);
  game.dispose();
});

test('lettuce moves a snail ahead and salt moves it back, and both pay their owner', () => {
  for (const [kind, space] of [['lettuce', 9], ['salt', 7]] as const) {
    const { game, inside, until, plan, choose, purses } = derby();
    plan(PICKLE, 3);
    choose({ do: 'garden', kind, space: 8 }, { do: 'race', snail: ROCKET, on: 'last' }, { do: 'race', snail: ROCKET, on: 'last' });
    until('garden');
    assert.deepEqual(inside.track[space], [PICKLE]);
    assert.deepEqual(purses(), [2, 0, 0]);
    game.dispose();
  }
});

test('garden stuff needs an empty space ahead of the last snail, away from other garden stuff', () => {
  const { game, players, inside, choose, rejected } = derby();
  choose({ do: 'garden', kind: 'salt', space: 8 });
  for (const space of [0, 1, 5, 7, 8, 9, TRACK + 1, 'x']) game.action(players[1], 'choose', { do: 'garden', kind: 'salt', space });
  assert.equal(inside.pieces.length, 1);
  assert.equal(rejected.length, 7);
  game.action(players[1], 'choose', { do: 'garden', kind: 'lettuce', space: 10 });
  assert.equal(inside.pieces.length, 2);
  game.dispose();
});

test('race bets pay by the leg in which they were made, and nobody sees them before the end', () => {
  const { game, players, inside, data, until, plan, choose } = derby({ 1: [ROCKET], 2: [BRENDA], 3: [KEVIN], 4: [DUCHESS], 17: [PICKLE] });
  plan(PICKLE, 1);
  choose({ do: 'race', snail: PICKLE, on: 'first' }, { do: 'race', snail: BRENDA, on: 'last' });
  const secret = () => JSON.stringify([data(), game.playerView(players[2])]);
  assert.ok(!/"on"|"race","snail"/.test(secret()));
  choose(wait, wait, wait);
  assert.ok(!/"on"/.test(secret()));
  until('finish');
  assert.ok(!/"on"/.test(secret()));
  const before = players.map((p) => inside.scores.of(p));
  for (let i = 0; i < 200 && inside.opened < 2; i++) mock.timers.tick(100);
  assert.deepEqual(players.map((p, i) => inside.scores.of(p) - before[i]), [8, -1, 0]);
  game.dispose();
});

test('a choice stays secret until everybody has chosen', () => {
  const { game, players, data, choose } = derby();
  choose({ do: 'ticket', snail: KEVIN });
  assert.equal(data().rows[0].ready, true);
  assert.deepEqual([data().rows[0].tickets, data().rows[0].did, data().sold], [[], undefined, [0, 0, 0, 0, 0]]);
  assert.equal((game.playerView(players[1]).data as any).sold[KEVIN], 0);
  game.dispose();
});
