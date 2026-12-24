import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { removals } = await import('../src/games/removals/server.ts');
const { drop, heightOf, left, RATE, ride, settle } = await import('../src/games/removals/physics.ts');
const { newLoad, PIECES, PIECES_PER_FLOOR } = await import('../src/games/removals/pieces.ts');
type Pose = import('../src/games/removals/physics.ts').Pose;
type PieceId = import('../src/games/removals/pieces.ts').PieceId;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(removals));

const stack = (...ids: PieceId[]) => ids.reduce<Pose[]>((pile, id) => left(drop(pile, 240, id, 0, 0)), []);

test('a sensible pile stands still, survives the ride, and does not even tremble', () => {
  const pile = stack('mattress', 'aquarium', 'safe', 'tv', 'trunk');
  assert.equal(pile.length, 5);
  assert.ok(Math.abs(heightOf(pile) - (28 + 72 + 78 + 78 + 66)) < 6, String(heightOf(pile)));
  assert.deepEqual(settle(pile, 240).path.moves, []);
  assert.deepEqual(ride(pile, 240, 0.07).lost, []);
});

test('the same drop always ends the same', () => {
  const pile = stack('sofa', 'piano', 'chair');
  assert.deepEqual(drop(pile, 200, 'moose', 31, 1), drop(pile, 200, 'moose', 31, 1));
});

test('a piece beside the platform is lost, and touches nothing else', () => {
  const { lost, path } = drop(stack('fridge'), 170, 'clock', 9999, 0);
  assert.deepEqual(lost, [1]);
  assert.deepEqual(path.moves.map((m) => m.piece), [1]);
});

test('wild piles never explode: nothing flies up, or is faster than a fall', () => {
  let drops = 0;
  for (let game = 0; game < 12; game++) {
    let pile: Pose[] = [];
    for (const id of newLoad()) {
      const outcome = drop(pile, 200, id, (Math.random() - 0.5) * 160, Math.floor(Math.random() * 4));
      const ceiling = heightOf(pile) + 45 + 190;
      for (const { at } of outcome.path.moves) {
        for (let i = 3; i < at.length; i += 3) {
          assert.ok(at.slice(i, i + 3).every(Number.isFinite), id);
          assert.ok(Math.hypot(at[i] - at[i - 3], at[i + 1] - at[i - 2]) * RATE < 1100, `${id} is too fast`);
          assert.ok(-at[i + 1] < ceiling, `${id} flies`);
        }
      }
      pile = left(outcome);
      drops++;
    }
  }
  assert.equal(drops, 12 * PIECES_PER_FLOOR);
});

test('every piece can stand somehow on its own', () => {
  for (const id of Object.keys(PIECES) as PieceId[]) assert.deepEqual(drop([], 240, id, 0, 0).lost, [], id);
});

test('a centimetre gives a point, broken things cost 10, and the highest pile gives 50', () => {
  const players = crew(2);
  const game = removals.create(fakeContext(players).ctx, [['safe', 'safe', 'tv'], ['safe'], ['safe']] as PieceId[][]);
  game.start();
  game.skip();
  const lifts = () => (game.tvView().data as any).lifts;
  game.action(players[0], 'close', undefined);
  game.action(players[0], 'drop', [0, 7, 0]);
  game.action(players[0], 'drop', [0, 0, 0]);
  game.action(players[0], 'drop', [0, 0, 1]);
  game.action(players[1], 'drop', [500, 0, 0]);
  assert.deepEqual(lifts().map((l: any) => l.load.length), [2, 2]);
  mock.timers.tick(8000);
  assert.equal(lifts()[1].broken, 1);
  game.action(players[0], 'drop', [0, 0, 1]);
  game.action(players[1], 'drop', [0, 0, 1]);
  mock.timers.tick(8000);
  game.action(players[0], 'close', undefined);
  game.action(players[1], 'close', undefined);
  while ((game.tvView().data as any).stage !== 'result') mock.timers.tick(500);
  const [a, b] = lifts();
  assert.ok(Math.abs(a.height - 156) < 3 && Math.abs(b.height - 78) < 2);
  assert.deepEqual([a.gained, b.gained], [a.height + 50, b.height - 10]);
});
