import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { halfOf, LUGGAGE, PLACES, START, type HuntId, type PlaceId, type TrickId } from '../src/games/smell/content.ts';
import { drawMap, smell } from '../src/games/smell/server.ts';
import { DROOL_DAY, GOALS } from '../src/games/smell/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const MAP: PlaceId[] = ['wreck', 'jungle', 'cave', 'lab', 'nest', 'beach', 'river', 'swamp', 'meadow', 'shop'];

/** The first player is the creature. Everybody knows the needed places and the last one, on the same map every time. */
function begin(count: number, map = MAP, known: PlaceId = 'beach') {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = smell.create(ctx, undefined);
  const inside = game as any;
  inside.map.splice(0, 10, ...map);
  game.start();
  game.dev('creature', players[0]);
  inside.seats.forEach((s: any) => (s.known = [...START, known]));
  const [creature, ...others] = players;
  const data = () => game.tvView().data as any;
  const phone = (p: any) => game.playerView(p).data as any;
  const until = (phase: string, day = data().day) => {
    for (let i = 0; i < 600 && !(data().phase === phase && data().day >= day); i++) mock.timers.tick(200);
    assert.equal(data().phase, phase);
  };
  until('choose');
  const deal = (tricks: TrickId[][], hunts: HuntId[] = ['burp', 'cable', 'howl']) => {
    inside.seats.forEach((s: any, i: number) => (s.tricks = tricks[i] ?? []));
    inside.hunts = hunts;
  };
  deal([]);
  const seat = (i: number) => data().seats[i];
  const go = (...places: PlaceId[]) => places.forEach((place, i) => game.action(others[i], 'go', place));
  const hunt = (place: PlaceId) => {
    until('trail');
    game.action(creature, 'hunt', place);
    game.action(creature, 'ready', undefined);
  };
  /** The next day, after everything that happened in this one. */
  const sleep = () => until('choose', data().day + 1);
  return { players, creature, others, game, inside, data, phone, until, deal, seat, go, hunt, sleep };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(smell));

test('a catch costs a heart and the help of the place, and moves the dinner', () => {
  const { data, seat, go, hunt, sleep } = begin(3);
  go('wreck', 'jungle');
  hunt('wreck');
  sleep();
  assert.deepEqual([data().dinner, data().rescue], [1, 1], 'nobody repaired the wreck');
  assert.deepEqual([seat(0).hearts, seat(1).hearts], [2, 3]);
  assert.equal(seat(1).hand.length, 5, 'one place used, and one discovered');
  assert.deepEqual(seat(0).used, ['wreck']);
});

test('used places cannot be chosen until the cards come back, and the river always does', () => {
  const { game, data, seat, go, hunt, others, sleep } = begin(3);
  go('beach', 'river');
  hunt('swamp');
  sleep();
  assert.deepEqual([seat(0).used, seat(1).used, seat(1).smell], [['beach'], [], 0]);
  go('beach');
  assert.equal(seat(0).ready, false);
  game.action(others[0], 'rest', undefined);
  assert.deepEqual([seat(0).hearts, seat(0).used], [2, []]);
  go('beach');
  assert.equal(seat(0).ready, true);
  assert.equal(data().phase, 'choose');
});

test('without hearts, a passenger gives the creature a step and starts again', () => {
  const { data, inside, seat, go, hunt, sleep } = begin(3);
  inside.seats[0].hearts = 1;
  inside.seats[0].used = ['beach', 'swamp'];
  go('wreck', 'river');
  hunt('wreck');
  sleep();
  assert.deepEqual([data().dinner, seat(0).hearts, seat(0).used], [2, 3, []]);
});

test('choices stay secret until the reveal', () => {
  const { game, data, phone, creature, others, deal, until } = begin(4);
  deal([['sandwich', 'thoughts']]);
  game.action(others[0], 'go', 'swamp');
  game.action(others[0], 'trick', 'sandwich');
  game.action(creature, 'hunt', 'beach');
  game.action(creature, 'card', 'burp');
  const safe = () => {
    for (const view of [data(), ...others.slice(1).map(phone)]) {
      assert.ok(!('target' in view && view.target) && view.hunt === undefined && !view.hunts?.length);
      assert.ok(view.seats.every((s: any) => s.at === undefined && s.pick === undefined));
      assert.ok(!JSON.stringify(view).match(/sandwich|burp/));
    }
    assert.ok(!JSON.stringify(phone(creature)).includes('sandwich'));
    assert.notEqual(phone(others[1]).pick, 'swamp');
    assert.equal(phone(others[0]).hunt, undefined);
  };
  safe();
  others.slice(1).forEach((p) => game.action(p, 'go', 'jungle'));
  until('trail');
  safe();
  game.action(creature, 'ready', undefined);
  until('show');
  assert.equal(data().target, undefined, 'the creature is still on its way');
});

test('the trail is honest, and it follows the smelliest passenger', () => {
  const { game, inside, data, go, until, deal, creature, others } = begin(4);
  inside.seats[1].smell = 4;
  inside.seats[2].smell = 3;
  deal([], ['nose', 'burp', 'howl']);
  go('wreck', 'swamp', 'jungle');
  until('trail');
  assert.deepEqual(data().trails.map((t: any) => [t.who, t.half]), [[others[1].id, 'south']]);
  game.action(creature, 'card', 'nose');
  game.action(creature, 'card', null);
  assert.deepEqual(data().trails.map((t: any) => t.half), ['south', 'north']);
});

test('trick cards save people, unless the creature chews too loudly', () => {
  for (const [hunt, dinner] of [['howl', 0], ['chewing', 1]] as const) {
    const t = begin(3);
    t.deal([['sandwich'], ['thoughts']], [hunt, 'burp', 'cable']);
    t.go('wreck', 'wreck');
    t.until('trail');
    t.game.action(t.others[0], 'trick', 'sandwich');
    t.game.action(t.others[1], 'trick', 'thoughts');
    t.game.action(t.others[1], 'detour', 'river');
    t.game.action(t.creature, 'card', hunt);
    t.hunt('wreck');
    t.sleep();
    assert.equal(t.data().dinner, dinner);
    assert.deepEqual([t.seat(0).tricks, t.seat(1).tricks], [0, 0]);
    t.game.dispose();
  }
});

test('the drool comes later, and takes the help away without a catch', () => {
  const { game, inside, creature, data, seat, go, hunt, sleep, until } = begin(3);
  game.action(creature, 'drool', 'wreck');
  assert.equal(inside.spill, undefined);
  inside.day = DROOL_DAY;
  go('wreck', 'river');
  until('trail');
  game.action(creature, 'drool', 'wreck');
  hunt('swamp');
  sleep();
  assert.deepEqual([data().rescue, data().dinner, seat(0).hearts, seat(0).smell], [1, 0, 3, 2]);
});

test('every map has the needed places, two in each half, and some trick cards', () => {
  const seen = new Set<PlaceId>();
  for (let i = 0; i < 300; i++) {
    const map = drawMap();
    map.forEach((id) => seen.add(id));
    assert.equal(new Set(map).size, 10);
    assert.equal(START.filter((id) => halfOf(map, id) === 'north').length, 2);
    assert.equal(START.filter((id) => halfOf(map, id) === 'south').length, 2);
    assert.ok(LUGGAGE.some((id) => map.includes(id)));
  }
  assert.equal(seen.size, PLACES.length);
});

test('each place from the pool helps in its own way', () => {
  const visit = (id: PlaceId, together = false) => {
    const t = begin(3, [...START, id, 'cave', 'lab', 'nest', 'meadow', 'shop'], id);
    for (const s of t.inside.seats) Object.assign(s, { hearts: 1, smell: 3, used: ['jungle', 'swamp', 'wreck'] });
    t.go(id, together ? id : 'river');
    t.hunt('shop');
    t.sleep();
    return t;
  };
  assert.equal(visit('geyser').seat(0).smell, 2);
  assert.deepEqual([0, 1].map((i) => visit('canteen').seat(i).hearts), [2, 2]);
  assert.deepEqual([0, 1].map((i) => visit('post').seat(i).tricks), [0, 1]);
  assert.deepEqual(visit('lost').seat(0).used, ['wreck', 'lost']);
  assert.deepEqual([visit('cliff').data().rescue, visit('cliff', true).data().rescue], [1, 2]);

  const sore = visit('dentist');
  sore.game.action(sore.creature, 'card', 'burp');
  assert.deepEqual([sore.data().toothache, sore.phone(sore.creature).hunt], [true, undefined]);
  sore.go('river', 'river');
  sore.sleep();
  assert.equal(sore.data().toothache, false);

  const fit = visit('gym');
  fit.go('river', 'river');
  fit.hunt('river');
  fit.sleep();
  assert.deepEqual([fit.seat(0).hearts, fit.data().dinner, fit.seat(0).strong], [1, 2, false]);
});

test('whoever reaches the end of a track first wins', () => {
  for (const side of ['creature', 'passengers']) {
    const { game, inside, go, hunt } = begin(3);
    inside.dinner = GOALS[3].dinner - 1;
    inside.rescue = GOALS[3].rescue - 1;
    go('wreck', 'river');
    hunt(side === 'creature' ? 'river' : 'swamp');
    for (let i = 0; i < 100 && game.tvView().scene !== 'final'; i++) mock.timers.tick(500);
    assert.equal((game.tvView().data as any).side, side);
    game.dispose();
  }
});
