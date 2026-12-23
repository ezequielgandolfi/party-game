import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { FLAWS, JOBS, SKILLS } from '../src/games/hire/content.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { hire } = await import('../src/games/hire/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

test('ends at every size, whether people play or not', () => endsAtEverySize(hire));

test('everybody applies equally often, and the boss and the crowd give the points', () => {
  const players = crew(7);
  const { ctx } = fakeContext(players);
  const game = hire.create(ctx, hire.prepare!().content);
  const data = () => game.tvView().data as any;
  const applied = new Map<string, number>();
  game.start();
  game.skip();
  for (let round = 0; round < players.length; round++) {
    if (game.tvView().scene === 'scores') game.skip();
    const ids: string[] = data().applicants.map((a: any) => a.id);
    for (const id of ids) applied.set(id, (applied.get(id) ?? 0) + 1);
    for (const p of players) game.action(p, 'skills', (game.playerView(p).data as any).options.slice(0, 2));
    assert.equal(data().stage, 'talk');
    const talker = players.find((p) => p.id === data().talking)!;
    game.action(talker, 'finish', undefined);
    assert.equal(data().talking, talker.id, 'nobody escapes before the problem is out');
    wait(16);
    game.action(talker, 'finish', undefined);
    assert.notEqual(data().talking, talker.id);
    wait(95);
    assert.equal(data().stage, 'decide');
    const boss = players.find((p) => p.id === data().boss)!;
    const before = data().scores.reduce((sum: number, s: any) => sum + s.score, 0);
    for (const p of players) game.action(p, 'hire', p === boss ? ids[0] : ids[1]);
    wait(3);
    assert.deepEqual(data().applicants.map((a: any) => [a.hired, a.favourite]), [[true, false], [false, true], [false, false]]);
    assert.equal(data().scores.reduce((sum: number, s: any) => sum + s.score, 0) - before, 1500);
    wait(5);
  }
  assert.deepEqual([...applied.values()], Array(7).fill(3));
  game.dispose();
});

test('has enough different content', () => {
  assert.ok(JOBS.length >= 200 && SKILLS.length + FLAWS.length >= 300);
  for (const items of [JOBS, SKILLS, FLAWS]) assert.equal(new Set(items.map((i) => i.text)).size, items.length);
});
