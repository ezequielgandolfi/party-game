import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { ALL_CARDS, CARDS, PREVIEW, UNKNOWN, useful } from '../src/games/queue/cards.ts';
import { ALL_NOBLES, scoreOf } from '../src/games/queue/nobles.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { queue } = await import('../src/games/queue/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) mock.timers.tick(100); };
const DAY = ['king', 'biscuit', 'left', 'right', 'duke', 'duchess', 'cook', 'taster', 'cake', 'bobo', 'fog', 'ham'];
const RESERVE = ['judge', 'burp', 'attic'];

function table(count: number, day = DAY) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = queue.create(ctx, { days: [day, DAY, DAY], reserve: RESERVE }) as any;
  game.start();
  game.skip();
  wait(3);
  const data = () => game.tvView().data as any;
  const active = () => players.find((p) => p.id === data().turn)!;
  const deal = (...cards: string[]) => (game.seat(active()).hand = cards);
  const basket = (p: { id: string }) => data().baskets.find((b: any) => b.id === p.id);
  return { players, game, data, active, deal, basket };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(queue));

test('a card changes who loses their head, and everybody else waits', () => {
  const { players, game, data, active, deal, basket } = table(3);
  const me = active();
  const other = players.find((p) => p !== me)!;
  deal('ticket', 'lace');
  game.action(other, 'turn', {});
  game.action(me, 'turn', { card: 'goose' });
  game.action(me, 'turn', { card: 'ticket' });
  game.action(me, 'turn', { card: 'ticket', nobles: ['king'] });
  game.action(me, 'turn', { card: 'ticket', nobles: ['attic'] });
  game.action(me, 'turn', { card: 'ticket', nobles: ['fog', 'ham'] });
  assert.equal(data().phase, 'turn', 'none of those are allowed');
  game.action(me, 'turn', { card: 'ticket', nobles: ['fog'] });
  wait(10);
  assert.deepEqual(basket(me).heads, [{ id: 'fog' }]);
  assert.deepEqual(data().queue, DAY.filter((id) => id !== 'fog'));
  assert.notEqual(active(), me);
  assert.equal(game.playerView(me).data.hand.length, 2, 'one played, one drawn');
  game.dispose();
});

test('a choice ends the turn at once, without waiting for the clock', () => {
  const { game, data, active } = table(2);
  const me = active();
  assert.ok(game.tvView().timer.endsIn > 25_000);
  game.action(me, 'turn', {});
  assert.equal(data().phase, 'walk');
  assert.equal(game.tvView().timer, undefined);
  wait(6);
  assert.equal(data().phase, 'turn');
  assert.notEqual(active(), me);
  assert.ok(game.playerView(active()).data.canPlay);
  game.dispose();
});

test('hands stay secret', () => {
  const { players, game } = table(4);
  for (const p of players) assert.equal(game.playerView(p).data.hand.length, 4);
  for (const p of players) {
    for (const other of players.filter((o) => o !== p)) game.seat(other).hand = ['goose'];
    game.seat(p).hand = ['banana'];
    assert.ok(!JSON.stringify(game.playerView(p)).includes('goose'));
    assert.ok(!JSON.stringify(game.tvView()).match(/goose|banana/));
  }
  game.dispose();
});

test('a clown goes to somebody else', () => {
  const { players, game, data, active, basket } = table(3, ['bobo', ...DAY.filter((id) => id !== 'bobo')]);
  const me = active();
  const other = players.find((p) => p !== me)!;
  game.action(me, 'turn', {});
  wait(3);
  assert.equal(data().phase, 'give');
  game.action(me, 'give', me.id);
  assert.equal(data().phase, 'give');
  game.action(me, 'give', other.id);
  assert.equal(basket(other).score, -2);
  assert.equal(basket(me).heads.length, 0);
  game.dispose();
});

test('protected nobles cannot be picked, and quiet players cannot play cards', () => {
  const { game, data, active, deal } = table(3);
  deal('touch');
  game.action(active(), 'turn', { card: 'touch', nobles: ['biscuit'] });
  wait(10);
  deal('wig', 'mistaken', 'hush');
  game.action(active(), 'turn', { card: 'wig' });
  game.action(active(), 'turn', { card: 'mistaken', nobles: ['left', 'biscuit'] });
  assert.equal(data().phase, 'turn');
  game.action(active(), 'turn', { card: 'hush' });
  wait(10);
  deal('goose');
  assert.equal(data().hushed, true);
  game.action(active(), 'turn', { card: 'goose' });
  assert.equal(data().phase, 'turn');
  game.action(active(), 'turn', {});
  assert.equal(data().phase, 'walk');
  game.dispose();
});

test('groups score together', () => {
  const points = (...ids: string[]) => scoreOf(ids.map((id) => ({ id })));
  assert.equal(points('left', 'right', 'nap'), 9);
  assert.equal(points('duke', 'sighess'), 2);
  assert.equal(points('duke', 'duchess'), 7);
  assert.equal(points('cook', 'taster'), 2);
  assert.equal(points('cook', 'taster', 'cake', 'cheese'), 8);
  assert.equal(scoreOf([{ id: 'biscuit', extra: 2 }]), -1);
});

test('no card loses or doubles a noble', () => {
  assert.ok(ALL_NOBLES.length >= 50 && ALL_CARDS.length >= 40);
  for (const { id } of ALL_CARDS) {
    const card = CARDS[id];
    if (!card.run || !useful(card, DAY, [])) continue;
    const chosen: string[] = [];
    for (const _ of card.ask) chosen.push(card.from!(DAY, chosen).find((n) => !chosen.includes(n))!);
    const after = card.run(DAY, chosen, PREVIEW);
    const known = after.filter((n) => n !== UNKNOWN);
    assert.equal(new Set(known).size, known.length, id);
    if (card.id !== 'surprise' && card.id !== 'onemore') assert.equal(after.length, DAY.length, id);
    assert.notDeepEqual(after, DAY, id);
  }
});
