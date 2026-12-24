import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findGames, type Filter } from '../src/client/lib/find.ts';
import type { GameInfo } from '../src/shared/protocol.ts';

const games: GameInfo[] = [
  { id: 'dice', name: "Liar's Dice", tagline: 'Hidden dice, big claims.', min: 2, max: 8, minutes: 10, tags: ['board', 'lies'] },
  { id: 'ship', name: 'Ship Happens', tagline: 'Save the spaceship.', min: 2, max: 4, minutes: 15, tags: ['team', 'quick'] },
  { id: 'doodle', name: 'Doodle Bluff', tagline: 'Draw something odd.', min: 3, max: 8, minutes: 25, tags: ['draw', 'lies'] },
];
const ids = (filter: Partial<Filter>) => findGames(games, { text: '', ...filter }).map((g) => g.id);

test('finds games by name, tagline or type, whatever the spelling and order', () => {
  assert.deepEqual(ids({ text: 'LIARS' }), ['dice']);
  assert.deepEqual(ids({ text: 'liar\u2019s d' }), ['dice']);
  assert.deepEqual(ids({ text: 'odd draw' }), ['doodle']);
  assert.deepEqual(ids({ text: 'bluffing' }), ['dice', 'doodle']);
  assert.deepEqual(ids({ text: 'chess' }), []);
});

test('combines the type and the number of players', () => {
  assert.deepEqual(ids({ tag: 'lies', players: 2 }), ['dice']);
  assert.deepEqual(ids({ players: 5 }), ['dice', 'doodle']);
  assert.deepEqual(ids({}), ['dice', 'ship', 'doodle']);
});
