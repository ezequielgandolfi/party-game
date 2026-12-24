import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { afterdark, guardsOn, roundsFor } = await import('../src/games/afterdark/server.ts');
const { litBy, neighbours, newFloor, nextOf, walkOn } = await import('../src/games/afterdark/museum.ts');
const { heartsFor, STEP_MS, WALK_MS } = await import('../src/games/afterdark/view.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function open(count: number) {
  const players = crew(count);
  const game = afterdark.create(fakeContext(players).ctx, undefined) as any;
  game.start();
  game.skip();
  const round = (moves: { to: number; gadget?: string }[]) => {
    players.forEach((p, i) => moves[i] && game.action(p, 'go', moves[i]));
    players.forEach((p) => game.action(p, 'ready', undefined));
    if (game.stage === 'act') mock.timers.tick(WALK_MS + 2 * STEP_MS + 1500);
  };
  return { players, game, round, thief: (i: number) => game.thieves.get(players[i]) };
}

test('it ends at every size, whether people play or not', () => endsAtEverySize(afterdark));

test('the way that was found for each floor really works in the game, without noise, gadgets or being seen', () => {
  for (const count of [1, 2, 3, 4]) {
    for (let floor = 1; floor <= 3; floor++) {
      const { game, round } = open(count);
      const plan = newFloor(guardsOn(floor, count), count + 1, count);
      Object.assign(game, { floor: plan, guards: plan.guards, painting: { room: plan.painting }, roundsLeft: roundsFor(plan.solution) });
      for (const thief of game.thieves.values()) thief.at = plan.lift;
      const { solution } = plan;
      for (let r = 0; r < solution[0].length; r++) {
        assert.equal(game.stage, 'plan');
        assert.ok(!game.act);
        round(solution.map((way) => ({ to: way[r] ?? plan.lift })));
      }
      assert.deepEqual([game.stage, game.hearts], ['out', heartsFor(count)]);
      game.dispose();
    }
  }
});

test('a guard who hears something goes there, and then back to his round', () => {
  const { doors, guards: [guard], lift } = newFloor(1, 2, 1);
  const far = doors.map((_, i) => i).find((r) => !guard.route.includes(r) && neighbours(doors, r).length)!;
  let now = { ...guard, goal: far };
  for (let i = 0; i < 30 && now.goal !== undefined; i++) now = walkOn(doors, now) as typeof now;
  assert.equal(now.at, far);
  for (let i = 0; i < 30 && !guard.route.includes(now.at); i++) now = walkOn(doors, now) as typeof now;
  assert.ok(guard.route.includes(now.at));
  assert.deepEqual(litBy(doors, lift, [now]), new Set([now.at, nextOf(doors, now)].filter((r) => r !== lift)));
});

test('whoever is seen goes back to the lift, costs a heart and drops the painting, except in the box', () => {
  const { players, game, round, thief } = open(2);
  const { at, route } = game.guards[0];
  Object.assign(thief(0), { at, gadgets: ['box'] });
  game.painting = { room: 0, by: players[0].id };
  round([{ to: at, gadget: 'box' }]);
  assert.deepEqual([thief(0).at, game.hearts], [at, heartsFor(2)]);
  const light = game.guards[0].at;
  thief(0).at = light;
  round([]);
  assert.deepEqual([thief(0).at, game.hearts, game.painting], [game.floor.lift, heartsFor(2) - 1, { room: light }]);
  assert.ok(route.includes(light));
  game.dispose();
});
