import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { Step } from '../src/server/game.ts';
import { PausableClock } from '../src/shared/pausable.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('timers go on with the time that they had left', () => {
  const clock = new PausableClock();
  const fired: string[] = [];
  const start = clock.now();
  clock.setTimeout(() => fired.push('once'), 1000);
  const ticker = clock.setInterval(() => fired.push('tick'), 400);
  mock.timers.tick(500);
  clock.pause();
  clock.setTimeout(() => fired.push('late'), 100);
  mock.timers.tick(60_000);
  assert.deepEqual(fired, ['tick']);
  assert.equal(clock.now() - start, 500);
  clock.resume();
  mock.timers.tick(100);
  assert.deepEqual(fired, ['tick', 'late']);
  mock.timers.tick(200);
  mock.timers.tick(200);
  assert.deepEqual(fired, ['tick', 'late', 'tick', 'once']);
  clock.clear(ticker);
  mock.timers.tick(2000);
  assert.equal(fired.length, 4);
});

test('a step that its game had paused stays paused', () => {
  const clock = new PausableClock();
  const step = new Step(clock);
  let fired = false;
  step.after(1000, () => (fired = true));
  step.pause();
  clock.pause();
  mock.timers.tick(5000);
  clock.resume();
  mock.timers.tick(5000);
  assert.deepEqual([fired, step.view().endsIn], [false, 1000]);
  step.resume();
  mock.timers.tick(1000);
  assert.ok(fired);
});
