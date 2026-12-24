import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { ARTISTS, PAINTINGS } from '../src/games/fake/paintings.ts';
import type { CountTv, FakePhone, FakeTv, SeasonTv } from '../src/games/fake/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { fake } = await import('../src/games/fake/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

type Kind = 'open' | 'sealed' | 'clock' | 'fixed';

function table(count = 3) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players);
  const game = fake.create(ctx, fake.prepare!().content);
  game.start();
  game.skip();
  const tv = () => game.tvView().data as FakeTv;
  const phone = (i: number) => game.playerView(players[i]).data as FakePhone;
  const at = (id: string) => players.findIndex((p) => p.id === id);
  const act = (i: number, action: string, value?: unknown) => game.action(players[i], action, value);
  const wait = (ms: number) => { for (let t = 0; t < ms; t += 100) mock.timers.tick(100); };
  const money = () => players.map((_, i) => phone(i).money);
  /** Puts a painting up, and returns the seats of the seller, the next player and the one after. */
  function offer(kind: Kind, asked?: number) {
    const seller = at(tv().seller);
    game.dev(`kind-${kind}`);
    act(seller, 'go', asked);
    return [seller, (seller + 1) % count, (seller + 2) % count];
  }
  function next() {
    for (let i = 0; i < 100 && !(game.tvView().scene.startsWith('floor') && tv().phase === 'choose'); i++) game.skip();
  }
  return { game, players, rejected, tv, phone, at, act, wait, money, offer, next };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(fake));

test('there are many different paintings', () => {
  assert.ok(PAINTINGS.length >= 200);
  assert.equal(new Set(PAINTINGS.map((p) => p.title)).size, PAINTINGS.length);
  assert.ok(ARTISTS.every((_, i) => PAINTINGS.filter((p) => p.artist === i).length >= 40));
});

test('open: the highest bid pays the seller, and a lower one does not count', () => {
  const { act, offer, tv, money, wait, rejected } = table();
  const [seller, a, b] = offer('open');
  act(a, 'bid', 10);
  act(b, 'bid', 9);
  act(b, 'bid', 51);
  assert.equal(rejected.length, 1);
  act(b, 'bid', 12);
  act(b, 'bid', 20);
  assert.equal(tv().price, 12, 'nobody bids against themselves');
  wait(9200);
  assert.deepEqual([tv().phase, tv().sale!.price], ['sold', 12]);
  assert.deepEqual([money()[seller], money()[a], money()[b]], [62, 50, 38]);
});

test('sealed: nobody sees the bids before all are in, and a tie goes to the next in line', () => {
  const { act, offer, tv, phone, wait } = table();
  const [seller, a, b] = offer('sealed');
  const before = JSON.stringify([phone(a), phone(seller)]);
  act(b, 'answer', 17);
  assert.ok(tv().bidders.every((x) => x.bid === undefined));
  assert.equal(JSON.stringify([phone(a), phone(seller)]), before);
  act(a, 'answer', 17);
  act(seller, 'answer', 3);
  assert.equal(tv().phase, 'show');
  wait(3300);
  assert.deepEqual(tv().sale, { buyer: `p${a}`, price: 17, own: false });
});

test('clock: the first to tap pays the price of that moment', () => {
  const { act, offer, tv, wait, money } = table();
  const [seller, a, b] = offer('clock');
  const start = tv().price!;
  wait(7000);
  const { price } = tv();
  assert.ok(price! < start);
  act(b, 'take');
  act(a, 'take');
  assert.equal(tv().sale!.buyer, `p${b}`);
  assert.deepEqual([money()[b], money()[seller]], [50 - price!, 50 + price!]);
});

test('fixed: the first yes in line buys it, and without one the seller pays the bank', () => {
  const { act, offer, tv, wait, money, next } = table();
  const [, a, b] = offer('fixed', 15);
  act(b, 'answer', 1);
  act(a, 'answer', 1);
  wait(3300);
  assert.equal(tv().sale!.buyer, `p${a}`);
  next();
  const before = money();
  const [seller, c, d] = offer('fixed', 15);
  act(c, 'answer', 0);
  act(d, 'answer', 0);
  wait(3300);
  assert.equal(tv().sale!.own, true);
  assert.deepEqual(money(), before.map((m, i) => (i === seller ? m - 15 : m)));
});

/** Sells a real or forged painting for 10, and lets the buyer call the expert. */
function called(forged: boolean) {
  const t = table();
  const seller = t.at(t.tv().seller);
  const card = t.phone(seller).hand.find((c) => c.forged === forged)!;
  t.act(seller, 'sell', card.id);
  t.act(seller, 'go', 10);
  const buyer = (seller + 1) % 3;
  if (card.kind === 'open') t.act(buyer, 'bid', 10);
  if (card.kind === 'sealed' || card.kind === 'fixed') [0, 1, 2].forEach((i) => t.act(i, 'answer', i !== buyer ? 0 : card.kind === 'fixed' ? 1 : 10));
  if (card.kind === 'clock') {
    while (t.tv().price! > 10) t.wait(100);
    t.act(buyer, 'take');
  }
  while (t.tv().phase !== 'doubt') t.wait(100);
  const { price } = t.tv().sale!;
  t.act(buyer, 'expert');
  assert.equal(t.tv().verdict, undefined, 'the TV does not know before the verdict');
  while (t.tv().phase !== 'verdict') t.wait(100);
  return { ...t, seller, buyer, price, card };
}

test('the expert: a forgery gives the money back twice, a real one costs the price again', () => {
  const caught = called(true);
  assert.deepEqual([caught.money()[caught.buyer], caught.money()[caught.seller]], [50 + caught.price, 50 - caught.price]);
  assert.ok(caught.tv().artists.every((a) => a.sold === 0), 'a caught forgery does not count as sold');
  const real = called(false);
  assert.deepEqual([real.money()[real.buyer], real.money()[real.seller]], [50 - 2 * real.price, 50 + 2 * real.price]);
  assert.equal(real.tv().artists[real.card.artist].sold, 1);
});

test('fashion pays 30, 20 and 10, and forgeries pay nothing', () => {
  const { game, money, wait, players, offer, act } = table();
  const forged = new Set<string>();
  for (let lot = 0; lot < 6; lot++) {
    players.forEach((p) => (game.playerView(p).data as FakePhone).hand.filter((c) => c.forged).forEach((c) => forged.add(c.id)));
    const [, a] = offer('sealed');
    [0, 1, 2].forEach((i) => act(i, 'answer', i === a ? 1 : 0));
    while (game.tvView().scene === 'floor-1' && (game.tvView().data as FakeTv).phase !== 'doubt') wait(100);
    act(a, 'trust');
  }
  const before = money();
  const season = () => game.tvView().data as SeasonTv;
  assert.ok(season().hung.every((x) => !x.forged && x.pays === undefined), 'nothing is known before the expert looks');
  while (season().step !== 'pay') wait(100);
  assert.deepEqual(season().artists.filter((a) => a.pays).map((a) => a.pays).sort(), [10, 20, 30].slice(-season().artists.filter((a) => a.pays).length));
  for (const x of season().hung) assert.equal(x.pays, forged.has(x.painting.id) ? 0 : season().artists[x.painting.artist].pays ?? 0);
  assert.deepEqual(money(), before.map((m, i) => m + season().hung.filter((x) => x.owner === `p${i}`).reduce((sum, x) => sum + x.pays!, 0)));
});

test('only the seller knows what is forged, and money stays secret until its safe opens', () => {
  const { game, players, tv, phone, at, act } = table(5);
  const seller = at(tv().seller);
  act(seller, 'sell', phone(seller).hand[0].id);
  assert.equal(typeof phone(seller).forged, 'boolean');
  for (const [i, p] of players.entries()) {
    const text = JSON.stringify({ ...(game.playerView(p).data as FakePhone), hand: [] });
    if (i !== seller) assert.ok(!text.includes('forged'));
  }
  assert.ok(!/forged|money/.test(JSON.stringify(game.tvView())));
  game.dev('game', players[2]);
  const safes = () => (game.tvView().data as CountTv).safes;
  assert.ok(safes().every((s) => s.money === undefined));
  game.skip();
  assert.equal(safes().filter((s) => s.money !== undefined).length, 1);
});
