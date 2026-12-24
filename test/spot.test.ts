import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { spot } = await import('../src/games/spot/server.ts');
const { apply, describe, furnish, makeTrouble, overlap } = await import('../src/games/spot/changes.ts');
const { CHANGE_KINDS, KINDS, ROOMS } = await import('../src/games/spot/rooms.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(spot));

test('nothing in a room hides something else', () => {
  for (const room of ROOMS) {
    const things = furnish(room).filter((t) => (KINDS as any)[t.kind].layer !== 'rug');
    for (const a of things) for (const b of things) if (a.id < b.id) assert.ok(overlap(a, b) < 0.25, `${room.id}: ${a.kind} and ${b.kind} ${overlap(a, b)}`);
  }
});

test('every kind of change can happen in every room, and it can be seen', () => {
  for (const room of ROOMS) {
    const seen = new Set<string>();
    for (let i = 0; i < 150; i++) {
      const things = furnish(room);
      const first = makeTrouble(things, [])!;
      const second = makeTrouble(things, [first])!;
      assert.notEqual(first.kind, second.kind);
      for (const trouble of [first, second]) {
        seen.add(trouble.kind);
        assert.notDeepEqual(apply(things, [trouble]), things);
        assert.match(describe(trouble, things), /^(The|An?) \w/);
      }
      assert.deepEqual(apply(things, []), things);
    }
    assert.equal(seen.size, CHANGE_KINDS.length, `${room.id}: ${[...seen]}`);
  }
});

test('a right report fixes it, a wrong one blocks the player for a while, and a late one is forgiven', () => {
  const players = crew(2);
  const game = spot.create(fakeContext(players).ctx, spot.prepare!().content) as any;
  game.start();
  game.skip();
  for (let i = 0; i < 5; i++) game.skip();
  game.dev('change');
  const index = game.cameras.findIndex((c: any) => c.troubles.length);
  const { kind } = game.cameras[index].troubles[0];
  const wrong = CHANGE_KINDS.find((k) => k !== kind);
  const score = (i: number) => game.tvView().data.seats[i].score;
  game.action(players[1], 'report', [index, wrong]);
  game.action(players[1], 'report', [index, kind]);
  assert.deepEqual([score(1), game.tvView().data.troubles], [0, 1]);
  game.action(players[0], 'report', [index, kind]);
  assert.deepEqual([score(0), game.tvView().data.troubles], [100, 0]);
  game.action(players[0], 'report', [index, kind]);
  assert.deepEqual([score(0), game.playerView(players[0]).data.locked], [100, 0]);
  game.dispose();
});

test('four open changes end the night, and nothing changes on the screen', () => {
  const game = spot.create(fakeContext(crew(1)).ctx, spot.prepare!().content) as any;
  game.start();
  for (let i = 0; i < 6; i++) game.skip();
  for (let i = 0; i < 4; i++) {
    assert.equal(game.tvView().scene, 'watch');
    const before = game.tvView().data.things;
    game.dev('change');
    if (i < 3) assert.deepEqual(game.tvView().data.things, before);
  }
  const { survived, missed } = game.tvView().data;
  assert.deepEqual([survived, missed.length], [false, 4]);
  game.dispose();
});
