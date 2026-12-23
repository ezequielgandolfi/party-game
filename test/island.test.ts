import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { island } from '../src/games/island/server.ts';
import { ITEMS, LOGS, type IslandPhone, type IslandTv, type IslandVoteTv, type ItemId } from '../src/games/island/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** `on` stops at the first moment that fits, without playing for anybody. */
function begin(count: number) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = island.create(ctx, undefined) as any;
  const tv = () => game.tvView().data as IslandTv;
  const phone = (i: number) => game.playerView(players[i]).data as IslandPhone;
  const act = (i: number, action: string, value?: unknown) => game.action(players[i], action, value);
  const seat = (i: number) => game.seats.get(players[i]);
  const scene = () => (game.tvView().scene as string).split('-')[0];
  const on = (fits: () => boolean) => {
    for (let s = 0; s < 3000 && !fits(); s++) mock.timers.tick(100);
    assert.ok(fits(), `stuck in ${scene()} ${tv().stage}`);
  };
  const stage = (name: string) => on(() => scene() === 'beach' && tv().stage === name && Boolean(game.timer()));
  const evening = (food: number, water: number, places = 0) => {
    stage('talk');
    Object.assign(game, { food, water, places, day: Math.max(3, game.day), stormDay: 8 });
    players.forEach((_, i) => act(i, 'ready'));
  };
  const accuse = (id: string) => players.forEach((p, i) => act(i, 'accuse', p.id === id ? players.find((q) => q.id !== id && !game.seats.get(q).out)!.id : id));
  game.monkeyLoves = true;
  for (const p of players) game.seats.get(p).items = [];
  game.start();
  game.skip();
  return { players, game, tv, phone, act, seat, scene, on, stage, evening, accuse };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(island));

test('the TV and the others only learn how much is missing, never who hid it', () => {
  const { game, players, tv, phone, act, stage, on } = begin(4);
  stage('choose');
  act(0, 'job', 'water');
  act(1, 'job', 'water');
  const each = phone(0).job!.got;
  const others = () => JSON.stringify([game.tvView(), ...players.slice(1).map((p) => game.playerView(p))]);
  const before = others();
  const { water } = tv();
  act(0, 'bring', true);
  assert.equal(others().replace(/"ready":true/g, '"ready":false'), before.replace(/"ready":true/g, '"ready":false'));
  act(1, 'bring', false);
  act(2, 'job', 'wreck');
  act(3, 'job', 'wreck');
  const found = phone(2).items[0];
  assert.ok(!others().includes('"kept":true'));
  assert.ok(!new RegExp(`"${found}"(?!:)`).test(JSON.stringify([game.tvView(), game.playerView(players[0])])));
  on(() => tv().kind === 'waterIn');
  assert.equal(tv().water, water + each * 2 - 1);
  assert.deepEqual(phone(0).bag, { food: 0, water: 1 });
  game.dispose();
});

test('whoever has the most votes goes, and the camp gets what was in the bag', () => {
  const { game, players, tv, phone, act, seat, scene, on, stage, evening, accuse } = begin(5);
  seat(2).bag.food = 1;
  evening(4, 9);
  stage('short');
  players.forEach((_, i) => act(i, 'ready'));
  assert.equal(scene(), 'vote');
  accuse('p2');
  on(() => scene() === 'exile');
  assert.deepEqual(tv().exiled, { ids: ['p2'], bag: { food: 1, water: 0 }, items: [] });
  assert.equal(tv().food, 5);
  assert.ok(phone(2).out);
  on(() => tv().stage === 'dinner');
  assert.deepEqual([tv().food, tv().water], [1, 5]);
  game.dispose();
});

test('eating your own food in public makes you safe, and can be enough for all', () => {
  const { game, act, seat, scene, tv, phone, stage, evening } = begin(4);
  seat(0).items = ['sardines'];
  evening(2, 9);
  stage('short');
  act(0, 'play', { item: 'sardines', me: true });
  assert.equal(tv().show!.by, 'p0');
  assert.ok(phone(0).safe);
  mock.timers.tick(4000);
  for (let i = 0; i < 4; i++) act(i, 'ready');
  assert.equal(scene(), 'vote');
  assert.ok(!(game.tvView().data as IslandVoteTv).board.suspects.some((s) => s.id === 'p0'));
  game.dispose();

  const again = begin(4);
  again.seat(1).bag.food = 1;
  again.evening(3, 9);
  again.stage('short');
  again.act(1, 'eat', 'food');
  again.on(() => again.tv().stage === 'dinner');
  assert.equal(again.tv().food, 0);
  again.game.dispose();
});

const FIRST_FREE = 3;
test('at most one of a small group is sent away per evening, and nobody in the first two days', () => {
  const { game, players, act, seat, scene, tv, on, stage, evening, accuse } = begin(4);
  stage('talk');
  assert.equal(tv().leave, undefined);
  evening(0, 0);
  stage('short');
  players.forEach((_, i) => act(i, 'ready'));
  accuse('p1');
  on(() => tv().stage === 'dinner' && scene() === 'beach');
  assert.equal(tv().people.filter((p) => p.out).length, 1);
  assert.ok(seat(1).out);
  game.dispose();
  for (let i = 0; i < 20; i++) {
    const quick = begin(3);
    quick.on(() => quick.game.day === FIRST_FREE);
    assert.ok(quick.tv().people.every((p) => !p.out));
    quick.game.dispose();
  }
});

test('the outcasts break a tie, in secret help or haunt, and can be saved by the travellers', () => {
  const { game, players, act, seat, scene, tv, phone, on, stage, evening } = begin(3);
  Object.assign(seat(2), { out: true });
  stage('choose');
  act(2, 'deed', { deed: 'drift' });
  act(2, 'deed', { deed: 'crab' });
  act(0, 'job', 'wood');
  act(0, 'enough');
  act(1, 'job', 'wood');
  act(1, 'enough');
  on(() => tv().kind === 'deed');
  assert.equal(tv().deed, 'drift');
  assert.equal(tv().logs, 2);
  evening(1, 9, 3);
  stage('short');
  players.forEach((_, i) => act(i, 'ready'));
  act(0, 'accuse', 'p1');
  act(1, 'accuse', 'p0');
  on(() => scene() === 'vote' && (game.tvView().data as IslandVoteTv).why === 'tie');
  act(2, 'accuse', 'p0');
  on(() => scene() === 'exile');
  assert.deepEqual(tv().exiled!.ids, ['p0']);
  assert.ok(phone(0).outcast!.open);
  act(0, 'goal', 'home');
  assert.equal(phone(0).outcast!.goal, 'home');
  stage('talk');
  Object.assign(game, { food: 5, water: 5, places: 2, stormDay: 9 });
  act(1, 'leave');
  assert.equal((game.tvView().data as IslandVoteTv).why, 'save');
  act(1, 'accuse', 'p2');
  on(() => scene() === 'sail');
  assert.deepEqual(tv().escaped, ['p1', 'p2']);
  game.dispose();
});

test('without a place for everybody, the last vote decides who stays, and a swimming ring needs no place', () => {
  const { game, players, act, seat, scene, tv, on, stage, accuse } = begin(4);
  seat(3).ring = true;
  stage('talk');
  Object.assign(game, { day: 4, stormDay: 8, places: 2, food: 9, water: 9 });
  act(0, 'leave');
  act(1, 'leave');
  assert.equal(tv().leave!.needed, 3);
  act(2, 'leave');
  act(3, 'ready');
  stage('short');
  assert.deepEqual(tv().lack, { food: 0, water: 0, place: 1 });
  players.forEach((_, i) => act(i, 'ready'));
  assert.deepEqual((game.tvView().data as IslandVoteTv).board.suspects.map((s) => s.id), ['p0', 'p1', 'p2']);
  accuse('p0');
  on(() => scene() === 'sail');
  assert.deepEqual(tv().escaped, ['p1', 'p2', 'p3']);
  game.dispose();
});

test('every item can be played, and does what it says to the supplies', () => {
  for (const item of Object.keys(ITEMS) as ItemId[]) {
    const { game, act, seat, tv, stage } = begin(3);
    stage('talk');
    seat(0).items = [item];
    const before = tv();
    act(0, 'play', { item, target: 'p1' });
    const after = tv();
    assert.equal(after.show?.item, item);
    if (item !== 'map') assert.deepEqual(seat(0).items, []);
    assert.equal(after.food - before.food, ITEMS[item].food ?? 0, item);
    assert.equal(after.water - before.water, ITEMS[item].water ?? 0, item);
    const wood = (d: IslandTv) => d.logs + d.places * LOGS;
    assert.equal(wood(after) - wood(before), item === 'door' ? 3 : item === 'mattress' ? LOGS : 0, item);
    game.dispose();
  }
});
