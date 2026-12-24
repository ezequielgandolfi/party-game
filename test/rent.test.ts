import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { CARDS, cardOf } from '../src/games/rent/content.ts';
import type { RentPhone, RentTv } from '../src/games/rent/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { rent } = await import('../src/games/rent/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const FACE: Record<string, number> = { 1: 0, 2: 1, 3: 2, claw: 3, heart: 4, coin: 5 };
const DULL = '1 1 2 2 3 3';

/** The first player has the turn, and the others are outside with nothing, unless `set` says otherwise. */
function begin(count: number) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = rent.create(ctx, undefined);
  const inner = game as any;
  inner.turn = players[0];
  game.start();
  inner.moveIn();
  const data = () => game.tvView().data as RentTv;
  const phone = (i: number) => game.playerView(players[i]).data as RentPhone;
  const who = (i: number) => data().tenants[i];
  const set = (i: number, values: object) => Object.assign(inner.of(players[i]), values);
  const until = (...phases: string[]) => {
    for (let i = 0; i < 400 && !phases.includes(data().phase); i++) mock.timers.tick(100);
    assert.ok(phases.includes(data().phase), `${data().phase} instead of ${phases}`);
  };
  const act = (i: number, action: string, value?: unknown) => game.action(players[i], action, value);
  /** One roll with these faces, and nothing else. */
  const roll = (faces: string) => {
    until('roll');
    act(players.findIndex((p) => p.id === data().turn), 'roll');
    faces.split(' ').forEach((face, i) => (inner.dice[i].face = FACE[face]));
    const { tally } = data();
    inner.count();
    mock.timers.tick(100);
    return tally!;
  };
  /** To the start of the turn of somebody, who then has `values`. */
  const turnOf = (i: number, values: object = {}) => {
    inner.stop();
    set(i, values);
    inner.startTurn(players[i]);
    until('roll');
  };
  const shop = () => {
    inner.stop();
    inner.openShop();
    until('shop');
  };
  const buy = (id: string) => {
    inner.shop[0] = cardOf(id);
    shop();
    act(players.findIndex((p) => p.id === data().turn), 'buy', id);
  };
  return { players, game, inner, data, phone, who, set, until, act, roll, turnOf, shop, buy };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(rent));

test('nobody takes the monster of somebody else, and the rest get one', () => {
  const players = crew(3);
  const game = rent.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  mock.timers.tick(3000);
  assert.equal(game.tvView().scene, 'pick');
  game.action(players[0], 'monster', 'duck');
  game.action(players[1], 'monster', 'duck');
  mock.timers.tick(31_000);
  const { tenants } = game.tvView().data as RentTv;
  assert.equal(tenants[0].monster, 'duck');
  assert.equal(new Set(tenants.map((t) => t.monster)).size, 3);
});

test('up to three rolls, and kept dice stay', () => {
  const { inner, data, act, until } = begin(3);
  until('roll');
  act(0, 'keep', [0, true]);
  act(1, 'roll');
  assert.equal(data().rolled, 0);
  assert.equal(data().dice.some((die) => die.kept), false, 'nothing to keep before the first roll');
  act(0, 'roll');
  act(0, 'roll');
  assert.equal(data().rolled, 1, 'the dice are still moving');
  inner.dice.forEach((die: any) => (die.face = 2));
  for (const i of [0, 1, 2, 9]) act(0, 'keep', [i, true]);
  mock.timers.tick(1000);
  act(0, 'roll');
  assert.deepEqual(data().moved, [3, 4, 5]);
  assert.deepEqual(data().dice.slice(0, 3).map((die) => die.face), [2, 2, 2]);
  mock.timers.tick(1000);
  act(0, 'roll');
  assert.equal(data().phase, 'landed');
});

test('three equal numbers are points, and each extra one adds a point', () => {
  const { roll, who, until, data } = begin(3);
  assert.equal(roll('1 1 2 2 3 3').points, 0);
  assert.equal(begin(3).roll('1 1 1 2 3 3').points, 1);
  assert.equal(begin(3).roll('1 1 1 3 3 3').points, 4);
  const three = begin(3);
  assert.equal(three.roll('3 3 3 3 coin heart').points, 4);
  three.until('event');
  assert.equal(three.who(0).points, 4);
  until('event');
  assert.equal(data().event!.kind, 'nothing');
  assert.equal(who(0).points, 0);
});

test('the city: a point to enter, rent every turn, no healing, and its claws hit everybody outside', () => {
  const { roll, who, until, turnOf, data } = begin(3);
  roll('claw claw 1 1 2 2');
  assert.deepEqual(data().tenants.map((t) => t.health), [10, 10, 10], 'nobody was in the city to hit');
  until('roll');
  assert.equal(who(0).place, 0);
  assert.equal(who(0).points, 1);
  turnOf(0, { health: 5 });
  assert.equal(who(0).points, 3);
  roll('claw claw heart heart 1 2');
  until('roll');
  assert.deepEqual(data().tenants.map((t) => t.health), [5, 8, 8]);
});

test('whoever is hit in the city can leave, and then the attacker moves in', () => {
  const { roll, who, until, set, act, data, phone } = begin(3);
  set(1, { place: 0 });
  roll('claw claw claw 1 2 3');
  until('leave');
  assert.deepEqual(data().tenants.map((t) => t.health), [10, 7, 10], 'the other one outside is safe');
  act(2, 'leave');
  assert.deepEqual(data().asked, ['p1']);
  act(1, 'leave');
  until('roll');
  assert.equal(who(1).place, undefined);
  assert.equal(who(0).place, 0);

  const stays = begin(3);
  stays.set(1, { place: 0 });
  stays.roll('claw 1 1 2 2 3');
  stays.until('leave');
  stays.act(1, 'stay');
  stays.until('roll');
  assert.equal(stays.who(1).place, 0);
  assert.equal(stays.who(0).place, undefined);
  assert.equal(phone(0).chose, undefined);
});

test('with many players two live in the city, and only they know what they chose until both did', () => {
  const { game, players, roll, who, until, set, act } = begin(6);
  set(1, { place: 0, points: 0 });
  set(2, { place: 1, points: 0 });
  roll('claw 1 1 2 2 3');
  until('leave');
  act(1, 'leave');
  const seen = [game.tvView(), ...players.filter((_, i) => i !== 1).map((p) => game.playerView(p))].map((v) => JSON.stringify(v.data));
  assert.ok(seen.every((view) => !view.includes('chose')));
  assert.equal((game.playerView(players[1]).data as RentPhone).chose, 'leave');
  act(2, 'stay');
  until('roll');
  assert.deepEqual([who(0).place, who(1).place, who(2).place], [0, undefined, 1]);
});

test('a knocked-out monster loses points, and plays its next turn with fewer dice', () => {
  const { roll, who, until, set, turnOf, data } = begin(3);
  set(0, { place: 0 });
  set(1, { health: 2, points: 5 });
  roll('claw claw 1 1 2 2');
  until('roll');
  assert.equal(who(0).points, 2);
  assert.equal(data().turn, 'p1');
  assert.equal(who(1).points, 2);
  assert.equal(who(1).health, 6);
  assert.equal(data().dice.length, 4);
  turnOf(1);
  assert.equal(data().dice.length, 6);
});

test('the first with enough points wins at once', () => {
  const { game, players, roll, until, set } = begin(3);
  set(0, { points: 17 });
  roll('3 3 3 claw claw coin');
  until('won');
  mock.timers.tick(4600);
  assert.equal(game.tvView().scene, 'final');
  assert.equal((game.playerView(players[0]).data as any).place, 1);
});

test('new cards cost 2 coins, and nobody buys what they cannot pay', () => {
  const { inner, data, set, shop, act, who } = begin(3);
  inner.shop[0] = cardOf('tower');
  // Only one of each card exists, so the deck must not deal it again.
  inner.deck = inner.deck.filter((c: { id: string }) => c.id !== 'tower');
  set(0, { coins: 6 });
  shop();
  act(0, 'buy', 'tower');
  assert.equal(data().phase, 'shop');
  const before = data().shop;
  act(0, 'sweep');
  assert.equal(who(0).coins, 4);
  assert.ok(data().shop.every((id) => !before.includes(id)));
});

/** Every card, played once: what it needs to show that it does what it says. */
type Table = ReturnType<typeof begin>;
const EFFECTS: Record<string, (t: Table, id: string) => void> = {
  arm: (t) => (t.turnOf(0), assert.equal(t.data().dice.length, 7)),
  coffee: (t) => assert.equal(t.data().rolls, 4),
  ring: (t) => assert.equal(t.roll('claw 1 1 2 2 3').damage, 2),
  boots: (t) => assert.equal(t.roll(DULL).damage, 1),
  helmet: (t) => {
    t.set(1, { place: 0 });
    t.turnOf(1);
    assert.deepEqual(t.roll('claw claw 1 1 2 2').hits, [{ id: 'p0', damage: 1 }, { id: 'p2', damage: 2 }]);
  },
  cactus: (t) => {
    t.set(1, { place: 0 });
    t.turnOf(1);
    t.roll('claw 1 1 2 2 3');
    t.until('roll');
    assert.equal(t.who(1).health, 9);
  },
  lunch: (t) => assert.deepEqual([t.who(0).health, t.who(0).full], [12, 12]),
  increase: (t) => (t.turnOf(0, { place: 0, points: 0 }), assert.equal(t.who(0).points, 3)),
  carpet: (t) => {
    t.roll('claw 1 1 2 2 3');
    t.until('roll', 'shop');
    assert.equal(t.who(0).points, 2);
  },
  bath: (t) => (t.set(0, { place: 0, health: 5 }), assert.equal(t.roll('heart heart 1 1 2 2').heal, 2)),
  piggy: (t) => (t.turnOf(0, { coins: 0 }), assert.equal(t.who(0).coins, 1)),
  soup: (t) => (t.turnOf(0, { health: 5 }), assert.equal(t.who(0).health, 6)),
  halo: (t) => assert.equal(t.roll(DULL).points, 1),
  loyalty: (t) => {
    t.inner.shop[1] = cardOf('tower');
    assert.equal(t.phone(0).prices[1], 6);
    assert.equal(t.phone(1).prices[1], 7);
  },
  receipts: (t) => (t.buy('soup'), assert.equal(t.who(0).points, 1)),
  candle: (t) => assert.equal(t.roll('1 1 1 2 2 3').points, 3),
  tutu: (t) => assert.equal(t.roll('2 2 2 1 1 3').points, 4),
  bears: (t) => assert.equal(t.roll('3 3 3 1 1 2').points, 5),
  school: (t) => assert.equal(t.roll('1 2 3 coin coin coin').points, 2),
  album: (t) => assert.equal(t.roll('1 2 3 claw heart coin').points, 5),
  fingers: (t) => {
    t.set(0, { place: 0, coins: 0 });
    t.set(1, { coins: 3 });
    t.roll('claw 1 1 2 2 3');
    t.until('roll', 'shop');
    assert.deepEqual([t.who(0).coins, t.who(1).coins, t.who(2).coins], [1, 2, 0]);
  },
  bill: (t) => {
    t.set(0, { place: 0, points: 0 });
    t.set(1, { health: 1 });
    t.roll('claw 1 1 2 2 3');
    t.until('roll', 'shop');
    assert.equal(t.who(0).points, 4);
  },
  cat: (t) => {
    knockOut(t);
    assert.deepEqual([t.who(0).health, t.who(0).out, t.who(0).points, t.who(0).cards], [5, false, 6, []]);
  },
  insurance: (t) => (knockOut(t), assert.deepEqual([t.who(0).out, t.who(0).points], [true, 6])),
  clock: (t) => {
    knockOut(t);
    t.turnOf(0);
    assert.deepEqual([t.who(0).health, t.data().dice.length], [10, 6]);
  },
  slide: (t) => {
    t.set(0, { place: 0, health: 8 });
    t.turnOf(1);
    t.roll('claw claw claw 1 1 2');
    t.until('leave');
    assert.equal(t.who(0).health, 5);
    t.act(0, 'leave');
    t.until('roll');
    assert.deepEqual([t.who(0).health, t.who(1).place], [8, 0]);
  },
  plaster: (t) => (t.set(0, { health: 4 }), assert.equal(t.roll('heart heart 1 1 2 2').heal, 3)),
  magnet: (t) => assert.equal(t.roll('coin coin 1 1 2 2').coins, 3),
  pizza: (t) => assert.equal(t.who(0).health, 9),
  spa: (t) => assert.equal(t.who(0).health, 10),
  kiosk: (t) => assert.equal(t.who(0).points, 8),
  flats: (t) => assert.equal(t.who(0).points, 9),
  tower: (t) => assert.equal(t.who(0).points, 10),
  burp: (t) => assert.deepEqual(t.data().tenants.map((x) => x.health), [5, 8, 8]),
  quake: (t) => assert.deepEqual(t.data().tenants.map((x) => x.health), [5, 7, 7]),
  piano: (t) => assert.deepEqual(t.data().tenants.map((x) => x.health), [5, 10, 6]),
  letter: (t) => assert.deepEqual(t.data().tenants.map((x) => x.points), [8, 4, 7]),
  tax: (t) => assert.deepEqual(t.data().tenants.map((x) => x.points), [8, 3, 8]),
  wallets: (t) => assert.deepEqual(t.data().tenants.map((x) => x.coins), [3 + 20 - 3, 0, 3]),
  lottery: (t) => assert.ok(t.who(0).coins > 17 && t.who(0).coins <= 25),
  taxi: (t) => {
    t.until('shop');
    assert.deepEqual([t.who(0).place, t.who(2).place, t.who(0).points], [0, undefined, 7]);
  },
  party: (t) => assert.deepEqual([t.who(0).health, t.who(0).points, t.who(1).health], [7, 8, 10]),
  selfie: (t) => assert.deepEqual([t.who(0).health, t.who(0).points], [2, 9]),
  again: (t) => {
    t.until('shop');
    t.act(0, 'done');
    t.until('roll');
    assert.equal(t.data().turn, 'p0');
    assert.equal(t.data().rolled, 0);
  },
  trophies: (t) => assert.equal(t.who(0).points, 7),
  repo: (t) => assert.deepEqual([t.who(1).cards, t.who(2).cards], [['soup'], []]),
};

/** The first one has 6 points and falls. */
function knockOut(t: Table) {
  t.set(0, { points: 6, health: 1 });
  t.set(1, { place: 0 });
  t.turnOf(1);
  t.roll('claw 1 1 2 2 3');
  t.until('roll', 'shop');
}

test('every card does what it says', () => {
  assert.deepEqual(Object.keys(EFFECTS).sort(), CARDS.map((c) => c.id).sort());
  for (const card of CARDS) {
    const t = begin(3);
    t.until('roll');
    if (card.once) {
      t.set(0, { points: 6, health: 5, coins: 20 });
      t.set(1, { points: 4, coins: 1, cards: ['soup'] });
      t.set(2, { points: 9, coins: 5, cards: ['bath'], place: 0 });
      t.buy(card.id);
    } else {
      t.set(0, { coins: 20 });
      t.buy(card.id);
      if (card.id !== 'lunch') t.turnOf(0, { points: 0, coins: 20 });
    }
    try {
      EFFECTS[card.id](t, card.id);
    } catch (error) {
      throw new Error(`${card.name}: ${(error as Error).message}`);
    }
  }
});
