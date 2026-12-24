import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { solitaire } = await import('../src/games/solitaire/server.ts');
const { draw, newTable, placeFor, tap } = await import('../src/games/solitaire/table.ts');

const SPADES = 0;
const HEARTS = 13;
const CLUBS = 26;
const KING = 12;
const column = (up: number[], down: number[] = []) => ({ up, down });

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(solitaire));

test('a new table has every card once, in columns of one to seven', () => {
  const { columns, stock } = newTable();
  assert.deepEqual(columns.map((c) => c.down.length + c.up.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(new Set([...columns.flatMap((c) => [...c.down, ...c.up]), ...stock]).size, 52);
});

test('a card goes home first, then on the other colour, and only a king goes to an empty column', () => {
  const table = { columns: [column([HEARTS + 5]), column([SPADES + 4]), column([]), column([CLUBS + KING], [3]), column([SPADES + KING])], home: [1, 0, 0, 0] };
  assert.equal(placeFor({ ...table, top: SPADES + 1 }, SPADES + 1), 'home');
  assert.equal(placeFor(table, SPADES + 4), 0);
  assert.equal(placeFor(table, HEARTS + 5), undefined);
  assert.equal(placeFor(table, CLUBS + KING), 2);
  assert.equal(placeFor({ ...table, columns: [column([]), column([SPADES + KING])] }, SPADES + KING), undefined, 'it is alone in its column already');
  assert.equal(placeFor(table, CLUBS + 7), undefined, 'nobody can see that card');
});

test('a card takes the ones on top of it along, and the hidden one below turns over', () => {
  const table = { columns: [column([HEARTS + 5, SPADES + 4], [40]), column([SPADES + 6])], home: [0, 0, 0, 0], stock: [], waste: [] };
  assert.equal(tap(table, HEARTS + 5), 1);
  assert.deepEqual(table.columns, [column([40]), column([SPADES + 6, HEARTS + 5, SPADES + 4])]);
});

test('the stock starts again in the same order', () => {
  const table = { columns: [], home: [0, 0, 0, 0], stock: [3, 2, 1], waste: [] as number[] };
  for (let i = 0; i < 4; i++) draw(table);
  assert.deepEqual([table.stock, table.waste], [[3, 2, 1], []]);
});

test('undo goes back to the start', () => {
  const [player] = crew(1);
  const game = solitaire.create(fakeContext([player]).ctx, undefined);
  game.start();
  game.skip();
  const me = () => JSON.stringify((game.tvView().data as any).seats[0]);
  const before = me();
  game.action(player, 'draw', undefined);
  assert.notEqual(me(), before);
  game.action(player, 'undo', undefined);
  assert.equal(me(), before);
  game.dispose();
});

test('the first one to finish gets more, and the others have to hurry', () => {
  const players = crew(2);
  const game = solitaire.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  const seat = (i: number) => (game.tvView().data as any).seats[i];
  game.dev('almost', players[0]);
  game.action(players[0], 'tap', SPADES + 6);
  assert.deepEqual([seat(0).state, seat(0).points], ['done', 520 + 105 + 100 + 200 + 100]);
  assert.equal(game.tvView().timer!.total, 90_000);
  game.action(players[1], 'quit', undefined);
  mock.timers.tick(5000);
  assert.equal((game.tvView().data as any).stage, 'over');
  game.dispose();
});
