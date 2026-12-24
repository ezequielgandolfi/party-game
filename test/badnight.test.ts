import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { judge, MIDDLE, playNight } from '../src/games/badnight/night.ts';
import { setsFor, type Role } from '../src/games/badnight/roles.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { badnight } = await import('../src/games/badnight/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});
afterEach(() => mock.restoreAll());

/** The first cards are for the players, and the last three for the middle. */
function begin(...cards: Role[]) {
  const players = crew(cards.length - MIDDLE);
  const { ctx } = fakeContext(players);
  const said: string[] = [];
  const say = ctx.say;
  ctx.say = (kind, ...values) => {
    said.push(String(kind));
    return say(kind, ...values);
  };
  const game = badnight.create(ctx, badnight.prepare!().content);
  const inside = game as any;
  inside.sets[0] = { id: 'test', roles: cards, hard: 0 };
  mock.method(Math, 'random', () => 0.999999);
  game.start();
  game.skip();
  assert.deepEqual(inside.dealt, cards);
  const tv = () => game.tvView().data as any;
  const phone = (i: number) => game.playerView(players[i]).data as any;
  const scene = () => game.tvView().scene.split('-')[0];
  const until = (what: string, done: () => boolean) => {
    for (let i = 0; i < 3000 && !done(); i++) mock.timers.tick(100);
    assert.ok(done(), what);
  };
  const act = (i: number, action: string, value?: unknown) => game.action(players[i], action, value);
  const all = (action: string, value?: unknown) => players.forEach((_, i) => act(i, action, value));
  /** Plays the night with these taps, until the argument. */
  const sleep = (...picks: number[][]) => {
    all('ready');
    until('night', () => scene() === 'night');
    picks.forEach((p, i) => act(i, 'pick', p));
    all('gossip', 'p0');
    until('talk', () => scene() === 'talk');
  };
  /** Votes for these seats, or for nobody, and waits for the result. */
  const vote = (...votes: (number | undefined)[]) => {
    all('ready');
    until('vote', () => scene() === 'vote');
    votes.forEach((v, i) => act(i, 'accuse', v === undefined ? 'nobody' : `p${v}`));
    until('verdict', () => tv().verdict);
    return tv().verdict;
  };
  const points = () => players.map((_, i) => inside.scores.phone(players[i]).score);
  return { game, inside, players, said, tv, phone, scene, until, act, all, sleep, vote, points };
}

test('ends at every size', () => endsAtEverySize(badnight));

test('every set has three cards more than players, and somebody to hunt', () => {
  for (let players = badnight.min; players <= badnight.max; players++) {
    const sets = setsFor(players);
    assert.ok(sets.length >= 5);
    for (const { roles } of sets) {
      assert.equal(roles.length, players + MIDDLE);
      assert.ok(roles.includes('wolf'));
      assert.ok([0, 2].includes(roles.filter((r) => r === 'twin').length));
    }
  }
});

test('the night happens in its order, whoever tapped first', () => {
  const dealt: Role[] = ['constable', 'baker', 'sleepwalker', 'postman', 'pickpocket', 'wolf', 'farmer', 'twin', 'neighbour'];
  // The pickpocket robs the werewolf, the postman mixes the baker and the pickpocket, and the sleepwalker takes the farmer.
  const { events, final } = playNight(dealt, [[1], [0], [6], [1, 4], [5], [7]], 6);
  assert.deepEqual(events.map((e) => e.kind), ['lone', 'rob', 'mix', 'sleepwalk', 'bake', 'check']);
  assert.deepEqual(events.map((e) => e.cards), [['twin'], ['wolf'], [], [], ['wolf'], []]);
  assert.equal(events[5].moved, true);
  assert.deepEqual(final, ['constable', 'wolf', 'farmer', 'postman', 'baker', 'pickpocket', 'sleepwalker', 'twin', 'neighbour']);
});

test('who wins', () => {
  const result = (cards: Role[], out: number[], votes: number[] = []) => {
    const { outcome, winners } = judge(cards, out, (s) => votes[s]);
    return [outcome, ...winners];
  };
  assert.deepEqual(result(['wolf', 'baker', 'fan'], [0]), ['village', 1]);
  assert.deepEqual(result(['wolf', 'baker', 'fan'], [1]), ['wolves', 0, 2]);
  assert.deepEqual(result(['wolf', 'baker', 'fan'], [2]), ['wolves', 0, 2]);
  assert.deepEqual(result(['fan', 'baker', 'farmer'], [0]), ['village', 1, 2]);
  assert.deepEqual(result(['fan', 'baker', 'farmer'], []), ['wolves', 0]);
  assert.deepEqual(result(['postman', 'baker', 'farmer'], []), ['calm', 0, 1, 2]);
  assert.deepEqual(result(['postman', 'baker', 'farmer'], [1]), ['nobody']);
  assert.deepEqual(result(['tourist', 'wolf', 'farmer'], [0]), ['tourist', 0]);
  assert.deepEqual(result(['tourist', 'wolf', 'farmer'], [0, 1]), ['both', 0, 2]);
  assert.deepEqual(result(['shepherd', 'wolf', 'farmer'], [0], [1]), ['village', 0, 2]);
});

test('the card of the morning decides who wins, and points go to the new sides', () => {
  const g = begin('pickpocket', 'wolf', 'farmer', 'baker', 'postman', 'wolf');
  g.sleep([1], [3], [0]);
  assert.match(g.phone(0).card.text, /Werewolf/);
  assert.equal(g.phone(1).card.role, 'wolf');
  assert.deepEqual(g.vote(1, 0, 0).winners, ['p1', 'p2']);
  assert.deepEqual(g.points(), [0, 600, 600]);
});

test('one vote each throws nobody out', () => {
  const g = begin('wolf', 'farmer', 'baker', 'wolf', 'postman', 'neighbour');
  g.sleep([3], [0], [0]);
  assert.equal(g.vote(1, 2, 0).outcome, 'wolves');
  assert.deepEqual(g.points(), [700, 0, 100]);
});

test('taps have to follow the card', () => {
  const g = begin('postman', 'wolf', 'sleepwalker', 'wolf', 'baker', 'farmer');
  g.all('ready');
  g.until('night', () => g.scene() === 'night');
  for (const wrong of [[1], [0, 1], [1, 1], [1, 3], [1, 9], 'x', undefined]) g.act(0, 'pick', wrong);
  g.act(1, 'pick', [0]);
  g.act(2, 'pick', [3, 4]);
  assert.equal(g.inside.picks.size, 0);
  g.act(0, 'pick', [1, 2]);
  g.act(0, 'pick', [2, 1]);
  assert.deepEqual([...g.inside.picks.values()], [[1, 2]]);
});

test('the TV and the other phones do not tell who is who', () => {
  const secrets = (cards: Role[], picks: number[][]) => {
    const g = begin(...cards);
    const seen: string[] = [];
    // Everything that is public, and the shape of what is not.
    const look = () => {
      const phones = g.players.map((_, i) => {
        const { card, rule, ...rest } = g.phone(i);
        return [rest, Object.keys({ card, rule }), typeof card?.text];
      });
      seen.push(JSON.stringify([g.game.tvView().scene, { ...g.tv(), sheep: 0, gossip: 0 }, phones.map(([rest, ...shape]) => [{ ...rest, question: 0 }, shape])]));
    };
    look();
    g.all('ready');
    g.until('night', () => g.scene() === 'night');
    look();
    picks.forEach((p, i) => g.act(i, 'pick', p));
    g.all('gossip', 'p0');
    g.until('dawn', () => g.scene() === 'dawn');
    const calls = g.said.filter((kind) => kind.startsWith('badnightCall'));
    g.until('talk', () => g.scene() === 'talk');
    look();
    return { seen, calls };
  };
  const deck: Role[] = ['wolf', 'neighbour', 'pickpocket', 'wolf', 'farmer', 'baker'];
  const turned: Role[] = ['farmer', 'wolf', 'baker', 'pickpocket', 'neighbour', 'wolf'];
  const one = secrets(deck, [[3], [0], [1]]);
  mock.restoreAll();
  const other = secrets(turned, [[1, 2], [3], [0, 1]]);
  const cards = (s: string) => s.replace(/"cards":\[[^\]]*\]/g, '');
  assert.deepEqual(one.seen.map(cards), other.seen.map(cards));
  assert.equal(one.calls.length, 4);
  assert.deepEqual([...one.calls].sort(), [...other.calls].sort());
});

test('claims are public, may be lies, and only for cards in play', () => {
  const g = begin('wolf', 'farmer', 'baker', 'wolf', 'postman', 'neighbour');
  g.sleep([3], [0], [0]);
  g.act(0, 'claim', 'baker');
  g.act(1, 'claim', 'tourist');
  g.act(2, 'claim', 'baker');
  assert.deepEqual(g.tv().claims, { p0: 'baker', p2: 'baker' });
  assert.ok(g.said.includes('badnightDouble'));
  g.act(0, 'claim', null);
  assert.deepEqual(g.phone(1).claims, { p2: 'baker' });
});
