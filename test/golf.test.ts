import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { golf } = await import('../src/games/golf/server.ts');
const { flip, HEIGHT, HOLES, WIDTH } = await import('../src/games/golf/holes.ts');
const { distances, findAll, findShot, shoot, tileAt } = await import('../src/games/golf/physics.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(golf));

test('every hole is complete and closed, and its corners touch two walls', () => {
  assert.equal(new Set(HOLES.map((h) => h.id)).size, HOLES.length);
  for (const { id, map } of HOLES) {
    assert.ok(map.length === HEIGHT && map.every((row) => row.length === WIDTH && /^[#T.Ox~soi<>^v12]+$/.test(row)), id);
    assert.deepEqual([findAll(map, 'T').length, findAll(map, 'O').length], [1, 1], id);
    for (const mole of '12') assert.ok([0, 2].includes(findAll(map, mole).length), id);
    assert.match(map[0] + map[HEIGHT - 1] + map.map((row) => row[0] + row[WIDTH - 1]).join(''), /^#+$/, id);
    map.forEach((row, r) => [...row].forEach((tile, c) => {
      if (tile !== 'x') return;
      assert.equal(Number(row[c - 1] === '#') + Number(row[c + 1] === '#'), 1, id);
      assert.equal(Number(map[r - 1][c] === '#') + Number(map[r + 1][c] === '#'), 1, id);
    }));
  }
});

test('every hole can be finished, also in the mirror', () => {
  for (const { id, map: original } of HOLES) {
    const map = flip(original, true, true);
    const left = distances(map);
    const finish = () => {
      let [at] = findAll(map, 'T');
      for (let stroke = 1; stroke <= 8; stroke++) {
        const { angle, power } = findShot(map, at, 60, left);
        const { end, result } = shoot(map, at, angle, power);
        if (result === 'cup') return true;
        at = end;
      }
      return false;
    };
    assert.ok([1, 2, 3, 4, 5].some(finish), id);
  }
});

test('a ball never leaves the course', () => {
  for (const { id, map } of HOLES) {
    for (let i = 0; i < 40; i++) {
      const { end } = shoot(map, findAll(map, 'T')[0], Math.random() * 7, Math.random());
      assert.notEqual(tileAt(map, end.x, end.y), '#', id);
    }
  }
});

test('a shot counts once it is hit, and par gives 100 points', () => {
  const players = crew(2);
  const game = golf.create(fakeContext(players).ctx, HOLES.filter((h) => h.id === 'gentle').concat(HOLES.slice(0, 8)));
  game.start();
  game.skip();
  const ball = (i: number) => (game.tvView().data as any).balls[i];
  const hit = (i: number) => {
    const { map } = game.tvView().data as any;
    const cup = findAll(map, 'O')[0];
    const { at } = ball(i);
    game.action(players[i], 'shoot', [Math.atan2(cup.y - at.y, cup.x - at.x), 0.8]);
  };
  game.action(players[0], 'shoot', ['up', null]);
  game.action(players[0], 'shoot', [Math.PI / 2, 0.05]);
  game.action(players[0], 'shoot', [Math.PI / 2, 0.05]);
  assert.equal(ball(0).strokes, 1);
  mock.timers.tick(3000);
  hit(0);
  hit(1);
  mock.timers.tick(9000);
  assert.deepEqual([ball(0), ball(1)].map((b) => [b.holed, b.strokes, b.gained]), [[true, 2, 100], [true, 1, 180]]);
});
