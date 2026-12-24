import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { CURVES } from '../src/client/lib/grandma.ts';
import { escapes, whereabouts, type Ticket } from '../src/games/grandma/chase.ts';
import { distance, hopsFrom, STOPS, steps } from '../src/games/grandma/town.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { grandma } = await import('../src/games/grandma/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const quiet = { blocked: [], biscuits: [], strike: false };
const by = (...tickets: Ticket[]) => ({ tickets, streets: quiet });

/** A game in its first turn. Private parts are open, to put everybody where a test needs them. */
function hunt(count = 3) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = grandma.create(ctx, grandma.prepare!().content) as any;
  game.start();
  game.skip();
  while (game.scene !== 'town') mock.timers.tick(1000);
  const [first, second] = game.family;
  const stand = (at: number, family: number[], dog = 35) => {
    game.at = at;
    game.known = [at];
    game.dog = dog;
    game.family.forEach((p: any, i: number) => (game.people.get(p).at = family[i]));
  };
  const flee = (...path: [to: number, mode: string][]) =>
    game.action(game.grandma, 'go', { path: path.map(([to, mode]) => ({ to, mode })), trick: path.length > 1 ? 'double' : undefined });
  const go = (p: any, to: number, way: string, more = {}) => game.action(p, 'go', { to, by: way, ...more });
  const until = (done: () => boolean) => {
    for (let i = 0; i < 60 && !done(); i++) mock.timers.tick(500);
    assert.ok(done());
  };
  return { game, players, first, second, stand, flee, go, until, tv: () => game.tvView().data };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(grandma));

test('the town is connected, has no dead ends, and its lines can be told apart', () => {
  for (const a of STOPS) {
    assert.ok(hopsFrom(a.n).length >= 3, `${a.n}`);
    for (const b of STOPS) {
      assert.ok(distance(a.n, b.n) <= 6);
      assert.ok(steps(a.n, b.n) >= 0);
      if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 120, `${a.n} and ${b.n}`);
    }
  }
  for (const c of CURVES) assert.ok(c.room >= 50, `${c.mode} ${c.a}-${c.b} runs through another stop`);
});

test('the family works out where she can be', () => {
  assert.deepEqual(whereabouts([10], by('foot')), [2, 9, 11, 18]);
  assert.deepEqual(whereabouts([10], by('black')), [2, 9, 11, 18, 24]);
  const swap = { ...by('foot'), moves: [{ from: 11, to: 10, by: 'foot' as const }] };
  assert.deepEqual(whereabouts([10], swap), [2, 9, 18], 'she would have met whoever came from 11');
  const plate = { ...quiet, biscuits: [2] };
  assert.deepEqual(whereabouts([10], { tickets: ['foot'], streets: plate, eaten: [] }), [9, 11, 18]);
  assert.deepEqual(whereabouts([10], { tickets: ['foot'], streets: plate, eaten: [2] }), [2]);
  assert.deepEqual(escapes(10, { blocked: [], strike: true }).map((hop) => hop.to).sort((a, b) => a - b), [2, 9, 11, 18]);
  assert.equal(escapes(10, { blocked: [2, 9, 11, 18, 24], strike: false }).length, 5, 'she is never locked in');
});

test('the glowing stops always include the right one', () => {
  for (const count of [3, 4, 5, 6]) {
    const players = crew(count);
    const { ctx } = fakeContext(players);
    const game = grandma.create(ctx, grandma.prepare!().content) as any;
    ctx.push = () => {
      if (game.scene === 'town' && !game.caught) assert.ok(game.known.includes(game.at), `${game.at} is not in ${game.known} after ${game.news?.kind}`);
    };
    game.start();
    game.skip();
    while (game.scene !== 'final') {
      for (const p of players) game.autoplay(p);
      mock.timers.tick(1000);
    }
    game.dispose();
  }
});

test('nobody else learns anything from her choice', () => {
  const { game, first, second, stand, flee, tv } = hunt();
  stand(10, [35, 30]);
  const seen = () => JSON.stringify([game.tvView().data, game.playerView(first).data, game.playerView(second).data]);
  const before = seen();
  flee([24, 'bus']);
  assert.ok(game.flight);
  assert.equal(seen(), before);
  game.at = 24;
  assert.equal(seen(), before);
  game.at = 10;
  game.action(first, 'go', { to: 35, by: 'wait' });
  assert.equal(game.playerView(second).data.plans.length, 1);
  assert.ok(!('plans' in game.playerView(game.grandma).data), 'the plans of the family stay in the family');
  assert.equal(tv().family[0].ready, true);
  game.dispose();
});

test('whoever stops where she stops catches her, and the points are shared', () => {
  const { game, first, second, stand, flee, go, until } = hunt();
  stand(10, [3, 35]);
  flee([11, 'foot']);
  go(first, 11, 'foot');
  go(second, 35, 'wait');
  until(() => game.scene === 'recap');
  assert.deepEqual(game.caught, { stop: 11, by: first.id, dog: false });
  assert.deepEqual([first, second, game.grandma].map((p) => game.points[p.id]), [8 + 8 + 3, 8 + 8, 0]);
  game.dispose();
});

test('she is caught on the way too, but not when she moves twice', () => {
  for (const twice of [false, true]) {
    const { game, first, second, stand, flee, go, until } = hunt();
    stand(10, [11, 35]);
    flee([11, 'foot'], ...(twice ? [[12, 'foot'] as [number, string]] : []));
    go(first, 10, 'foot');
    go(second, 35, 'wait');
    until(() => game.scene === 'recap' || game.turn === 2);
    assert.equal(game.caught?.by, twice ? undefined : first.id);
    game.dispose();
  }
});

test('whoever leads the dog gets the credit, and nobody else can move him', () => {
  const { game, first, second, stand, flee, go, until } = hunt();
  const [leader, other] = game.leader === first ? [first, second] : [second, first];
  stand(10, [30, 30], 3);
  flee([11, 'foot']);
  go(other, 30, 'wait', { dog: 11 });
  assert.ok(!game.chases.has(other));
  go(other, 30, 'wait');
  go(leader, 30, 'wait', { dog: 11 });
  until(() => game.scene === 'recap');
  assert.deepEqual(game.caught, { stop: 11, by: leader.id, dog: true });
  game.dispose();
});

test('only real moves count', () => {
  const { game, first, stand, flee, go } = hunt();
  stand(10, [11, 35]);
  game.people.get(first).gadgets = ['block'];
  game.things = [{ stop: 9, kind: 'block', left: 2 }];
  flee([9, 'foot']);
  flee([11, 'bus']);
  flee([30, 'tram']);
  game.action(game.grandma, 'go', { path: [{ to: 11, mode: 'foot' }], trick: 'disguise' });
  game.action(game.grandma, 'go', null);
  assert.equal(game.flight, undefined);
  go(first, 12, 'tram');
  go(first, 18, 'wait');
  go(first, 11, 'wait', { gadget: 'strike' });
  go(first, 2, 'bike');
  assert.ok(!game.chases.has(first));
  go(first, 12, 'foot', { gadget: 'block' });
  assert.ok(game.chases.has(first));
  game.action(first, 'undo', undefined);
  assert.ok(!game.chases.has(first));
  game.dispose();
});

test('a disguise shows her in three places', () => {
  const { game, first, second, stand, go, until, tv } = hunt();
  game.turn = 3;
  stand(10, [30, 35], 33);
  assert.ok(game.isShown);
  game.action(game.grandma, 'go', { path: [{ to: 11, mode: 'foot' }], trick: 'disguise' });
  go(first, 30, 'wait');
  go(second, 35, 'wait');
  until(() => tv().news?.kind === 'seen');
  assert.equal(tv().news.stops.length, 3);
  assert.ok(tv().news.stops.includes(11));
  assert.deepEqual(tv().news.stops, tv().news.stops.toSorted((a: number, b: number) => a - b), 'the order gives nothing away');
  assert.equal(tv().news.near, undefined);
  game.dispose();
});
