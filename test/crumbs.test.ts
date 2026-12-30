import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { crumbs } = await import('../src/games/crumbs/server.ts');
const { Chase, TICK_MS } = await import('../src/games/crumbs/chase.ts');
const { exits, indexOf, isOpen, newMaze, PORCH, spotOf, START, step, stepsTo } = await import('../src/games/crumbs/maze.ts');
const { COLS, LIVES, MOODS, ROWS } = await import('../src/games/crumbs/view.ts');
type CrumbsTv = import('../src/games/crumbs/view.ts').CrumbsTv;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const [UP, LEFT, , RIGHT] = [0, 1, 2, 3];
const run = (chase: InstanceType<typeof Chase>, ms: number) => Array.from({ length: ms / TICK_MS }, () => chase.tick()).flat();

/** One straight corridor at the bottom and one at the top, joined at the sides. The cats stay out of the way. */
function quiet() {
  const maze = { walls: Array.from({ length: COLS * ROWS }, (_, i) => {
    const { x, y } = spotOf(i);
    return x > 0 && x < COLS - 1 && (y === START.y || y === 1 || ((x === 1 || x === COLS - 2) && y > 0 && y < ROWS - 1)) ? ' ' : '#';
  }).join(''), tunnels: [], batteries: [{ x: 12, y: START.y }] };
  const chase = new Chase(1, maze);
  for (const cat of chase.cats) Object.assign(cat, { state: 'asleep', wakesAt: Infinity });
  return chase;
}

test('it ends, whether somebody plays or not', () => endsAtEverySize(crumbs));

test('every room is connected, symmetrical and without dead ends', () => {
  for (let i = 0; i < 300; i++) {
    const maze = newMaze();
    const reached = stepsTo(maze, START);
    for (let index = 0; index < COLS * ROWS; index++) {
      const spot = spotOf(index);
      if (!isOpen(maze, spot)) continue;
      assert.ok(reached.has(index));
      assert.ok(exits(maze, spot).length >= 2);
      assert.ok(isOpen(maze, { x: COLS - 1 - spot.x, y: spot.y }));
    }
    assert.ok(reached.has(indexOf(PORCH)) && maze.batteries.every((b) => reached.has(indexOf(b))));
  }
});

test('a tunnel leads to the other side', () => {
  assert.deepEqual(step({ x: 0, y: 7 }, LEFT), { x: COLS - 1, y: 7 });
  assert.deepEqual(step({ x: COLS - 1, y: 7 }, RIGHT), { x: 0, y: 7 });
});

test('it goes on until a wall, turns at the next corner and turns back at once', () => {
  const chase = quiet();
  chase.steer(RIGHT);
  run(chase, 1000);
  chase.steer(UP);
  const before = chase.hero.spot.x;
  run(chase, 500);
  assert.ok(chase.hero.spot.x > before && chase.hero.dir === RIGHT, 'there is no way up yet');
  run(chase, 3000);
  assert.deepEqual([chase.hero.spot.x, chase.hero.dir], [COLS - 2, UP]);
  chase.steer(2);
  chase.tick();
  assert.equal(chase.hero.dir, 2);
});

test('a cat catches you, but after a battery you suck it up for more and more points', () => {
  const chase = quiet();
  const [one, two] = chase.cats;
  chase.steer(LEFT);
  assert.ok(run(chase, 900).some((e) => e.type === 'battery'));
  for (const cat of [one, two]) Object.assign(cat, { state: 'out', scared: true, spot: { x: 6, y: START.y }, dir: RIGHT, way: 0 });
  const events = run(chase, 1500);
  assert.deepEqual(events.flatMap((e) => (e.type === 'cat' ? [e.points] : [])), [200, 400]);
  assert.equal(MOODS[chase.frame().at[6]], 'fluff');
  Object.assign(chase.cats[2], chase.hero, { state: 'out', scared: false });
  assert.ok(run(chase, 1000).some((e) => e.type === 'caught'));
});

test('fluff finds its way home and comes back as a cat', () => {
  for (let i = 0; i < 40; i++) {
    const chase = new Chase(1);
    const [cat] = chase.cats;
    Object.assign(cat, { state: 'fluff', spot: { x: 1, y: START.y }, way: 0 });
    for (let t = 0; t < 12_000 / TICK_MS && cat.state !== 'out'; t++) chase.tick();
    assert.equal(cat.state, 'out');
  }
});

test('the room is clean after the last crumb, and the next one keeps the score', () => {
  const players = crew(1);
  const game = crumbs.create(fakeContext(players).ctx, undefined);
  const view = () => game.tvView().data as CrumbsTv;
  game.start();
  game.skip();
  mock.timers.tick(3000);
  game.dev('almost');
  for (let i = 0; i < 40 && view().number === 1; i++) {
    game.autoplay(players[0]);
    mock.timers.tick(250);
  }
  mock.timers.tick(4000);
  assert.equal(view().number, 2);
  assert.ok(view().frame.score >= 500);
  game.dispose();
});

test('being caught costs a life and keeps the crumbs, until none is left', () => {
  const players = crew(1);
  const game = crumbs.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  mock.timers.tick(3000);
  const left = (game.tvView().data as CrumbsTv).crumbs.length;
  for (let i = 1; i <= LIVES; i++) {
    game.dev('caught');
    assert.equal((game.tvView().data as CrumbsTv).lives, LIVES - i);
    mock.timers.tick(2500);
    if (i < LIVES) {
      assert.ok((game.tvView().data as CrumbsTv).crumbs.length <= left);
      mock.timers.tick(2000);
    }
  }
  assert.equal(game.tvView().scene, 'final');
  game.dispose();
});

