import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { IDEAS, SLOGANS, THEMES } from '../src/games/shirts/ideas.ts';
import { SLOGAN_LENGTH, type ShirtsPhone, type ShirtsTv } from '../src/games/shirts/view.ts';
import { isStroke, type Stroke } from '../src/shared/drawing.ts';
import { sketch } from '../src/games/shirts/sketches.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { shirts } = await import('../src/games/shirts/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const lineBy = (player: number, n: number): Stroke => ({ c: 0, w: 0, p: Array.from({ length: 40 }, (_, i) => (i % 2 ? n : player)) });

function begin(count: number) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players);
  const game = shirts.create(ctx, shirts.prepare!().content);
  const tv = () => game.tvView().data as ShirtsTv;
  const phone = (i: number) => game.playerView(players[i]).data as ShirtsPhone;
  const scene = (i: number) => game.playerView(players[i]).scene;
  const until = (ready: () => boolean) => {
    for (let i = 0; i < 6000 && !ready(); i++) mock.timers.tick(100);
    assert.ok(ready());
  };
  /** The picture and the words of each player can be recognised. */
  const drawAll = () => players.forEach((p, i) => {
    for (let n = 0; scene(i).startsWith('draw'); n++) {
      game.action(p, 'draw', { at: 0, add: lineBy(i, n) });
      game.action(p, 'finish', n);
    }
  });
  const writeAll = () => players.forEach((p, i) => {
    for (let n = 0; n < phone(i).of; n++) game.action(p, 'slogan', `${p.id} says ${tv().round} ${n}`);
    game.action(p, 'enough', undefined);
  });
  const choiceOf = (i: number, at = 0) => {
    const { count: n, hand } = phone(i);
    return { n, picture: hand!.pictures[at].id, slogan: hand!.slogans[at].id, color: 1, font: 2 };
  };
  const sewAll = () => players.forEach((p, i) => {
    while (scene(i).startsWith('mix')) game.action(p, 'stitch', choiceOf(i));
  });
  game.start();
  game.skip();
  return { players, game, rejected, tv, phone, scene, until, drawAll, writeAll, choiceOf, sewAll };
}

const stageIs = (tv: () => ShirtsTv, stage: string) => () => tv().ring?.stage === stage;

test('ends at every size, whether people play or not', () => endsAtEverySize(shirts));

test('designers only get the work of others, and hear nothing about whose it is', () => {
  for (const count of [3, 6]) {
    const { game, tv, phone, scene, drawAll, writeAll, sewAll } = begin(count);
    drawAll();
    writeAll();
    for (let i = 0; i < count; i++) {
      assert.match(scene(i), /^mix/);
      const { pictures, slogans } = phone(i).hand!;
      assert.equal(pictures.length, 3);
      assert.equal(slogans.length, 4);
      assert.ok(pictures.every((p) => p.strokes[0].p[0] !== i));
      assert.ok(slogans.every((s) => /^p\d says/.test(s.text) && !s.text.startsWith(`p${i} `)));
      assert.deepEqual(Object.keys(pictures[0]).sort(), ['color', 'id', 'strokes']);
    }
    assert.ok(!JSON.stringify(game.tvView()).includes('says') && !JSON.stringify(game.tvView()).includes('strokes'));
    sewAll();
    assert.equal(tv().ring!.stage, 'open');
    game.dispose();
  }
});

test('refuses what is not in the hand, and repeated messages make no second shirt', () => {
  const { players, game, phone, rejected, drawAll, writeAll, choiceOf } = begin(3);
  game.action(players[0], 'finish', 0);
  assert.equal(rejected.length, 1);
  drawAll();
  writeAll();
  const right = choiceOf(0);
  for (const wrong of [null, { ...right, picture: -1 }, { ...right, color: 9 }, { ...right, font: '1' }, { ...right, n: 1 }]) {
    game.action(players[0], 'stitch', wrong);
  }
  assert.equal(phone(0).count, 0);
  game.action(players[0], 'stitch', right);
  game.action(players[0], 'stitch', right);
  assert.equal(phone(0).count, 1);
  game.dispose();
});

test('the winner stays a secret until it is champion, and every job is paid', () => {
  const { players, game, tv, phone, scene, until, drawAll, writeAll, sewAll } = begin(3);
  drawAll();
  writeAll();
  sewAll();
  const fights = 5;
  let champion = 0;
  for (let n = 1; n <= fights; n++) {
    until(() => tv().ring?.number === n && tv().ring?.stage === 'vote');
    assert.deepEqual([tv().ring!.of, tv().ring!.voters], [fights, 3]);
    const before = tv().ring!.fighters;
    assert.ok(before.every((f) => f.votes === undefined && !f.credits));
    game.action(players[0], 'vote', 5);
    players.forEach((p) => game.action(p, 'vote', 1));
    game.action(players[0], 'vote', 0);
    until(stageIs(tv, 'result'));
    const [loser, winner] = tv().ring!.fighters;
    assert.deepEqual([loser.votes, winner.votes, winner.won], [0, 3, true]);
    assert.ok([loser, winner].every((f) => !f.credits && f.points === undefined));
    assert.ok(players.every((_, i) => !phone(i).jobs));
    champion = winner.id;
  }
  until(() => scene(0).startsWith('champion'));
  assert.equal(tv().champion!.id, champion);
  assert.deepEqual(tv().champion!.credits, {});
  until(() => tv().known === 3);
  const { credits, points, streak } = tv().champion!;
  assert.equal(points, 300 + streak * 250);
  assert.equal(new Set([credits!.drew, credits!.wrote].filter((id) => id === credits!.made)).size, 0);
  assert.equal([0, 1, 2].reduce((sum, i) => sum + phone(i).earned!, 0), 3 * points!);
  game.dispose();
});

test('in a larger group, a designer does not vote for or against their own shirt', () => {
  const { players, game, tv, phone, until, drawAll, writeAll, sewAll } = begin(6);
  drawAll();
  writeAll();
  sewAll();
  until(stageIs(tv, 'vote'));
  assert.equal(tv().ring!.voters, 4);
  const designers = players.filter((_, i) => !phone(i).judge);
  assert.equal(designers.length, 2);
  game.action(designers[0], 'vote', 0);
  assert.equal(tv().ring!.voted, 0);
  game.dispose();
});

test('without votes Norbert decides, and the final is between the two champions', () => {
  const { game, tv, until, drawAll, writeAll, sewAll } = begin(3);
  const champions: number[] = [];
  for (const round of [0, 1]) {
    until(() => tv().round === round && !!tv().workers);
    drawAll();
    writeAll();
    sewAll();
    until(stageIs(tv, 'judge'));
    until(() => !!tv().champion);
    champions.push(tv().champion!.id);
  }
  until(() => tv().ring?.kind === 'final');
  assert.deepEqual(tv().ring!.fighters.map((f) => f.id), champions);
  until(() => game.tvView().scene === 'hall');
  assert.ok(champions.includes(tv().champion!.id));
  game.dispose();
});

test('has enough ideas and slogans that fit on a shirt, and Norbert draws within the paper', () => {
  for (const [items, least] of [[IDEAS, 200], [SLOGANS, 200], [THEMES, 40]] as const) {
    assert.ok(items.length >= least);
    assert.equal(new Set(items.map((i) => i.id.toLowerCase())).size, items.length);
  }
  assert.ok(SLOGANS.every((s) => s.id.length <= SLOGAN_LENGTH));
  for (let i = 0; i < 60; i++) assert.ok(sketch().every(isStroke));
});
