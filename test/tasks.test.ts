import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import type { TasksPhone, TasksTv } from '../src/games/tasks/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { tasks } = await import('../src/games/tasks/server.ts');
const { TASKS } = await import('../src/games/tasks/tasks.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function shooting(size: number) {
  const players = crew(size);
  const { ctx } = fakeContext(players);
  const game = tasks.create(ctx, tasks.prepare!().content);
  game.start();
  mock.timers.tick(2000);
  const tv = () => game.tvView().data as TasksTv;
  const phone = (i: number) => game.playerView(players[i]).data as TasksPhone;
  const scene = () => game.tvView().scene;
  return { game, players, tv, phone, scene };
}

test('Silly Tasks ends at every size, whether people play or not', () => endsAtEverySize(tasks));

test('there are 200 different tasks, with plenty of easy ones', () => {
  assert.ok(TASKS.length >= 200);
  assert.equal(new Set(TASKS.map((t) => t.id.toLowerCase())).size, TASKS.length);
  assert.ok(TASKS.filter((t) => t.easy).length >= 80);
});

test('medals become points, and nobody can vote for their own photo', () => {
  const { game, players, tv, phone, scene } = shooting(3);
  const photo = Buffer.from('first');
  game.upload!(players[0], photo);
  const old = phone(0).photo!;
  assert.equal(game.photo!(old), photo);
  for (const p of players) game.upload!(p, Buffer.from(p.id));
  assert.equal(game.photo!(old), undefined, 'a new photo replaces the last one');
  for (const p of players) game.action(p, 'done', undefined);
  for (let second = 0; second < 17; second++) mock.timers.tick(1000);
  assert.match(scene(), /^vote/);
  assert.ok(tv().photos.every((p) => !p.author), 'the authors are secret');

  const ids = players.map((_, i) => phone(i).photo!);
  game.action(players[0], 'vote', [ids[0], ids[1]]);
  assert.deepEqual(tv().done, []);
  game.action(players[0], 'vote', [ids[1], ids[2]]);
  game.action(players[1], 'vote', [ids[2], ids[0]]);
  game.action(players[2], 'vote', [ids[1], ids[0]]);
  mock.timers.tick(2500);
  const points = (i: number) => tv().photos.find((p) => p.author === `p${i}`)!.points;
  assert.deepEqual([points(0), points(1), points(2)], [200, 600, 400]);
  game.dispose();
  assert.equal(game.photo!(ids[0]), undefined);
});

test('a photo on its way still counts, and an open camera is not a player who left', () => {
  const { game, players, tv, scene } = shooting(3);
  game.upload!(players[0], Buffer.from('a'));
  game.action(players[0], 'done', undefined);
  game.action(players[1], 'done', undefined);
  players[2].connected = false;
  game.presence(players[2]);
  mock.timers.tick(20_000);
  assert.match(scene(), /^shoot/);
  players[2].connected = true;
  game.presence(players[2]);
  mock.timers.tick(70_000);
  game.action(players[2], 'sending', undefined);
  mock.timers.tick(2000);
  assert.equal(tv().late, true);
  game.upload!(players[2], Buffer.from('c'));
  assert.match(scene(), /^show/);
  assert.equal(tv().photos.length, 2);
});
