import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import type { Player } from '../src/server/game.ts';
import { ship } from '../src/games/ship/server.ts';
import { crew, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
});

function begin(count: number) {
  const players = crew(count);
  const game = ship.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  return { players, game, tv: () => game.tvView().data };
}

function obey(game: ReturnType<typeof ship.create>, players: Player[], reader: Player) {
  const text: string = game.playerView(reader).data.order.text;
  const last = text.split(' ').pop()!;
  for (const p of players) {
    for (const c of game.playerView(p).data.controls) {
      if (!text.includes(` the ${c.name}`)) continue;
      const to =
        c.kind === 'switch' ? text.includes(' ON ')
        : c.kind === 'dial' ? Number(last)
        : c.kind === 'choice' ? c.choices.find((x: string) => x.toUpperCase() === last)
        : true;
      game.action(p, 'use', { id: c.id, to });
      return;
    }
  }
  assert.fail(`nobody has the control for "${text}"`);
}

test('a crew that follows every order reaches the planet undamaged', () => {
  for (const count of [2, 3, 4]) {
    const { players, game, tv } = begin(count);
    for (let i = 0; i < 1000 && game.tvView().scene.split('-')[0] !== 'won'; i++) {
      if (game.canSkip()) game.skip();
      else obey(game, players, players[i % count]);
    }
    assert.match(game.tvView().scene, /^won/);
    assert.equal(tv().hull, 10);
  }
});

test('ignored orders destroy the ship, and a retry restores the hull in the same sector', () => {
  const { players, game, tv } = begin(3);
  for (let i = 0; i < 80; i++) mock.timers.tick(1000);
  assert.match(game.tvView().scene, /^lost/);
  game.action(players[1], 'retry', undefined);
  assert.match(game.tvView().scene, /^fly-0/);
  assert.equal(tv().hull, 10);
});

test('orders never point at the controls of someone who left', () => {
  const { players, game } = begin(3);
  players[2].connected = false;
  game.presence(players[2]);
  for (let i = 0; i < 12; i++) obey(game, players.slice(0, 2), players[i % 2]);
});

test('meteors freeze orders and only hurt when a shield is missing', () => {
  const { players, game, tv } = begin(3);
  while (game.tvView().scene.startsWith('fly-0')) obey(game, players, players[0]);
  game.skip();

  const waitForMeteor = () => {
    for (let i = 0; i < 400 && !tv().meteor; i++) {
      mock.timers.tick(100);
      if (i % 50 === 0 && !tv().meteor) players.forEach((p) => obey(game, players, p));
      if (!game.tvView().scene.startsWith('fly')) assert.fail('sector ended before the meteors');
    }
  };
  waitForMeteor();
  const before = tv().hull;
  const left = game.playerView(players[0]).data.order.timer.endsIn;
  mock.timers.tick(3000);
  assert.equal(game.playerView(players[0]).data.order.timer.endsIn, left);
  for (const p of players) for (let i = 0; i < 14; i++) game.action(p, 'tap', undefined);
  assert.equal(tv().meteor, undefined);
  assert.equal(tv().hull, before);
});

test('virtual players shout what a real player has to do, and carry out the rest', () => {
  const { players, game, tv } = begin(3);
  players.slice(1).forEach((p) => (p.virtual = true));
  let carriedOut = false;
  for (let i = 0; i < 2000 && game.tvView().scene.startsWith('fly-0'); i++) {
    const before = tv().progress;
    players.slice(1).forEach((p) => game.autoplay(p));
    carriedOut ||= tv().progress > before;
    const own = game.playerView(players[0]).data;
    for (const shout of game.shouts!()) assert.ok(own.controls.some((c: any) => shout.includes(` the ${c.name}`)));
    if (game.shouts!().length < 2) continue;
    if (carriedOut) break;
    obey(game, players, players[1]);
  }
  assert.ok(carriedOut);
});

test('dev mode reaches every ending', () => {
  const win = begin(2);
  win.game.dev('hit');
  win.game.dev('clear');
  assert.match(win.game.tvView().scene, /^clear-1/);
  win.game.dev('win');
  assert.match(win.game.tvView().scene, /^won/);

  const lose = begin(2);
  lose.game.dev('meteors');
  lose.game.dev('lose');
  mock.timers.tick(60_000);
  assert.match(lose.game.tvView().scene, /^lost/);
  assert.equal(lose.tv().hull, 0);
});
