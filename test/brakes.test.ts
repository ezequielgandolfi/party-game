import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { brakes } = await import('../src/games/brakes/server.ts');
const { newPuzzle, reaches, slide, solve } = await import('../src/games/brakes/ice.ts');
const { LEVELS } = await import('../src/games/brakes/view.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(brakes));

test('things slide until a wall, another piece or jam', () => {
  const walls = Array.from({ length: 100 }, () => 0);
  walls[3] = 2;
  assert.deepEqual(slide({ walls, jam: [] }, [0], [0, 'right']), [3]);
  assert.deepEqual(slide({ walls, jam: [1] }, [0], [0, 'right']), [1]);
  assert.deepEqual(slide({ walls, jam: [] }, [0, 90], [0, 'down']), [80, 90]);
  assert.deepEqual(slide({ walls, jam: [] }, [0, 90], [1, 'right']), [0, 99]);
});

test('every new floor has a shortest route of the wanted length, and needs the goose if there is one', () => {
  for (const { moves, goose = false } of LEVELS) {
    for (let i = 0; i < 8; i++) {
      const puzzle = newPuzzle(moves, goose);
      assert.equal(solve(puzzle)!.length, moves);
      assert.ok(reaches(puzzle, puzzle.shortest));
      if (goose) assert.ok(puzzle.shortest.some(([piece]) => piece === 1));
    }
  }
});

test('a phone cannot invent a route, and a shorter one replaces a longer one', () => {
  const players = crew(2);
  const begin = () => {
    const game = brakes.create(fakeContext(players).ctx, undefined);
    game.start();
    game.skip();
    const { puzzle } = game.tvView().data as any;
    const best = solve(puzzle)!;
    const first = slide(puzzle, puzzle.start, best[0]);
    // A second push only does nothing when the first one did not end on jam.
    return { game, best, wasted: slide(puzzle, first, best[0]).join() === first.join() };
  };
  let round = begin();
  while (!round.wasted) round = begin();
  const { game, best } = round;
  const seat = (i: number) => (game.tvView().data as any).seats[i];
  game.action(players[0], 'route', []);
  game.action(players[0], 'route', [[5, 'up']]);
  game.action(players[0], 'route', 'win');
  assert.equal(seat(0).best, undefined);
  const longer = [best[0], ...best];
  game.action(players[0], 'route', longer);
  assert.equal(seat(0).best, best.length + 1);
  game.action(players[1], 'route', best);
  game.action(players[0], 'route', best);
  assert.equal((game.tvView().data as any).over, true);
  assert.deepEqual([seat(0).gained, seat(1).gained], [100, 130]);
});
