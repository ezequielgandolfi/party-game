import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { customs } from '../src/games/customs/server.ts';
import { FINE, GUESS_PAYS, INFO, isLegal, SORRY, START_COINS, WANTED_REWARD, type CustomsPhone, type CustomsTv, type Good } from '../src/games/customs/view.ts';
import type { Player } from '../src/server/game.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

/** Everybody holds these six cards, and the officer looks for penguins. */
const HAND: Good[] = ['sock', 'sock', 'sock', 'duck', 'pigeon', 'penguin'];

function airport(count = 3) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = customs.create(ctx, undefined);
  for (const seat of (game as any).seats.values()) seat.hand.forEach((c: any, i: number) => (c.good = HAND[i]));
  game.start();
  game.skip();
  const data = () => game.tvView().data as CustomsTv;
  const phone = (p: Player) => game.playerView(p).data as CustomsPhone;
  const by = (id: string) => players.find((p) => p.id === id)!;
  const coins = (p: Player) => data().seats.find((s) => s.id === p.id)!.coins;
  const officer = by(data().officer);
  const pack = (p: Player, goods: Good[], kind = 'sock') => {
    const left = [...phone(p).hand];
    const cards = goods.map((g) => left.splice(left.findIndex((c) => c.good === g), 1)[0].id);
    game.action(p, 'pack', { cards, kind });
  };
  /** Packs the same for everybody, and returns who is at the desk first. */
  const toDesk = (goods: Good[]) => {
    game.action(officer, 'wanted', 'penguin');
    for (const p of players) if (p !== officer) pack(p, goods);
    wait(4);
    assert.equal(data().phase, 'desk');
    const passenger = by(data().bag!.id);
    return { passenger, others: players.filter((p) => p !== officer && p !== passenger) };
  };
  return { players, game, data, phone, by, coins, officer, pack, toDesk };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(customs));

test('an honest suitcase costs the officer, and a lie costs the passenger the goods and a fine', () => {
  for (const goods of [['sock', 'sock', 'sock'], ['sock', 'duck', 'penguin']] as Good[][]) {
    const { game, data, coins, officer, toDesk } = airport();
    const { passenger, others: [other] } = toDesk(goods);
    game.action(other, 'guess', 'yes');
    game.action(officer, 'open', undefined);
    assert.equal(data().phase, 'desk', 'the officer has to listen first');
    wait(7);
    game.action(officer, 'open', undefined);
    while (data().phase !== 'guesses') wait(1);
    const honest = goods.every((g) => g === 'sock');
    assert.equal(coins(passenger), START_COINS + (honest ? 3 * SORRY : -2 * FINE));
    assert.equal(coins(officer), START_COINS + (honest ? -3 * SORRY : 2 * FINE + WANTED_REWARD));
    assert.equal(coins(other), START_COINS + (honest ? 0 : GUESS_PAYS.yes));
    assert.deepEqual(data().seats.find((s) => s.id === passenger.id)!.seen, goods.filter((g) => g === 'sock'));
    game.dispose();
  }
});

test('a bribe can be refused and raised, and then the suitcase stays closed', () => {
  const { game, data, phone, coins, officer, toDesk } = airport();
  const { passenger, others: [other] } = toDesk(['penguin']);
  game.action(other, 'offer', 5);
  game.action(passenger, 'offer', START_COINS + 1);
  assert.equal(phone(officer).offers!.received.length, 0);
  game.action(passenger, 'offer', 2);
  game.action(officer, 'refuse', phone(officer).offers!.received[0].id);
  assert.equal(phone(passenger).offers!.sent[0].state, 'refused');
  game.action(passenger, 'offer', 6);
  game.action(officer, 'take', phone(officer).offers!.received.find((o) => o.state === 'open')!.id);
  assert.equal(coins(passenger), START_COINS - 6);
  assert.equal(coins(officer), START_COINS + 6);
  assert.equal(data().seats.find((s) => s.id === passenger.id)!.closed, 1);
  assert.deepEqual(phone(passenger).stock, ['penguin']);
  game.dispose();
});

test('nobody else sees the goods, what somebody saw, a guess or an offer', () => {
  const { players, game, data, phone, officer, pack, by, toDesk } = airport(4);
  const first = players.find((p) => p !== officer)!;
  game.action(officer, 'wanted', 'pigeon');
  assert.ok(!JSON.stringify([data(), phone(first)]).includes('"wanted":"pigeon"'), 'the poster comes after packing');
  pack(first, ['pigeon', 'penguin']);
  toDesk(['pigeon', 'penguin']);
  const { bag } = data();
  const [passenger, peeker] = [by(bag!.id), by(bag!.peeker)];
  const last = players.find((p) => ![officer, passenger, peeker].includes(p))!;
  game.action(passenger, 'offer', 3);
  game.action(peeker, 'guess', 'yes');
  assert.ok(!isLegal(phone(peeker).saw!));
  assert.deepEqual(phone(passenger).packed!.items, ['pigeon', 'penguin']);
  for (const view of [data(), phone(last)]) {
    assert.deepEqual(view.bag!.items, []);
    assert.ok(!('offers' in view && view.offers) && !('saw' in view && view.saw) && !view.guesses);
  }
  assert.ok(!phone(officer).saw && !phone(officer).packed && !phone(officer).guess);
  assert.ok(!phone(peeker).offers);
  wait(7);
  game.action(officer, 'free', undefined);
  wait(1);
  for (const view of [data(), phone(officer), phone(last)]) assert.deepEqual(view.bag!.items, [], 'a closed suitcase stays secret');
  game.dispose();
});

test('cards are swapped once, and only real cards can be packed', () => {
  const { players, game, phone, officer } = airport();
  const player = players.find((p) => p !== officer)!;
  const ids = phone(player).hand.map((c) => c.id);
  game.action(player, 'swap', { cards: ids.slice(0, 4) });
  assert.equal(phone(player).swapped, false);
  game.action(player, 'swap', { cards: ids.slice(0, 3) });
  const now = phone(player).hand.map((c) => c.id);
  assert.deepEqual(now.slice(0, 3), ids.slice(3));
  game.action(player, 'swap', { cards: now.slice(0, 1) });
  assert.deepEqual(phone(player).hand.map((c) => c.id), now);
  for (const cards of [[], now, [now[0], now[0]], [ids[0]]]) game.action(player, 'pack', { cards, kind: 'sock' });
  game.action(player, 'pack', { cards: now.slice(0, 2), kind: 'penguin' });
  assert.equal(phone(player).packed, undefined);
  game.dispose();
});

test('at the end everything is sold, and the most of a kind gets a bonus', () => {
  const { game, coins, officer, toDesk, data } = airport();
  const { passenger } = toDesk(['sock', 'penguin']);
  wait(7);
  game.action(officer, 'free', undefined);
  game.dev('stalls');
  while (data().phase === 'stall') wait(1);
  assert.equal(coins(passenger), START_COINS + INFO.sock.price + INFO.penguin.price + 8);
  assert.equal(coins(officer), START_COINS);
  game.dispose();
});
