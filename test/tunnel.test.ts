import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { explore, fits, foundIn, GOALS, mostPaid, newDeck, newMine, dealRoles, START, stepsTo, turned, waysToDig } from '../src/games/tunnel/mine.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { tunnel } = await import('../src/games/tunnel/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** A round without virtual players, right at the first turn. */
function begin(count: number, paid: number[]) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = tunnel.create(ctx, undefined);
  const inside = game as any;
  const until = (scene: string) => {
    for (let i = 0; i < 3000 && !game.tvView().scene.startsWith(scene); i++) mock.timers.tick(100);
    assert.ok(game.tvView().scene.startsWith(scene), scene);
  };
  game.start();
  game.skip();
  until('role');
  players.forEach((p, i) => { inside.diggers.get(p).paid = paid.includes(i); });
  const digger = (i: number) => inside.diggers.get(players[i]);
  const start = () => {
    inside.starter = players.at(-1);
    players.forEach((p) => game.action(p, 'ready', undefined));
    until('dig');
  };
  /** Gives this player a card and plays it. */
  const play = (i: number, kind: string, how: object = {}) => {
    digger(i).hand[0] = { id: 1000 + i, kind };
    game.action(players[i], 'play', { card: 1000 + i, tile: kind, ...how });
  };
  const pause = () => mock.timers.tick(6000);
  const points = () => players.map((p) => inside.board.phone(p).score);
  return { game, inside, players, until, digger, start, play, pause, points };
}

test('it ends at every size, whether people play or not', () => endsAtEverySize(tunnel));

test('tunnels continue only where they are open and all neighbours agree', () => {
  const mine = newMine(4);
  const next = START + 1;
  assert.equal(turned('new!'), 'esw!');
  assert.ok(fits(mine, 'ew', next));
  assert.ok(!fits(mine, 'ne', next), 'it has a wall towards the ladder');
  assert.ok(!fits(mine, 'ew', next + 1), 'it is not connected');
  assert.deepEqual(waysToDig(mine, 'ne').filter((w) => w.cell === next), [{ cell: next, tile: 'sw' }]);
  mine[next] = 'ew!';
  assert.ok(!explore(mine).ends.has(next + 1), 'nothing goes on behind a dead end');
  mine[next] = 'ew';
  for (let i = next + 1; i < GOALS[1]; i++) {
    assert.deepEqual(foundIn(mine), []);
    assert.equal(stepsTo(mine, [GOALS[1]]), GOALS[1] - i + 1);
    mine[i] = 'ew';
  }
  assert.deepEqual(foundIn(mine), [GOALS[1]]);
});

test('nobody else can see who is paid, what the maps said or which cards somebody has', () => {
  const { game, inside, players, start, digger } = begin(5, [1, 3]);
  /** Everything that others than this player get to see, with the secrets of this player one way or the other. */
  const others = (me: number) => JSON.stringify([game.tvView(), ...players.filter((_, i) => i !== me).map((p) => game.playerView(p))]);
  const change = (me: number, secret: () => void) => {
    const before = others(me);
    const own = JSON.stringify(game.playerView(players[me]));
    secret();
    assert.equal(others(me), before);
    assert.notEqual(JSON.stringify(game.playerView(players[me])), own);
  };
  change(1, () => { digger(1).paid = false; });
  start();
  change(2, () => { digger(2).paid = true; });
  change(2, () => { digger(2).known.set(GOALS[0], true); });
  change(2, () => { const [card] = digger(2).hand; card.kind = card.kind === 'map' ? 'fix' : 'map'; });
  const all = () => JSON.stringify([game.tvView(), ...players.map((p) => game.playerView(p))]);
  const before = all();
  inside.gold = GOALS.find((g) => g !== inside.gold);
  assert.equal(all(), before, 'the place of the gold');
  game.dev('fail');
  const accusing = JSON.stringify([game.tvView(), ...players.map((p) => game.playerView(p))]);
  digger(0).paid = !digger(0).paid;
  assert.equal(JSON.stringify([game.tvView(), ...players.map((p) => game.playerView(p))]), accusing, 'until the votes are shown');
});

test('a broken drill stops digging until somebody repairs it', () => {
  const { inside, start, play, pause, digger } = begin(3, []);
  start();
  play(0, 'break', { target: 'p1' });
  pause();
  play(1, 'nesw', { cell: START + 3 });
  assert.equal(inside.mine[START + 3], '');
  play(1, 'fix', { target: 'p1' });
  assert.ok(!digger(1).stuck);
  pause();
  play(2, 'nesw', { cell: START + 3 });
  assert.equal(inside.mine[START + 3], 'nesw');
  pause();
  play(0, 'rock', { cell: START });
  assert.equal(inside.mine[START], 'nesw', 'the ladder never falls');
  play(0, 'rock', { cell: START + 3 });
  assert.equal(inside.mine[START + 3], '');
});

test('the gold pays the honest ones, and right accusations give a point', () => {
  const { game, inside, players, until, start, play, pause, points } = begin(4, [2]);
  start();
  inside.gold = GOALS[1];
  for (let i = START + 1; i < GOALS[1] - 1; i++) inside.mine[i] = 'ew';
  play(0, 'ew', { cell: GOALS[1] - 1 });
  pause();
  until('accuse');
  assert.deepEqual(points(), [4, 3, 0, 3]);
  ['p2', 'p3', 'p1', 'nobody'].forEach((vote, i) => game.action(players[i], 'accuse', vote));
  until('scores');
  assert.deepEqual(points(), [5, 3, 0, 3]);
});

test('without the gold only the paid ones win, and more so if nobody noticed', () => {
  const { game, players, until, start, points } = begin(4, [2]);
  start();
  game.dev('fail');
  ['p1', 'p0', 'p1', 'nobody'].forEach((vote, i) => game.action(players[i], 'accuse', vote));
  until('scores');
  assert.deepEqual(points(), [0, 0, 5, 0]);
});

test('there are enough cards of both kinds for every number of players', () => {
  for (let n = 3; n <= 10; n++) {
    const deck = newDeck(n);
    assert.ok(deck.length >= n * 5, `${n}`);
    for (let i = 0; i < 30; i++) {
      const paid = dealRoles(n).filter(Boolean).length;
      assert.ok(paid === mostPaid(n) || paid === mostPaid(n) - 1);
    }
  }
});
