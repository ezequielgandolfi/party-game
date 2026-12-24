import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { house } = await import('../src/games/house/server.ts');
const { freshDeck, planTurn, totalOf } = await import('../src/games/house/cards.ts');
const { CHEATS } = await import('../src/games/house/view.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(house));

test('an ace counts 11 only while it fits', () => {
  assert.equal(totalOf([0, 12]), 21);
  assert.equal(totalOf([0, 13]), 12);
  assert.equal(totalOf([0, 12, 8]), 20);
});

test('every trick leaves a trace that players can see, and an honest hand leaves none', () => {
  for (let i = 0; i < 4000; i++) {
    const deck = freshDeck();
    const hand = [deck.pop()!, deck.pop()!];
    const seen = [deck.pop()!, deck.pop()!, deck.pop()!, deck.pop()!];
    const wanted = [...CHEATS, undefined][i % 8];
    const { moves, claimed, cheat } = planTurn(deck, hand, wanted, seen, i % 3 > 0);
    const cards = moves.at(-1)?.cards ?? hand;
    const twice = cards.some((c, n) => seen.includes(c) || cards.indexOf(c) !== n);
    const acts = moves.flatMap((m) => m.cheat ?? []);
    if (!wanted) assert.equal(cheat, undefined);
    else assert.ok(cheat || totalOf(cards) === 21, `${wanted} did nothing`);
    assert.equal(twice, cheat === 'twin');
    assert.equal(claimed !== totalOf(cards), cheat === 'count');
    assert.deepEqual(acts, cheat && cheat !== 'count' && cheat !== 'swap' ? [cheat] : []);
    if (cheat === 'drop') assert.ok(moves.some((m, n) => n && m.cards.length < moves[n - 1].cards.length));
  }
});

test('naming the trick wins a lost hand, a wrong accusation costs chips', () => {
  const players = crew(3);
  const game = house.create(fakeContext(players).ctx, undefined) as any;
  game.start();
  game.skip();
  for (const p of players) game.action(p, 'stake', 20);
  mock.timers.tick(500);
  for (const s of game.seats) Object.assign(s, { cards: [9, 8], stood: true });
  Object.assign(game, { stage: 'turn', norbert: [9, 22], turn: { moves: [], claimed: 20, cheat: 'peek' } });
  game.call();
  game.action(players[0], 'claim', 'peek');
  game.action(players[1], 'claim', 'sleeve');
  game.action(players[2], 'claim', 'nothing');
  mock.timers.tick(1500);
  assert.equal(game.stage, 'result');
  assert.deepEqual(players.map((p) => game.board.of(p)), [150, 60, 80]);
  game.dispose();
});
