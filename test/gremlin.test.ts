import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { GUESTS } from '../src/games/gremlin/guests.ts';
import { hearGuests } from '../src/games/gremlin/reports.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { gremlin } = await import('../src/games/gremlin/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  mock.restoreAll();
});

const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

/** A game in which the first gremlin is known, or in which there is none. */
function night(count: number, evil = 1) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = gremlin.create(ctx, gremlin.prepare!().content) as any;
  game.gremlins = players.slice(0, evil);
  const tv = () => game.tvView().data;
  const phone = (i: number) => game.playerView(players[i]).data;
  const until = (stage: string) => { for (let i = 0; i < 200 && (tv().stage !== stage || (stage === 'choose' && !game.timer())); i++) wait(1); };
  const all = (action: string, value?: (i: number) => unknown) => players.forEach((p, i) => game.action(p, action, value?.(i)));
  game.start();
  game.skip();
  all('ready');
  until('choose');
  return { players, game, tv, phone, until, all };
}

/** Everybody goes to the first broken room, and only the gremlin ruins the repair. */
function shift({ game, tv, phone, all, until }: ReturnType<typeof night>, sabotage: boolean) {
  const room = tv().rooms.find((r: any) => r.cracks).id;
  all('go', () => room);
  all('task', () => true);
  all('sign', (i) => (sabotage ? phone(i).special : phone(i).pens.find((p: string) => p !== phone(i).special)));
  until('talk');
  return tv().rooms.find((r: any) => r.id === room);
}

test('ends at every size, whether people play or not', () => endsAtEverySize(gremlin));

test('the same pen ruins only the repair of the gremlin, and the TV says how many failed but not who', () => {
  mock.method(Math, 'random', () => 0.5);
  const n = night(3);
  const views = () => JSON.stringify([n.game.tvView(), n.game.playerView(n.players[1])]);
  assert.equal(n.phone(0).role.gremlin, true);
  assert.equal(n.phone(1).role.gremlin, false);
  assert.ok(!views().includes('"gremlin":true') && !views().includes('sabotage'));
  const { people, failed } = shift(n, true);
  assert.deepEqual([people, failed], [3, 1]);
  assert.ok(!views().includes('"gremlin":true') && !views().includes('truth'));
  n.game.dispose();
});

test('while people work, the TV does not know where they went', () => {
  const n = night(4);
  const room = n.tv().rooms.find((r: any) => r.cracks).id;
  n.game.action(n.players[0], 'go', 'nowhere');
  assert.deepEqual(n.tv().ready, []);
  const fixed = n.tv().rooms.find((r: any) => !r.cracks)?.id;
  if (fixed) n.game.action(n.players[0], 'go', fixed);
  assert.deepEqual(n.tv().ready, []);
  n.all('go', () => room);
  assert.equal(n.tv().stage, 'work');
  assert.ok(n.tv().rooms.every((r: any) => r.people === undefined));
  assert.equal(n.game.playerView(n.players[1]).data.rooms.some((r: any) => r.people), false);
  n.game.dispose();
});

test('whoever is locked up repairs nothing, and cannot be locked up again right away', () => {
  const { random } = Math;
  mock.method(Math, 'random', () => 0.2 + random() * 0.8); // Good repairs do not fail by bad luck.
  const n = night(3);
  shift(n, false);
  n.all('ready');
  n.all('accuse', (i) => (i ? 'p0' : 'p1'));
  wait(6);
  n.until('choose');
  assert.equal(n.tv().locked, 'p0');
  n.game.action(n.players[0], 'go', n.tv().rooms.find((r: any) => r.cracks).id);
  assert.deepEqual(n.tv().ready, []);
  const health = n.tv().health;
  n.game.action(n.players[0], 'go', 'listen');
  shift(n, true);
  assert.equal(n.tv().log[1].failed, 0, 'a gremlin in the pantry ruins nothing');
  assert.equal(n.tv().log[1].worked, 2);
  assert.ok(n.tv().health <= health);
  assert.match(n.phone(0).notes[1].text, /^P[12] is .+ You are sure\.$/);
  n.all('ready');
  assert.deepEqual(n.phone(1).board.suspects, ['p2']);
  n.game.dispose();
});

test('the hotel decides who wins, and the last accusation turns a collapse into a draw', () => {
  const ending = (evil: number, stands: boolean, accused: string) => {
    const n = night(3, evil);
    n.game.health = stands ? 5 : 0;
    n.game.dev(stands ? 'morning' : 'collapse');
    n.until('vote');
    n.all('accuse', (i) => (accused === `p${i}` ? 'nobody' : accused));
    for (let i = 0; i < 90 && n.game.tvView().scene !== 'final'; i++) wait(1);
    const { outcome } = n.tv();
    n.game.dispose();
    return outcome;
  };
  assert.equal(ending(1, true, 'p0'), 'triumph');
  assert.equal(ending(1, true, 'p1'), 'stands');
  assert.equal(ending(1, false, 'p0'), 'draw');
  assert.equal(ending(1, false, 'nobody'), 'gremlin');
  assert.equal(ending(0, true, 'nobody'), 'triumph');
  assert.equal(ending(0, false, 'nobody'), 'ruin');
});

test('guests are wrong as often as they admit, and do not talk more about the gremlin', () => {
  const [a, b, c, d] = crew(4);
  const places = [{ player: a, room: 'pool', failed: true }, { player: b, room: 'pool', failed: false }, { player: c, room: 'roof', failed: false }, { player: d, room: 'lift', failed: false }] as const;
  const reports = Array.from({ length: 4000 }, () => hearGuests([...places], [], 1)[0]);
  const wrong = reports.filter((r) => !r.truth).length;
  const admitted = reports.reduce((sum, r) => sum + 1 / GUESTS[r.guest].wrongIn, 0);
  assert.ok(Math.abs(wrong - admitted) < 150, `${wrong} wrong instead of ${admitted}`);
  assert.ok(reports.every((r) => !/[{}]/.test(r.text + r.fact)));
  const where = reports.filter((r) => /^P\d was (in|on|at) the/.test(r.fact));
  const about = (name: string) => where.filter((r) => r.fact.startsWith(name)).length / where.length;
  assert.ok(Math.abs(about('P0') - 0.25) < 0.08);
});
