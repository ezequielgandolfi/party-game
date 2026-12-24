import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { stairs } = await import('../src/games/stairs/server.ts');
const { CARDS, cardOf, describe, ITEMS } = await import('../src/games/stairs/cards.ts');
const { begin, foeTurn, nextTurn, play, startFight, takeItem } = await import('../src/games/stairs/climb.ts');
const { FOES } = await import('../src/games/stairs/foes.ts');
const { cardArt, foeArt, itemArt } = await import('../src/client/lib/stairs.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** The first fight, against a foe with this many hits to give, and with this hand. */
function meet(hand: string[], items: string[] = []) {
  const climb = begin();
  climb.items = items;
  climb.plan[0] = 'mat';
  startFight(climb);
  climb.fight!.hand = hand;
  climb.fight!.pile = ['poke', 'poke', 'poke', 'poke', 'poke', 'poke'];
  return { climb, fight: climb.fight!, me: climb.me, foe: climb.fight!.foe };
}

test('it ends, whether somebody plays or not', () => endsAtEverySize(stairs));

test('everything has a picture, and practising a card changes it', () => {
  for (const id of Object.keys(CARDS)) {
    assert.ok(id === 'leaflet' || cardArt(id) !== cardArt('leaflet'), id);
    const better = cardOf(`${id}+`)!;
    assert.ok(better.cost < CARDS[id].cost || describe(`${id}+`) !== describe(id), id);
  }
  for (const id of Object.keys(FOES)) assert.ok(!foeArt(id).includes('undefined'), id);
  for (const id of Object.keys(ITEMS)) assert.ok(!itemArt(id).includes('undefined'), id);
});

test('a card costs energy, and cover, grumpy and wobbly change the damage', () => {
  const { climb, fight, me, foe } = meet(['yodel', 'remark', 'poke', 'coat']);
  const before = foe.health;
  play(climb, 0);
  assert.equal(play(climb, 0), 6);
  assert.equal(play(climb, 0), 12, 'half as much again, because it is wobbly');
  assert.equal(foe.health, before - 18);
  assert.equal(play(climb, 0), undefined, 'there is no energy left');
  assert.deepEqual([fight.energy, fight.used], [0, ['remark', 'poke']], 'a yodel only works once');
  assert.equal(me.cover, 0);
});

test('the enemy does what it announced, and cover stops it', () => {
  const { climb, me, foe } = meet(['coat']);
  play(climb, 0);
  const hit = FOES.mat.moves[0].hit!;
  const turn = foeTurn(climb);
  assert.deepEqual([turn.stopped, turn.damage, me.health], [5, hit - 5, me.most - hit + 5]);
  nextTurn(climb);
  assert.deepEqual([me.cover, climb.fight!.hand.length], [0, 5]);
  foeTurn(climb);
  assert.ok(foe.cover > 0);
});

test('an enemy can die of shame before it moves', () => {
  const { climb, me, foe } = meet(['photos']);
  play(climb, 0);
  foe.health = 5;
  foeTurn(climb);
  assert.deepEqual([foe.health, foe.shame, me.health], [0, 4, me.most]);
});

test('things help in every fight, and vitamins at once', () => {
  const { climb, me, foe } = meet([], ['socks', 'album', 'doorstop', 'thermos']);
  assert.deepEqual([me.cover, foe.shame, me.prickly, climb.fight!.energy], [7, 4, 3, 4]);
  const { most } = me;
  takeItem(climb, 'vitamins');
  assert.equal(me.most, most + 12);
});

test('a double tap plays only one card', () => {
  const [player] = crew(1);
  const game = stairs.create(fakeContext([player]).ctx, undefined);
  game.start();
  game.skip();
  const view = () => game.playerView(player).data as any;
  const { n, fight } = view();
  assert.equal(fight.hand.length, 5);
  const index = fight.hand.findIndex((id: string) => id !== 'list');
  game.action(player, 'play', { index, n });
  game.action(player, 'play', { index, n });
  game.action(player, 'play', undefined);
  assert.equal(view().fight.hand.length, 4);
  game.dispose();
});

test('a landing makes one card better', () => {
  const [player] = crew(1);
  const game = stairs.create(fakeContext([player]).ctx, undefined);
  game.start();
  game.skip();
  game.dev('landing');
  const view = () => game.playerView(player).data as any;
  const { floor } = view();
  game.action(player, 'practise', 99);
  assert.equal(view().floor, floor);
  game.action(player, 'practise', 0);
  assert.deepEqual([view().floor, view().deck[0]], [floor + 1, 'poke+']);
  game.dispose();
});
