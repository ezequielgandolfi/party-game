import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { heroOf, itemOf, MONSTERS, monsterOf, type MonsterId } from '../src/games/dungeon/content.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { dungeon } = await import('../src/games/dungeon/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function begin(count: number, hero?: string) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = dungeon.create(ctx, undefined);
  if (hero) (game as any).heroes = [heroOf(hero)];
  game.start();
  game.skip();
  const data = () => game.tvView().data as any;
  const phone = (p: any) => game.playerView(p).data as any;
  const until = (...phases: string[]) => {
    for (let i = 0; i < 300 && !phases.includes(data().phase); i++) mock.timers.tick(200);
    assert.ok(phases.includes(data().phase), `${data().phase} instead of ${phases}`);
  };
  const active = () => players.find((p) => p.id === data().turn)!;
  /** Whoever's turn it is hides this monster. */
  const hide = (monster: MonsterId) => {
    until('draw');
    const { deck } = game as any;
    deck.push(...deck.splice(deck.indexOf(monster), 1));
    const p = active();
    game.action(p, 'draw', undefined);
    game.action(p, 'in', undefined);
    return p;
  };
  /** Everybody passes until somebody has to go in. */
  const enter = () => {
    for (until('draw'); data().phase !== 'enter'; until('draw', 'enter')) game.action(active(), 'pass', undefined);
    return players.find((p) => p.id === data().fight.who)!;
  };
  return { players, game, data, phone, until, active, hide, enter };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(dungeon));

test('actions end each step of a turn, without waiting for the time', () => {
  const { players, game, data, active, until } = begin(3);
  until('draw');
  const now = Date.now();
  const first = active();
  game.action(first, 'pass', undefined);
  game.action(players.find((p) => p !== first)!, 'draw', undefined);
  assert.equal(data().phase, 'draw', 'nobody passes an empty dungeon, or plays out of turn');
  game.action(first, 'draw', undefined);
  assert.equal(data().phase, 'choose');
  game.action(first, 'out', 'nonsense');
  assert.equal(data().phase, 'choose');
  game.action(first, 'in', undefined);
  assert.equal(data().phase, 'done');
  assert.equal(Date.now(), now);
  until('draw');
  assert.notEqual(active(), first);
  game.dispose();
});

test('only the player who drew a monster knows it', () => {
  const { players, game, data, phone, active, until } = begin(3);
  until('draw');
  const p = active();
  game.action(p, 'draw', undefined);
  const { drawn, items } = phone(p);
  const others = players.filter((x) => x !== p);
  const hidden = () => [data(), ...others.map(phone)].every((view) => !MONSTERS.some((m) => JSON.stringify(view).includes(`"${m.id}"`)));
  assert.ok(monsterOf(drawn) && hidden());
  game.action(p, 'out', items[0]);
  assert.ok(hidden());
  assert.deepEqual(phone(p).saw, [{ monster: drawn, met: false, where: 'out' }]);
  assert.deepEqual([data().items.includes(items[0]), data().pile], [false, 0]);
  game.dispose();
});

test('equipment beats its monsters, the named one too, and the rest cost health', () => {
  const { game, data, hide, enter, until } = begin(2, 'knight');
  for (const m of ['troll', 'dragon', 'boss', 'brick'] as const) hide(m);
  const who = enter();
  assert.equal(data().fight.full, 11);
  until('name');
  game.action(who, 'name', 'boss');
  until('alive');
  assert.equal(data().fight.health, 6);
  assert.equal(data().seats.find((s: any) => s.id === who.id).treasures, 1);
  assert.equal(data().inside.length, 4);
  game.dispose();
});

test('something that works once is a decision, and soup brings the hero back once', () => {
  const { game, data, hide, enter, until, phone } = begin(2, 'barbarian');
  (game as any).items = ['soup', 'axe'].map(itemOf);
  hide('dragon');
  until('draw');
  (game as any).items = ['soup', 'axe'].map(itemOf);
  hide('boss');
  const who = enter();
  until('use');
  assert.deepEqual(phone(who).uses, ['axe']);
  game.action(who, 'take', undefined);
  assert.equal(data().fight.health, 0);
  until('use');
  assert.equal(data().fight.health, heroOf('barbarian').hp);
  game.action(who, 'use', 'axe');
  assert.equal(data().result, 'beaten');
  until('alive');
  game.dispose();
});

test('a second failure puts a player out, and the last one left wins', () => {
  const { players, game, data, until } = begin(2);
  for (let i = 0; i < 2; i++) {
    until('hero', 'draw');
    game.dev('enter', players[0]);
    game.dev('dead');
    assert.equal(data().seats[0].lives, 1 - i);
    mock.timers.tick(9000);
  }
  assert.equal(game.tvView().scene, 'final');
  assert.equal(data().places[0].id, 'p1');
  game.dispose();
});
