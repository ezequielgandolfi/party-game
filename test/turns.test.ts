import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import type { Player } from '../src/server/game.ts';
import { TurnGame } from '../src/server/turns.ts';
import { crew, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

class Turns extends TurnGame {
  late = 0;
  ask(player: Player) { this.waitFor(player, 30_000, () => this.late++); }
  can(player: Player) { return this.mayAct(player); }
  end() { this.stop(); }
}

function turns() {
  const players = crew(3);
  const { ctx } = fakeContext(players);
  const game = new Turns(ctx);
  return { players, ctx, game };
}

test('only the active player can act, also when the screens update, until the turn stops', () => {
  const { players: [a, b], ctx, game } = turns();
  let seen = false;
  ctx.push = () => (seen = game.can(a));
  game.ask(a);
  assert.ok(seen, 'the first update already says whose turn it is');
  assert.ok(game.can(a) && !game.can(b));
  game.ask(b);
  assert.ok(game.can(b) && !game.can(a));
  game.end();
  assert.ok(!game.can(b));
  mock.timers.tick(60_000);
  assert.equal(game.late, 0);
});

test('somebody without a phone gets a few seconds, unless they come back', () => {
  const { players: [a], game } = turns();
  a.connected = false;
  game.ask(a);
  a.connected = true;
  game.presence(a);
  mock.timers.tick(10_000);
  assert.equal(game.late, 0);
  a.connected = false;
  game.presence(a);
  mock.timers.tick(6000);
  assert.equal(game.late, 1);
});
