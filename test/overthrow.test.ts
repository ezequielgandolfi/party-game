import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { overthrow } = await import('../src/games/overthrow/server.ts');
const { begin, cheapest, fall, FRESH, isPlay, pay, strike, threat } = await import('../src/games/overthrow/fight.ts');

const card = (suit: 'S' | 'H' | 'C' | 'D', value: number) => 'SHCD'.indexOf(suit) * 13 + value - 1;
const QUEEN = 12;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** Two players against the queen of spades, with a jack behind her. */
function against(hand: number[], other: number[] = []) {
  const fight = begin(['a', 'b']);
  Object.assign(fight, { hands: new Map([['a', [...hand]], ['b', [...other]]]), deck: [], discard: [], royals: [card('S', QUEEN), card('H', 11)], health: 31 });
  return fight;
}

test('it ends at every size, whether people play or not', () => endsAtEverySize(overthrow));

test('cards go together with the same number, or with an ace', () => {
  assert.ok(isPlay([card('S', 4)]) && isPlay([card('S', 4), card('H', 4), card('D', 4)]) && isPlay([card('S', 1), card('H', 9)]));
  assert.ok(!isPlay([]) && !isPlay([card('S', 4), card('H', 5)]) && !isPlay([card('S', 1), card('H', 9), card('C', 9)]) && !isPlay([3, 3]));
});

test('clubs hit twice as hard, and spades do nothing against the queen of spades', () => {
  const fight = against([card('C', 5), card('S', 5), card('S', 3)]);
  assert.equal(strike(fight, 'a', [card('C', 5), card('S', 5)])!.damage, 20);
  assert.deepEqual([fight.health, fight.shield, threat(fight)], [11, 0, 12]);
  fight.royals.shift();
  strike(fight, 'a', [card('S', 3)]);
  assert.deepEqual([fight.shield, threat(fight)], [3, 6]);
});

test('diamonds deal around the table, and hearts bring back what was thrown away', () => {
  const fight = against([card('D', 3), card('H', 2)]);
  fight.deck = [20, 21, 22, 23];
  assert.equal(strike(fight, 'a', [card('D', 3)])!.drawn, 3);
  assert.deepEqual([fight.hands.get('a'), fight.hands.get('b')], [[card('H', 2), 23, 21], [22]]);
  fight.discard = [40, 41, 42];
  strike(fight, 'a', [card('H', 2)]);
  assert.deepEqual([fight.deck.length, fight.discard.length], [3, 2]);
});

test('only an exact hit makes a royal join', () => {
  for (const [health, fell] of [[10, 'joined'], [9, 'fell']] as const) {
    const fight = against([card('C', 5)]);
    fight.health = health;
    assert.equal(strike(fight, 'a', [card('C', 5)])!.fell, fell);
    assert.deepEqual([fight.deck.includes(card('S', QUEEN)), fight.royals.length, fight.health], [fell === 'joined', 1, 22]);
  }
});

test('whoever pays gives enough cards, and whoever cannot loses a torch and starts again', () => {
  const fight = against([card('H', 8), card('H', 3), card('C', 9)]);
  assert.ok(!pay(fight, 'a', [card('H', 8)]));
  assert.deepEqual(cheapest(fight.hands.get('a')!, 12)!.sort(), [card('H', 3), card('C', 9)].sort());
  assert.ok(pay(fight, 'a', [card('H', 3), card('C', 9)]));
  fight.discard.push(1, 2, 3, 4);
  fall(fight, 'a');
  assert.deepEqual([fight.torches, fight.hands.get('a')!.length], [2, FRESH]);
});

test('only the player whose turn it is can attack', () => {
  const players = crew(2);
  const game = overthrow.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  const hand = (i: number) => (game.playerView(players[i]).data as any).hand as number[];
  game.action(players[1], 'strike', [hand(1)[0]]);
  assert.equal(hand(1).length, 7);
  game.action(players[0], 'strike', [hand(1)[0]]);
  game.action(players[0], 'strike', 'nonsense');
  assert.equal((game.tvView().data as any).step, 'strike');
  game.action(players[0], 'strike', [hand(0)[0]]);
  assert.equal((game.tvView().data as any).step, 'show');
  game.dispose();
});
