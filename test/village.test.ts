import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { LAWS } from '../src/games/village/laws.ts';
import { friendsFor, type Role, type Side } from '../src/games/village/view.ts';
import type { Player } from '../src/server/game.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { village } = await import('../src/games/village/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});
afterEach(() => mock.restoreAll());

function begin(count: number) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const streamed: any[] = [];
  const buzzed: Player[] = [];
  ctx.stream = (data) => void streamed.push(data);
  ctx.buzz = (p) => void buzzed.push(p);
  const game = village.create(ctx, village.prepare!().content);
  const inside = game as any;
  const tv = () => game.tvView().data as any;
  const phone = (p: Player) => game.playerView(p).data as any;
  const until = (what: string, done: () => boolean) => {
    for (let i = 0; i < 3000 && !done(); i++) mock.timers.tick(100);
    assert.ok(done(), what);
  };
  const phase = (name: string, stage?: string) => until(`${name} ${stage ?? ''}`, () => tv().phase === name && (!stage || tv().stage === stage));
  const role = (r: Role) => players.filter((p) => phone(p).secret.role === r);
  const at = (id: string) => players.find((p) => p.id === id)!;
  const mayor = () => at(tv().mayor);
  const open = () => phone(mayor()).choices.filter((c: any) => !c.why).map((c: any) => at(c.id)) as Player[];
  const vote = (yes: boolean) => tv().order.filter((id: string) => !tv().banished.includes(id)).forEach((id: string) => game.action(at(id), 'vote', yes));
  const everybody = (action: string) => players.forEach((p) => game.action(p, action, undefined));
  /** Puts these laws on top of the pile. */
  const stack = (...sides: Side[]) => inside.pile.unshift(...sides.map((side, i) => LAWS[side][20 + i]));
  const elect = (clerk = open()[0]) => {
    game.action(mayor(), 'choose', clerk.id);
    vote(true);
    return clerk;
  };
  /** A whole round until the law is on the wall. */
  const pass = (side: Side, clerk?: Player) => {
    phase('pick');
    stack(side, side, side);
    const chosen = elect(clerk);
    phase('draw');
    game.action(mayor(), 'card', 0);
    game.action(chosen, 'card', 0);
    phase('law', 'open');
    return chosen;
  };
  game.start();
  game.skip();
  return { game, inside, players, streamed, buzzed, tv, phone, until, phase, role, mayor, open, vote, everybody, stack, elect, pass, at };
}

test('ends at every size', () => endsAtEverySize(village));

test('everybody knows exactly as much as their role allows', () => {
  for (const count of [5, 7, 10]) {
    const g = begin(count);
    const [gander] = g.role('gander');
    const friends = g.role('friend');
    assert.equal(friends.length, friendsFor(count));
    for (const p of g.role('villager')) assert.deepEqual([g.phone(p).secret.friends, g.phone(p).secret.gander], [[], undefined]);
    for (const p of friends) {
      assert.equal(g.phone(p).secret.gander, gander.id);
      assert.deepEqual(g.phone(p).secret.friends, friends.filter((f) => f !== p).map((f) => f.id));
    }
    assert.deepEqual(g.phone(gander).secret.friends, count <= 6 ? friends.map((f) => f.id) : []);
    assert.equal(g.buzzed.length, 0);
  }
});

test('cards, votes and roles stay secret', () => {
  const g = begin(7);
  const hidden = () => {
    const shown = JSON.stringify(g.tv());
    assert.ok(!/villager|gander|friend/.test(shown));
    for (const law of g.inside.hand) assert.ok(!shown.includes(law.text));
    // Whatever the role, the phones of people who only wait get the same kind of data.
    const idle = g.players.filter((p) => g.phone(p).others.length && !g.phone(p).cards && !g.phone(p).choices);
    const shape = (p: Player) => Object.entries(g.phone(p)).filter(([key, v]) => v !== undefined && key !== 'secret').map(([key]) => key).join();
    assert.equal(new Set(idle.map(shape)).size, 1);
  };
  g.everybody('ready');
  hidden();
  const clerk = g.open()[0];
  g.game.action(g.mayor(), 'choose', clerk.id);
  g.game.action(g.players[0], 'vote', false);
  assert.deepEqual([g.tv().done, g.tv().votes], [[g.players[0].id], undefined]);
  assert.ok(!JSON.stringify(g.phone(g.players[1])).includes('votes'));
  g.vote(true);
  g.phase('draw');
  hidden();
  assert.deepEqual(g.players.filter((p) => g.phone(p).cards), [g.mayor()]);
  g.game.action(clerk, 'card', 0);
  g.game.action(g.mayor(), 'card', 1);
  hidden();
  assert.deepEqual(g.players.filter((p) => g.phone(p).cards), [clerk]);
  assert.equal(g.phone(clerk).cards.length, 2);
});

test('the last mayor and clerk rest, and a tie is a no', () => {
  const g = begin(6);
  g.everybody('ready');
  const first = g.mayor();
  const clerk = g.pass('village');
  g.phase('talk');
  g.everybody('ready');
  g.phase('pick');
  assert.notEqual(g.mayor(), first);
  const blocked = [first, clerk].filter((p) => p !== g.mayor());
  const chosen = g.open()[0];
  for (const p of blocked) {
    assert.ok(!g.open().includes(p));
    g.game.action(g.mayor(), 'choose', p.id);
    assert.equal(g.tv().phase, 'pick');
  }
  g.game.action(g.mayor(), 'choose', chosen.id);
  g.players.forEach((p, i) => g.game.action(p, 'vote', i < 3));
  assert.equal(g.tv().votes.passed, false);
});

test('three failed votes pass the top law, without a power', () => {
  const g = begin(9);
  g.everybody('ready');
  g.stack('goose');
  for (let i = 0; i < 3; i++) {
    g.phase('pick');
    g.game.action(g.mayor(), 'choose', g.open()[0].id);
    g.vote(false);
  }
  g.phase('talk');
  assert.equal(g.tv().laws.goose.length, 1);
  assert.deepEqual([g.tv().coming, g.tv().fails], [undefined, 0]);
  assert.ok(g.players.every((p) => !g.phone(p).claim));
});

test('claims can be lies, but not impossible ones', () => {
  const g = begin(5);
  g.everybody('ready');
  const clerk = g.pass('goose');
  g.phase('talk');
  g.game.action(g.mayor(), 'claim', 0);
  assert.equal(g.tv().rounds[0].mayorClaim, undefined);
  g.game.action(g.mayor(), 'claim', 2);
  g.game.action(clerk, 'claim', 2);
  g.game.action(clerk, 'claim', 1);
  assert.deepEqual([g.tv().rounds[0].mayorClaim, g.tv().rounds[0].clerkClaim], [{ goose: 2, changed: false }, { goose: 1, changed: true }]);
});

test('only the mayor learns the side of whoever is checked', () => {
  const g = begin(9);
  g.everybody('ready');
  g.pass('goose');
  g.phase('power', 'choosing');
  const [friend] = g.role('friend').filter((p) => p !== g.mayor());
  g.game.action(g.mayor(), 'choose', friend.id);
  assert.equal(g.phone(g.mayor()).saw, 'goose');
  assert.ok(g.players.every((p) => p === g.mayor() || g.phone(p).saw === undefined));
  assert.equal(g.tv().said, undefined);
  g.game.action(g.mayor(), 'tell', 'village');
  assert.equal(g.tv().said, 'village');
});

test('the Grand Gander wins as the clerk, but only after three goose laws', () => {
  const g = begin(5);
  g.everybody('ready');
  const [gander] = g.role('gander');
  while (g.mayor() === gander) {
    g.elect();
    g.phase('draw');
    g.game.dev('law-village');
    g.phase('talk');
    g.everybody('ready');
    g.phase('pick');
  }
  g.elect(gander);
  g.phase('draw');
  g.inside.passed.goose = ['a', 'b', 'c'];
  g.game.dev('law-village');
  g.phase('talk');
  g.inside.resting = {};
  g.everybody('ready');
  g.phase('pick');
  if (g.mayor() === gander) {
    g.vote(false);
    g.inside.nextMayor();
  }
  g.elect(gander);
  g.until('reveal', () => g.game.tvView().scene === 'reveal');
  assert.equal(g.tv().winner, 'goose');
  assert.ok(g.tv().people.every((p: any) => !p.role));
});

test('sending somebody away ends the game or makes a ghost', () => {
  for (const right of [true, false]) {
    const g = begin(5);
    g.everybody('ready');
    g.inside.passed.goose = ['a', 'b', 'c'];
    const victim = (right ? g.role('gander') : g.role('villager')).find((p) => p !== g.mayor()) ?? (g.inside.nextMayor(), g.role('gander')[0]);
    g.pass('goose', g.open().find((p) => p !== g.role('gander')[0]));
    g.phase('power', 'choosing');
    g.game.action(g.mayor(), 'choose', victim.id);
    if (right) {
      g.until('reveal', () => g.game.tvView().scene === 'reveal');
      assert.equal(g.tv().winner, 'village');
      continue;
    }
    g.phase('pick');
    assert.deepEqual(g.tv().banished, [victim.id]);
    assert.ok(!g.open().includes(victim));
    g.game.action(victim, 'haunt', { what: 'candle' });
    g.game.action(victim, 'haunt', { what: 'candle' });
    g.game.action(g.mayor(), 'haunt', { what: 'candle' });
    assert.equal(g.streamed.length, 1);
    g.game.action(g.mayor(), 'choose', g.open()[0].id);
    g.game.action(victim, 'vote', true);
    assert.deepEqual(g.tv().done, []);
    g.vote(false);
    assert.equal(g.tv().votes.no.length, 4);
  }
});

test('after five goose laws, both can agree to burn the laws', () => {
  const g = begin(5);
  g.everybody('ready');
  const clerk = g.open().find((p) => p !== g.role('gander')[0])!;
  g.elect(clerk);
  g.phase('draw');
  g.game.action(g.mayor(), 'card', 0);
  g.game.action(clerk, 'burn', undefined);
  assert.equal(g.tv().phase, 'pass');
  g.inside.passed.goose = ['a', 'b', 'c', 'd', 'e'];
  g.game.action(clerk, 'burn', undefined);
  g.game.action(g.mayor(), 'agree', false);
  g.phase('pass');
  g.game.action(clerk, 'burn', undefined);
  assert.equal(g.tv().phase, 'pass');
  g.game.action(clerk, 'card', 0);
  assert.equal(g.tv().phase, 'law');
});

test('there are enough laws, all different and short enough for the wall', () => {
  const texts = [...LAWS.village, ...LAWS.goose].map((l) => l.text);
  assert.ok(LAWS.village.length >= 100 && LAWS.goose.length >= 100);
  assert.equal(new Set(texts).size, texts.length);
  assert.deepEqual(texts.filter((t) => t.length > 52), []);
});
