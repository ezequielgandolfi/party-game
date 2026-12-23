import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { FLAG, PLACES, type SheepPhone } from '../src/games/sheep/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { sheep } = await import('../src/games/sheep/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function begin() {
  const players = crew(3);
  const { ctx } = fakeContext(players);
  let flock: number[] = [];
  let pushes = 0;
  ctx.stream = (data) => (flock = data as number[]);
  ctx.push = () => pushes++;
  const game = sheep.create(ctx, undefined);
  game.start();
  game.skip();
  mock.timers.tick(100);
  const phone = (i: number) => game.playerView(players[i]).data as SheepPhone;
  const flags = (index: number) => flock[index * 3 + 2];
  const score = (i: number) => game.tvView().data.scores.find((s: any) => s.id === `p${i}`).score;
  return { players, game, phone, flags, score, at: (index: number) => flock.slice(index * 3, index * 3 + 2), pushes: () => pushes };
}

test('Sneaky Sheep ends at every size, whether people play or not', () => endsAtEverySize(sheep));

test('tagging a player pays, and gives the victim another sheep', () => {
  const { players, game, phone, flags, score } = begin();
  const target = phone(1).sheep!;
  game.action(players[0], 'tag', target);
  assert.ok(phone(0).closed.includes(target));
  mock.timers.tick(2500);
  assert.deepEqual(game.tvView().data.caught, [{ sheep: target, player: 'p1' }]);
  assert.ok(flags(target) & FLAG.gone);
  assert.equal(phone(1).sheep, undefined);
  mock.timers.tick(5200);
  assert.notEqual(phone(1).sheep, target);
  const done = [0, 1, 2].map((i) => phone(i).jobs.filter((j) => j.done).length);
  game.skip();
  game.skip();
  // Somebody may have started in the right place for a job.
  const jobs = (i: number) => done[i] * 150;
  assert.deepEqual([score(0), score(1), score(2)], [400 + 200 + jobs(0), jobs(1), 200 + jobs(2)]);
});

test('tagging a real sheep makes the own one bleat', () => {
  const { players, game, phone, flags } = begin();
  const people = [0, 1, 2].map((i) => phone(i).sheep!);
  const real = Array.from({ length: 30 }, (_, i) => i).find((i) => !people.includes(i))!;
  game.action(players[0], 'tag', phone(0).sheep);
  assert.equal(phone(0).tags, 2);
  game.action(players[0], 'tag', real);
  mock.timers.tick(2500);
  assert.ok(flags(real) & FLAG.innocent);
  assert.ok(flags(people[0]) & FLAG.bleat);
  assert.equal(phone(0).tags, 1);
});

test('a job counts when the sheep does it in the right place', () => {
  const { players, game, phone, at } = begin();
  const place = Object.entries({ 'Eat the red flowers': 'flowers', 'Eat some hay': 'hay', 'Eat from the trough': 'trough', 'Drink at the pond': 'pond',
    'Stand still at the gate': 'gate', 'Stand still by the scarecrow': 'scarecrow', 'Stand still under the tree': 'tree' })
    .find(([text]) => text === phone(0).jobs[0].text)![1] as keyof typeof PLACES;
  const goal = PLACES[place];
  for (let i = 0; i < 400; i++) {
    const [x, y] = at(phone(0).sheep!);
    const [dx, dy] = [goal.x - x, goal.y - y];
    if (Math.hypot(dx, dy) < 60) break;
    game.action(players[0], 'move', ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8) + 1);
    mock.timers.tick(100);
  }
  game.action(players[0], 'move', 0);
  game.action(players[0], 'graze', true);
  mock.timers.tick(1500);
  assert.ok(phone(0).jobs[0].hold);
  assert.equal(phone(0).jobs[0].done, false);
  mock.timers.tick(2500);
  assert.equal(phone(0).jobs[0].done, true);
});

test('the TV never learns who is who before the end of the round, and walking sends no states', () => {
  const { players, game, pushes } = begin();
  const before = pushes();
  game.action(players[0], 'move', 1);
  mock.timers.tick(1000);
  assert.ok(pushes() - before < 3);
  const { data } = game.tvView();
  assert.equal(data.reveal, undefined);
  assert.ok(!/"p\d"/.test(JSON.stringify(data)));
  game.skip();
  assert.equal(game.tvView().data.reveal.players.length, 3);
});
