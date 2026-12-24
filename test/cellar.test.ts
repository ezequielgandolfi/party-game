import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { endsAtEverySize } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { cellar } = await import('../src/games/cellar/server.ts');
const { canRun, CARDS, enter, MOODS, newDeck, optionsFor, playCard, pointsOf, runAway } = await import('../src/games/cellar/deck.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const plain = MOODS.find((m) => m.id === 'plain')!;
const id = (kind: string, value: number) => CARDS.find((c) => c.kind === kind && c.value === value)!.id;
/** A deck that starts with these cards. */
const deckOf = (...first: number[]) => [...first, ...CARDS.map((c) => c.id).filter((c) => !first.includes(c))];

test('it ends at every size, whether people play or not', () => endsAtEverySize(cellar));

test('a weapon takes most of the hit, and then only works on weaker monsters', () => {
  const [sword, big, small] = [id('weapon', 5), id('monster', 9), id('monster', 8)];
  const dive = enter(deckOf(sword, big, small, id('monster', 10)), plain);
  playCard(dive, sword, 'take');
  assert.equal(playCard(dive, big, 'weapon')!.hearts, -4);
  assert.equal(dive.weapon!.last, 9);
  assert.deepEqual(optionsFor(dive, id('monster', 10)).map((o) => o.how), ['hands']);
  playCard(dive, small, 'weapon');
  assert.equal(dive.health, 20 - 4 - 3);
  assert.equal(dive.room.length, 4, 'the last card stays and three new ones arrive');
  assert.ok(dive.room.includes(id('monster', 10)));
});

test('only the first food of a room helps, and never above the maximum', () => {
  const dive = enter(deckOf(id('monster', 10), id('potion', 7), id('potion', 8), id('weapon', 2)), plain);
  playCard(dive, id('monster', 10), 'hands');
  playCard(dive, id('potion', 7), 'eat');
  playCard(dive, id('potion', 8), 'eat');
  assert.equal(dive.health, 17);
});

test('nobody runs from two rooms in a row, nor after touching something', () => {
  const dive = enter(deckOf(id('weapon', 2), id('weapon', 3), id('weapon', 4), id('weapon', 5)), plain);
  assert.ok(runAway(dive));
  assert.ok(!canRun(dive));
  dive.health = 99;
  for (let i = 0; i < 3; i++) playCard(dive, dive.room[0], optionsFor(dive, dive.room[0]).pop()!.how);
  assert.ok(canRun(dive));
  playCard(dive, dive.room[0], optionsFor(dive, dive.room[0]).pop()!.how);
  assert.ok(!canRun(dive));
});

test('getting out needs every card, and pays for the monsters and the hearts', () => {
  const dive = enter(newDeck(), plain);
  dive.health = dive.most = 500;
  for (let i = 0; i < CARDS.length; i++) assert.ok(playCard(dive, dive.room[0], optionsFor(dive, dive.room[0]).pop()!.how));
  assert.equal(dive.state, 'out');
  assert.equal(dive.beaten, 208);
  assert.equal(pointsOf(dive), 208 + 50 + 5 * dive.health);
});

test('the monster that eats you gives no points', () => {
  const dive = enter(deckOf(id('monster', 14), id('monster', 13)), plain);
  playCard(dive, id('monster', 14), 'hands');
  playCard(dive, id('monster', 13), 'hands');
  assert.equal(dive.state, 'dead');
  assert.equal(pointsOf(dive), 14);
});
