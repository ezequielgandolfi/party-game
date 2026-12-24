import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { peaks } = await import('../src/games/peaks/server.ts');
const { begin, canBeCleared, fits, HIGH, isFree, isStuck, LOW, movesOf, newDeal, take, turnOver } = await import('../src/games/peaks/deal.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(peaks));

test('only the lowest row starts free, and both cards on another one must go first', () => {
  for (const [high, spots, free] of [[false, LOW, 7], [true, HIGH, 8]] as const) {
    const deal = newDeal(high);
    assert.equal(deal.cards.filter((_, i) => isFree(deal, new Set(), i)).length, free);
    assert.equal(new Set([...deal.cards, ...deal.stock]).size, spots.length + deal.stock.length);
    const [a, b] = spots[0].under;
    assert.ok(!isFree(deal, new Set([a]), 0));
    assert.ok(isFree(deal, new Set([a, b]), 0));
  }
});

test('cards fit next to each other, and the ace on both sides', () => {
  assert.deepEqual([fits(3, 4), fits(4, 16), fits(0, 12), fits(0, 1), fits(3, 5), fits(3, 16)], [true, true, true, true, false, false]);
});

test('a row is worth more and more, and turning over a card ends it', () => {
  const deal = { high: false, cards: [40, 41, 42, 43, 44, 45, 46, 47, 48, 1, 2, 3, 20, 21, 22, 23], stock: [0, 10, 30] };
  const climb = begin(deal);
  assert.equal(take(deal, climb, 0), undefined);
  assert.equal(take(deal, climb, 10), undefined);
  assert.deepEqual([take(deal, climb, 9), take(deal, climb, 10)], [10, 15]);
  assert.ok(turnOver(deal, climb));
  assert.deepEqual([climb.streak, climb.points, climb.top], [0, 25, 10]);
  turnOver(deal, climb);
  assert.ok(!turnOver(deal, climb));
  assert.equal(isStuck(deal, climb), !movesOf(deal, climb).length);
});

test('a deal without a way is refused', () => {
  assert.ok(canBeCleared(newDeal(false)));
  assert.ok(!canBeCleared({ high: false, cards: [...Array(16)].map((_, i) => (i % 4) * 13 + 5), stock: [0, 13, 26] }));
});

test('the first one to clear a deal gets more', () => {
  const players = crew(2);
  const game = peaks.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  const seat = (i: number) => (game.tvView().data as any).seats[i];
  for (const p of players) {
    game.dev('clear', p);
    game.action(p, 'take', 0);
  }
  assert.deepEqual([seat(0).state, seat(1).state, seat(0).points - seat(1).points], ['cleared', 'cleared', 30]);
  assert.equal((game.tvView().data as any).stage, 'over');
  game.dispose();
});
