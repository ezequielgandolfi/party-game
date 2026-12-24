import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { dogs } = await import('../src/games/dogs/server.ts');
const { FEAR, Herd, TICK_MS } = await import('../src/games/dogs/herd.ts');
const { FIELD, LEVELS, mirrored, MORE_SHEEP, needed } = await import('../src/games/dogs/levels.ts');
const { advise, waysHome } = await import('../src/games/dogs/shepherd.ts');
type DogsTv = import('../src/games/dogs/view.ts').DogsTv;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(dogs));

/** Plays a meadow like a person: a new decision every 1.2 seconds, and never exactly right. */
function herdLikeAPerson(level: (typeof LEVELS)[number], count: number) {
  const way = waysHome(level);
  const herd = new Herd(level, count, level.sheep + MORE_SHEEP * (count - 2));
  for (let t = 0; t < (level.seconds * 1000) / TICK_MS && herd.home < herd.sheep.length; t++) {
    for (let dog = 0; dog < count; dog++) {
      if ((t + dog * 5) % 12) continue;
      const { x, y } = advise(herd, dog, way);
      herd.send(dog, { x: x + (Math.random() - 0.5) * 140, y: y + (Math.random() - 0.5) * 140 });
    }
    herd.tick();
    for (const s of herd.sheep) assert.ok(s.x > 0 && s.y > 0 && s.x < FIELD.width && s.y < FIELD.height, level.id);
  }
  return herd;
}

test('every meadow can be won with two dogs and with six, also in the mirror', () => {
  for (const original of LEVELS) {
    for (const [count, tries] of [[2, 12], [6, 6]]) {
      const wins = Array.from({ length: tries }, (_, i) => {
        const herd = herdLikeAPerson(mirrored(original, i % 2 > 0, i % 4 > 1), count);
        return herd.home >= needed(herd.sheep.length);
      }).filter(Boolean).length;
      assert.ok(wins >= tries / 3, `${original.id} with ${count} dogs: ${wins} of ${tries}`);
    }
  }
});

test('without dogs nearby, no sheep goes home by accident', () => {
  const herd = new Herd(LEVELS[0], 2, 9);
  herd.send(0, { x: 1600, y: 760 });
  herd.send(1, { x: 1600, y: 30 });
  for (let t = 0; t < 600; t++) herd.tick();
  assert.equal(herd.home, 0);
});

test('sheep run away from a dog, and a bark reaches further', () => {
  const herd = new Herd({ ...LEVELS[0], starts: [[800, 400]] }, 2, 1);
  const [s] = herd.sheep;
  const [d] = herd.dogs;
  Object.assign(d, { x: s.x + FEAR + 60, y: s.y, goal: { x: s.x + FEAR + 60, y: s.y } });
  Object.assign(herd.dogs[1], { x: 1600, y: 700, goal: { x: 1600, y: 700 } });
  herd.tick();
  assert.equal(s.scared, false);
  assert.ok(herd.bark(0) && !herd.bark(0));
  const before = s.x;
  for (let t = 0; t < 5; t++) herd.tick();
  assert.ok(s.x < before - 20);
});

test('alone you lead two dogs, and nobody leads the dog of somebody else', () => {
  const alone = dogs.create(fakeContext(crew(1)).ctx, LEVELS.slice(0, 6));
  alone.start();
  alone.skip();
  assert.equal((alone.tvView().data as DogsTv).dogs.length, 2);
  alone.dispose();

  const players = crew(2);
  const game = dogs.create(fakeContext(players).ctx, LEVELS.slice(0, 6));
  game.start();
  game.skip();
  mock.timers.tick(3000);
  const goal = (i: number) => (game.tvView().data as DogsTv).at.slice(-10 + i * 5 + 3, -10 + i * 5 + 5 || undefined);
  const before = goal(1);
  game.action(players[0], 'run', [1, 500, 500]);
  game.action(players[0], 'run', [0, 9999, 300]);
  assert.deepEqual(goal(1), before);
  assert.deepEqual(goal(0), [FIELD.width - 34, 300]);
  game.dispose();
});

test('three failures end the game, and it goes on from the same meadow', () => {
  const players = crew(2);
  const game = dogs.create(fakeContext(players).ctx, LEVELS.slice(0, 6));
  game.start();
  game.skip();
  for (let i = 0; i < 3; i++) {
    mock.timers.tick(3000);
    game.dev('fail');
    mock.timers.tick(6000);
  }
  assert.equal(game.tvView().scene, 'final');
  game.action(players[1], 'retry', undefined);
  const { number, hearts } = game.tvView().data as DogsTv;
  assert.deepEqual([number, hearts], [1, 3]);
  game.dispose();
});
