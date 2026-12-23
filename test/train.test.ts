import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { train } from '../src/games/train/server.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

type Setup = { car?: number; roof?: boolean; mess?: number; plan: [card: string, way?: number][] };

/** Three bandits who play in this order, without tunnels or loot, and with the sheriff in the locomotive. */
function robbery(...setups: Setup[]) {
  const players = crew(3);
  const game = train.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  const inside = game as any;
  const bandits = players.map((p) => inside.seats.find((b: any) => b.player === p));
  inside.order = bandits;
  inside.slots = ['open', 'open', 'open', 'open', 'tunnel'];
  inside.events[0] = 'rich';
  inside.loot = [];
  setups.forEach(({ car = 0, roof = false, mess = 0, plan }, i) => {
    const cards = [...plan, ...Array(5 - plan.length).fill(['messy'])].map(([card, way], n) => ({ id: `c${n}`, card, way }));
    Object.assign(bandits[i], { car, roof, mess, hand: [...cards.map(({ id, card }) => ({ id, card })), { id: 'spare', card: 'grab' }] });
    game.action(players[i], 'plan', cards);
  });
  const data = () => game.tvView().data as any;
  const phone = (i: number) => game.playerView(players[i]).data as any;
  const depart = () => players.forEach((p) => game.action(p, 'keep', undefined));
  /** Until something of this kind happens. */
  const until = (kind: string) => {
    for (let i = 0; i < 600 && data().kind !== kind; i++) mock.timers.tick(100);
    assert.equal(data().kind, kind);
  };
  const seat = (i: number) => data().bandits[i];
  const loot = (value: number, car: number, roof = false, kind = 'purse') => inside.loot.push({ id: 100 + inside.loot.length, kind, value, car, roof });
  return { players, game, data, phone, depart, until, seat, loot };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(train));

test('nobody sees a plan before all are ready, or a card in a tunnel before it is played', () => {
  const { players, game, data, phone, depart, seat } = robbery({ plan: [['walk', 1]] }, { plan: [['climb']] });
  assert.deepEqual([seat(0).ready, seat(0).plan, seat(2).ready], [true, [], false]);
  assert.ok(!JSON.stringify([data(), phone(1)]).includes('walk'));
  mock.timers.tick(90_000);
  assert.equal(data().phase, 'swap');
  assert.deepEqual(seat(0).plan.map((c: any) => c.card ?? c), ['walk', 'messy', 'messy', 'messy', 'hidden']);
  game.action(players[0], 'swap', { slot: 0, card: { id: 'spare' } });
  assert.equal(seat(0).ready, false, 'open cards stay');
  game.action(players[0], 'swap', { slot: 4, card: { id: 'spare' } });
  assert.deepEqual([seat(0).ready, seat(0).plan[4], phone(0).plan[4].card], [true, 'hidden', 'grab']);
  depart();
  game.dispose();
});

test('a plan needs five different cards of the hand, and a direction to walk', () => {
  const { players, game, seat } = robbery({ plan: [['climb']] }, { plan: [['climb']] });
  const hand = (game as any).seats.find((b: any) => b.player === players[2]).hand = ['walk', 'grab', 'grab', 'pie', 'climb'].map((card, i) => ({ id: `h${i}`, card }));
  const plan = hand.map((c: any) => ({ id: c.id, way: 1 }));
  for (const bad of [plan.slice(1), [plan[1], ...plan.slice(1)], [{ id: 'h0' }, ...plan.slice(1)], [{ id: 'no' }, ...plan.slice(1)], 'x', [null]]) {
    game.action(players[2], 'plan', bad);
    assert.equal(seat(2).ready, false);
  }
  game.action(players[2], 'plan', plan);
  assert.equal((game.tvView().data as any).phase, 'swap');
  game.dispose();
});

test('a punch hits the richest one in the same place, who drops the best loot for the next one to grab', () => {
  const { depart, until, seat, loot, data } = robbery(
    { car: 1, plan: [['grab'], ['messy'], ['grab']] }, { car: 1, plan: [['messy'], ['punch']] }, { car: 1, roof: true, plan: [['punch'], ['climb'], ['grab']] },
  );
  loot(200, 1);
  loot(500, 1);
  depart();
  until('grab');
  assert.equal(seat(0).money, 500);
  until('punchNothing');
  until('punch');
  assert.deepEqual([seat(0).money, seat(0).car, data().loot.map((l: any) => l.value)], [0, 0, [200, 500]]);
  until('grabNothing');
  until('grab');
  assert.equal(seat(2).money, 500);
});

test('a pie flies along the roof, but inside only to the next carriage', () => {
  const { depart, until, seat, data } = robbery({ roof: true, plan: [['pie']] }, { car: 2, roof: true, plan: [['climb'], ['pie']] }, { plan: [['messy']] });
  depart();
  until('pie');
  assert.deepEqual([data().step.ids, seat(0).pies, seat(1).mess], [['p1'], 1, 1]);
  until('pieMiss');
  assert.equal(seat(1).pies, 0);
});

test('the sheriff throws bandits out of his carriage, and the strongbox is free when he is away', () => {
  const { depart, until, seat, loot } = robbery({ car: 2, plan: [['walk', 1], ['messy'], ['climb'], ['grab']] }, { plan: [['messy'], ['sheriff', -1]] }, { plan: [['messy']] });
  loot(1000, 3, false, 'box');
  depart();
  until('caught');
  assert.deepEqual([seat(0).car, seat(0).roof, seat(0).mess], [3, true, 1]);
  until('sheriff');
  until('grab');
  assert.equal(seat(0).money, 1000);
});

test('on the roof the player chooses how far to run, and nobody else', () => {
  const { players, game, depart, until, seat, data } = robbery({ roof: true, plan: [['walk', 1]] }, { plan: [['messy']] }, { plan: [['messy']] });
  depart();
  until('choose');
  game.action(players[1], 'run', 2);
  game.action(players[0], 'run', 4);
  assert.equal(data().kind, 'choose');
  game.action(players[0], 'run', 3);
  assert.deepEqual([data().kind, seat(0).car], ['walk', 3]);
});
