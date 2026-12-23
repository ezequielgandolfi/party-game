import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { FINALS } from '../src/games/quip/finals.ts';
import { PROMPTS } from '../src/games/quip/prompts.ts';
import { FINAL_LENGTH, MAX_LENGTH, type QuipPhone, type QuipTv } from '../src/games/quip/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { quip } = await import('../src/games/quip/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function begin(count: number) {
  const players = crew(count);
  const game = quip.create(fakeContext(players).ctx, quip.prepare!().content);
  const tv = () => game.tvView().data as QuipTv;
  const phone = (i: number) => game.playerView(players[i]).data as QuipPhone;
  const until = (ready: () => boolean) => {
    for (let i = 0; i < 4000 && !ready(); i++) mock.timers.tick(100);
    assert.ok(ready());
  };
  /** Everybody writes "<player> <prompt>", so each answer can be traced. */
  const writeAll = () => players.forEach((p) => {
    for (let left = 3; left && game.playerView(p).scene.startsWith('write'); left--) {
      game.action(p, 'write', `${p.id} ${left}`);
    }
  });
  const authorsOf = () => tv().answers.map((a) => players.findIndex((p) => p.id === a.text.split(' ')[0]));
  game.start();
  game.skip();
  return { players, game, tv, phone, until, writeAll, authorsOf };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(quip));

test('everybody fights equally often, never twice against the same one, and authors do not vote', () => {
  for (const [count, second] of [[5, 2], [6, 2], [8, 2], [9, 1], [10, 1]]) {
    const { players, game, tv, until, writeAll, authorsOf } = begin(count);
    const met = new Set<string>();
    for (const [act, each] of [[1, 2], [2, second]]) {
      until(() => tv().act === act && game.tvView().scene.startsWith('write'));
      const fought = Array(count).fill(0);
      writeAll();
      const battles = tv().of;
      for (let b = 1; b <= battles; b++) {
        until(() => tv().number === b && tv().stage === 'vote');
        const authors = authorsOf();
        assert.ok(authors.length === 2 || (count === 9 && authors.length === 3));
        for (const a of authors) {
          fought[a]++;
          for (const other of authors) if (a < other) {
            assert.ok(!met.has(`${a}-${other}`), `${count} players: ${a} meets ${other} again`);
            met.add(`${a}-${other}`);
          }
          game.action(players[a], 'vote', [tv().answers[0].id]);
        }
        assert.equal(tv().voters.length, count - authors.length);
        assert.deepEqual(tv().done, []);
        players.forEach((p) => game.action(p, 'vote', [tv().answers[0].id]));
        until(() => tv().stage === 'result');
      }
      assert.deepEqual(fought, Array(count).fill(each));
    }
    game.dispose();
  }
});

test('votes share the points, a slam adds some, and help costs half', () => {
  const { players, game, tv, until, writeAll } = begin(6);
  const helped = players[0];
  game.action(helped, 'suggest', undefined);
  game.action(helped, 'suggest', undefined);
  writeAll();
  const seen = new Set<string>();
  for (let b = 1; b <= 6; b++) {
    until(() => tv().number === b && tv().stage === 'vote');
    const [one, two] = tv().answers;
    const split = b % 2 === 0;
    const judges = players.filter((p) => tv().voters.includes(p.id));
    judges.forEach((p, i) => game.action(p, 'vote', [split && i === 0 ? two.id : one.id]));
    until(() => tv().stage === 'result');
    const factor = (id: string) => (id === helped.id ? 0.5 : 1);
    const [first, other] = tv().answers;
    assert.equal(first.borrowed, first.author === helped.id);
    const rounded = (points: number) => Math.round(points / 10) * 10;
    assert.equal(first.points, rounded((split ? 750 : 1500) * factor(first.author!)));
    assert.equal(other.points, rounded((split ? 250 : 0) * factor(other.author!)));
    seen.add(tv().outcome!);
  }
  assert.ok(seen.has('slam') || seen.has('robotWin'));
  game.dispose();
});

test('nothing gives away who wrote what, or what the votes are', () => {
  const { players, game, tv, phone, until, writeAll } = begin(5);
  const mine = phone(0).prompt!.text;
  assert.ok(!JSON.stringify(game.tvView()).includes(mine), 'the prompts of a duel come later');
  game.action(players[0], 'write', 'p0 secret');
  const others = [game.tvView(), ...players.slice(1).map((p) => game.playerView(p))];
  assert.ok(!JSON.stringify(others).includes('secret'));
  writeAll();
  until(() => tv().stage === 'vote');
  const judge = players.find((p) => tv().voters.includes(p.id))!;
  game.action(judge, 'vote', [tv().answers[0].id]);
  for (const a of tv().answers) assert.ok(!a.author && a.borrowed === undefined && !a.gold.length);
  until(() => tv().stage === 'count');
  assert.ok(tv().answers.some((a) => a.gold.length) && tv().answers.every((a) => !a.author && a.points === undefined));
  game.dispose();
});

test('with few players, everybody answers the same prompt and nobody votes for themselves', () => {
  for (const [count, medals] of [[3, 1], [4, 2]]) {
    const { players, game, tv, phone, until, writeAll } = begin(count);
    writeAll();
    until(() => tv().stage === 'vote');
    assert.equal(tv().answers.length, count);
    assert.equal(phone(0).medals, medals);
    const own = phone(0).options!.find((o) => o.mine)!.id;
    const others = phone(0).options!.filter((o) => !o.mine).map((o) => o.id);
    game.action(players[0], 'vote', [own, ...others].slice(0, medals));
    assert.deepEqual(tv().done, []);
    game.action(players[0], 'vote', others.slice(0, medals));
    assert.deepEqual(tv().done, ['p0']);
    game.dispose();
  }
});

test('has enough content that fits on the screens', () => {
  assert.ok(PROMPTS.length >= 200 && FINALS.length >= 30);
  for (const [items, most] of [[PROMPTS, MAX_LENGTH], [FINALS, FINAL_LENGTH]] as const) {
    assert.equal(new Set(items.map((p) => p.id)).size, items.length);
    for (const { id, safe } of items) {
      assert.ok(id.length <= 82 && new Set(safe).size >= 2 && safe.every((s) => s.length <= most), id);
    }
  }
});
