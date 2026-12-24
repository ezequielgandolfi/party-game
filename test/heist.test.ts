import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { heist } from '../src/games/heist/server.ts';
import type { AuditTv, HeistPhone, HeistTv } from '../src/games/heist/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** Everybody sits in the order of their ids, and p0 is the boss. */
function begin(count = 4) {
  const players = crew(count);
  const game = heist.create(fakeContext(players).ctx, undefined);
  const inner = game as any;
  inner.crooks.sort((a: any, b: any) => (a.player.id < b.player.id ? -1 : 1));
  inner.boss = inner.crooks[0];
  const tv = () => game.tvView().data as HeistTv;
  const phone = (i: number) => game.playerView(players[i]).data as HeistPhone;
  const until = (done: () => boolean) => {
    for (let i = 0; i < 2000 && !done(); i++) mock.timers.tick(100);
    assert.ok(done());
  };
  const act = (i: number, action: string, value?: unknown) => game.action(players[i], action, value);
  /** Plans such as 'r1' (a real shot at p1) or 'e0' (an empty one at p0). */
  const plan = (...plans: string[]) => plans.forEach((p, i) => {
    act(i, 'load', p[0] === 'r' ? 'real' : 'empty');
    act(i, 'aim', `p${p.slice(1)}`);
  });
  game.start();
  game.skip();
  return { game, inner, tv, phone, until, act, plan };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(heist));

test('a hit costs the loot of the round and cash, and ducking saves both', () => {
  const { inner, tv, phone, until, act, plan } = begin();
  inner.crooks[1].pile.cash = 15;
  // p0 hits p1, p1 threatens p2 who ducks, p2 aims at p3, and p3 bluffs at p2.
  plan('r1', 'r2', 'r3', 'e2');
  until(() => tv().phase === 'nerve');
  assert.equal(tv().gang[0].nerve, 'stay', 'nobody aims at p0');
  act(1, 'stay');
  act(2, 'duck');
  act(3, 'duck');
  assert.equal(tv().gang[3].nerve, 'duck');
  until(() => tv().phase === 'loot');
  const [first, victim, ducker] = tv().gang;
  assert.deepEqual([victim.wounds, victim.pile.cash, first.pile.cash >= 15], [1, 0, true]);
  assert.deepEqual([ducker.wounds, ducker.ducks], [0, 1]);
  assert.deepEqual(phone(2).shots, { real: 3, empty: 5 }, 'the shot of a ducker goes back');
  assert.deepEqual(phone(1).shots, { real: 2, empty: 5 });
  assert.deepEqual([tv().step.kind, tv().step.id, tv().loot.length], ['all', 'p0', 0]);
});

test('no screen of somebody else shows a target before the count, or a shot before it is fired', () => {
  const { game, inner, phone, until, act, plan } = begin();
  /** Everything that others can see, for two games that only differ in the secrets of p0. */
  const seen = () => JSON.stringify([game.tvView(), phone(1), phone(2), phone(3)]);
  plan('r1', 'e2', 'e3');
  const real = seen();
  Object.assign(inner.crooks[0], { loaded: 'empty', target: inner.crooks[2], shots: { real: 1, empty: 2 } });
  assert.equal(seen(), real);
  act(3, 'load', 'empty');
  act(3, 'aim', 'p1');
  until(() => (game.tvView().data as HeistTv).phase === 'nerve');
  const before = seen();
  Object.assign(inner.crooks[0], { loaded: 'real', shots: { real: 3, empty: 0 } });
  assert.equal(seen(), before);
});

test('the boss sends one of those who aim at the hat to somebody else', () => {
  const { tv, phone, until, act, plan } = begin();
  plan('e1', 'e0', 'e0', 'e1');
  until(() => tv().step.kind === 'ask');
  assert.deepEqual(phone(0).order!.map((o) => o.who), ['p1', 'p2']);
  act(1, 'order', { who: 'p1', to: 'p2' });
  act(0, 'order', { who: 'p3', to: 'p2' });
  act(0, 'order', { who: 'p1', to: 'p0' });
  assert.equal(tv().step.kind, 'ask');
  act(0, 'order', { who: 'p1', to: 'p3' });
  assert.deepEqual(tv().gang.map((g) => g.target), ['p1', 'p3', 'p0', 'p1']);
});

test('those who stand take turns, the boss first, and the hat decides the next boss', () => {
  const { inner, tv, until, act, plan } = begin();
  inner.loot = ['hat', 'diamond', 'diamond', 'note5'].map((kind, id) => ({ id: 900 + id, kind }));
  plan('e1', 'e2', 'e3', 'e0');
  until(() => tv().step.kind === 'ask');
  act(0, 'pass');
  for (const i of [0, 1, 2, 3]) act(i, 'stay');
  until(() => tv().step.kind === 'turn');
  act(1, 'take', 'diamond');
  assert.equal(tv().step.id, 'p0');
  act(0, 'take', 'diamond');
  until(() => tv().step.kind === 'turn');
  act(1, 'take', 'note5');
  until(() => tv().step.kind === 'turn');
  act(2, 'take', 'hat');
  // Nobody has to choose the last piece.
  until(() => tv().step.kind === 'take' && tv().step.id === 'p3');
  assert.deepEqual(tv().gang.map((g) => [g.pile.cash, g.pile.diamonds]), [[0, 1], [5, 0], [0, 0], [0, 1]]);
  until(() => tv().round === 2);
  assert.equal(tv().boss, 'p2');
});

test('a third wound makes a ghost, who can stop a real shot for money but never beats a survivor', () => {
  const { game, inner, tv, until, act, plan } = begin();
  inner.crooks[3].wounds = 2;
  inner.crooks[3].pile.cash = 500;
  plan('r3', 'e2', 'e1', 'e1');
  until(() => tv().phase === 'nerve');
  for (const i of [0, 1, 2, 3]) act(i, 'stay');
  until(() => tv().gang[3].out);
  assert.equal(tv().step.kind, 'bang');
  until(() => tv().round === 2 && tv().phase === 'plan');
  plan('r1', 'e0', 'e0');
  act(3, 'aim', 'p0');
  act(3, 'bet', 'p2');
  until(() => tv().phase === 'nerve' || tv().step.kind === 'ask');
  if (tv().step.kind === 'ask') inner.startNerve();
  const cash = tv().gang[3].pile.cash;
  act(3, 'haunt', 'p0');
  for (const i of [0, 1, 2]) act(i, 'stay');
  until(() => tv().step.kind === 'jam');
  assert.deepEqual([tv().gang[1].wounds, tv().gang[3].pile.cash - cash], [0, 10]);
  inner.startAudit();
  until(() => game.tvView().scene === 'final');
  assert.equal(game.tvView().data.places[3].id, 'p3');
});

test('the accounts add up to the final result', () => {
  const { game, inner, until } = begin();
  Object.assign(inner.crooks[0], { pile: { cash: 20, diamonds: 2, paintings: 3 }, ducks: 2 });
  inner.crooks[1].pile.cash = 30;
  inner.startAudit();
  until(() => (game.tvView().data as AuditTv).part === 'pride');
  assert.equal((game.tvView().data as AuditTv).people[0].total, 20 + 14 + 36 - 10);
  until(() => game.tvView().scene === 'final');
  assert.deepEqual(game.tvView().data.places.map((p: any) => p.place), [1, 2, 3, 3]);
});
