import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { fairStart, dealHand, roadsOf } from '../src/games/waiters/pilot.ts';
import {
  at, cellsOf, COLS, distances, MOP, PLACES, playStep, preview, ROWS, startsOf, type Bot, type CardKind, type Move, type Place,
} from '../src/games/waiters/world.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { waiters } = await import('../src/games/waiters/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const room = (...rows: string[]): Place => ({ id: 'spoon', name: '', face: 1, mop: [0, 0, 1], rows });
const bot = (id: string, x: number, y: number, dir: Bot['dir'], more: Partial<Bot> = {}): Bot => ({ id, x, y, dir, soup: 3, ...more });
function play(place: Place, bots: Bot[], cards: Record<string, CardKind>) {
  const moves = playStep(place, bots, new Map(Object.entries(cards)), () => 2).flatMap((b) => b.moves);
  return (id: string) => Object.assign({}, ...moves.filter((m) => m.id === id)) as Move;
}

test('ends at every size, whether people play or not', () => endsAtEverySize(waiters));

for (const place of PLACES) {
  test(`${place.name}: every table can be reached, and nobody starts with an advantage`, () => {
    assert.deepEqual(place.rows.map((r) => r.length), Array(ROWS).fill(COLS));
    assert.ok(startsOf(place).length >= 6);
    for (const road of roadsOf(place)) for (const [x, y] of startsOf(place)) assert.ok(road[y][x] < 12);
    // Nobody can be locked in: the kitchen is close to every place where a robot can stand.
    const home = distances(place, cellsOf(place, 'm'));
    for (const [x, y] of cellsOf(place, '.~^>v<rl')) assert.ok(home[y][x] < 15, `${x},${y}`);
    for (const [x, y] of cellsOf(place, '^>v<')) {
      const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]]['^>v<'.indexOf(at(place, x, y))];
      assert.ok(!'~O'.includes(at(place, x + dx, y + dy)), 'a belt never leads into water or the cellar');
    }
    for (let n = 2; n <= 6; n++) assert.ok(fairStart(place, n).spread <= (n > 4 ? 4 : 3));
  });
}

test('a pushed robot spills, whoever pushes does not, and a wall costs a portion', () => {
  const bots = [bot('a', 0, 0, 1), bot('b', 2, 0, 0)];
  const first = play(room('.....'), bots, { a: 'f3' });
  assert.deepEqual([bots[0].x, bots[1].x], [3, 4]);
  assert.deepEqual([bots[0].soup, bots[1].soup], [3, 2]);
  assert.equal(first('b').by, 'a');
  const second = play(room('.....'), bots, { a: 'f1' });
  assert.ok(second('a').bump);
  assert.deepEqual([bots[0].x, bots[0].soup, bots[1].soup], [3, 2, 2]);
});

test('robots play in the order of the list', () => {
  const race = (ids: string[]) => {
    const all: Record<string, Bot> = { a: bot('a', 0, 0, 1), b: bot('b', 2, 0, 3) };
    play(room('...'), ids.map((id) => all[id]), { a: 'f1', b: 'f1' });
    return [all.a.x, all.b.x];
  };
  assert.deepEqual(race(['a', 'b']), [0, 1]);
  assert.deepEqual(race(['b', 'a']), [1, 2]);
});

test('wet floors, belts, doors and the cellar do what they promise', () => {
  const wet = [bot('a', 0, 0, 1)];
  assert.ok(play(room('.~..'), wet, { a: 'f1' })('a').slip);
  assert.equal(wet[0].x, 2);
  const belts = [bot('a', 0, 0, 1), bot('b', 1, 0, 1)];
  play(room('>>r'), belts, {});
  assert.deepEqual(belts.map((b) => [b.x, b.dir]), [[1, 1], [2, 2]]);
  const cellar = [bot('a', 0, 0, 1)];
  play(room('.O.'), cellar, { a: 'f3' });
  assert.deepEqual([cellar[0].down, cellar[0].soup, cellar[0].x], [true, 0, 1]);
});

test('a robot serves next to its own table only, and a mat fills the bowl of whoever crosses it', () => {
  const place = room('1.m.2', '.....');
  const bots = [bot('a', 1, 0, 1, { table: 1, soup: 2 }), bot('b', 3, 0, 1, { table: 1 })];
  const got = play(place, bots, {});
  assert.deepEqual(got('a').served, { table: 1, points: 2 });
  assert.deepEqual([bots[0].soup, bots[0].table, bots[1].soup], [0, 2, 3]);
  bots.pop();
  assert.ok(play(place, bots, { a: 'f2' })('a').filled);
});

test('the preview of the phone matches what happens when nobody interferes', () => {
  for (const place of PLACES) {
    for (let i = 0; i < 40; i++) {
      const [x, y] = startsOf(place)[i % 6];
      const me = bot('a', x, y, place.face, { table: 1 + (i % 6) });
      const mop = bot(MOP, place.mop[0], place.mop[1], place.mop[2], { soup: 0 });
      const cards = dealHand(1).sort(() => Math.random() - 0.5).slice(0, 4).map((c) => c.kind);
      const seen = preview(place, me, mop, cards);
      const bots = [me, mop];
      for (const card of cards) playStep(place, bots, new Map([['a', card]]), () => undefined);
      assert.deepEqual(seen.end, me);
    }
  }
});

test('a plan stays secret until each card is played, and only cards from the hand count', () => {
  const players = crew(3);
  const game = waiters.create(fakeContext(players).ctx, PLACES[0]);
  game.start();
  game.skip();
  const hand = (game.playerView(players[0]).data as any).hand.map((c: any) => c.id) as string[];
  const rows = () => (game.tvView().data as any).rows;
  for (const bad of [hand.slice(0, 3), [hand[0], hand[0], hand[1], hand[2]], ['x', ...hand.slice(0, 3)], 'plan']) game.action(players[0], 'plan', bad);
  assert.equal(rows()[0].ready, false);
  game.action(players[0], 'plan', hand.slice(0, 4));
  assert.equal(rows()[0].ready, true);
  assert.deepEqual(rows()[0].cards, []);
  assert.ok(!('hand' in rows()[0]));
  const other = game.playerView(players[1]).data as any;
  assert.equal(other.sent, undefined);
  for (const p of players.slice(1)) game.action(p, 'plan', (game.playerView(p).data as any).hand.slice(0, 4).map((c: any) => c.id));
  assert.deepEqual(rows().map((r: any) => r.cards.length), [1, 1, 1]);
  game.dispose();
});

test('a player who runs out of time plays the cards chosen so far', () => {
  const players = crew(2);
  const game = waiters.create(fakeContext(players).ctx, PLACES[0]);
  game.start();
  game.skip();
  const [card] = (game.playerView(players[0]).data as any).hand;
  game.action(players[0], 'draft', [card.id]);
  while ((game.tvView().data as any).phase === 'plan') mock.timers.tick(1000);
  assert.deepEqual((game.tvView().data as any).rows.map((r: any) => r.cards), [[card.kind], ['']]);
  game.dispose();
});
