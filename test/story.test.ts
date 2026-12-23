import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { TEMPLATES } from '../src/games/story/templates.ts';
import type { StoryPhone, StoryTv } from '../src/games/story/view.ts';
import type { Game, Player } from '../src/server/game.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { story } = await import('../src/games/story/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const tv = (game: Game) => game.tvView().data as StoryTv;
const phone = (game: Game, p: Player) => game.playerView(p).data as StoryPhone;

function begin(count: number) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = story.create(ctx, story.prepare!().content);
  game.start();
  game.skip();
  return { players, game };
}

/** Everybody writes their name and a number, so each part says who wrote it. */
function writeAll(game: Game, players: Player[]) {
  for (const p of players) {
    for (let task = phone(game, p).task; task; task = phone(game, p).task) game.action(p, 'write', { at: task.at, text: `${p.id} wrote ${task.at}` });
  }
  mock.timers.tick(1500);
}

/** Plays all stories of a round, and returns the authors of their parts. */
function hearAll(game: Game, players: Player[], during?: () => void) {
  const stories: string[][] = [];
  while (game.tvView().scene.startsWith('tale')) {
    const { tale, stage } = tv(game);
    if (stage === 'end') stories[tale!.number - 1] = tale!.parts.map((p) => /^(p\d+) wrote/.exec(p.answer!)?.[1] ?? 'norbert');
    during?.();
    game.action(players.find((p) => p.id === tale!.reader)!, 'next', undefined);
    mock.timers.tick(500);
  }
  return stories;
}

test('ends at every size, whether people play or not', () => endsAtEverySize(story));

test('everybody writes about as much, and never two parts in a row of the same story', () => {
  for (let count = 3; count <= 10; count++) {
    const { players, game } = begin(count);
    const each = tv(game).writers.map((w) => w.of);
    assert.ok(Math.max(...each) <= 5 && Math.min(...each) >= 2 && Math.max(...each) - Math.min(...each) <= 1, `${count}: ${each}`);
    writeAll(game, players);
    const stories = hearAll(game, players);
    assert.equal(stories.length, count <= 5 ? 3 : 4);
    for (const authors of stories) {
      assert.ok(authors.includes('norbert'));
      authors.forEach((a, i) => assert.ok(a === 'norbert' || a !== authors[i - 1], authors.join()));
    }
    game.dispose();
  }
});

test('only the reader knows a part before the TV shows it, and only the reader goes on', () => {
  const { players, game } = begin(4);
  writeAll(game, players);
  let checked = 0;
  hearAll(game, players, () => {
    const { tale, stage } = tv(game);
    if (stage !== 'reading') return;
    const at = tale!.parts.length - 1;
    assert.equal(tale!.parts[at].answer, undefined);
    for (const p of players) {
      assert.equal(phone(game, p).tale!.part!.answer !== undefined, p.id === tale!.reader);
      game.action(p, 'next', undefined);
    }
    assert.equal(tv(game).tale!.parts.length, at + 1);
    checked++;
  });
  assert.ok(checked >= 18);
  game.dispose();
});

test('the winning story pays its writers, and the medals pay the writers of the lines', () => {
  const { players, game } = begin(4);
  writeAll(game, players);
  const stories = hearAll(game, players, () => players.forEach((p) => game.action(p, 'laugh', undefined)));
  for (const p of players) game.action(p, 'vote', [1, 0]);
  mock.timers.tick(5000);
  assert.ok(game.tvView().scene.startsWith('best'));
  const score = (p: Player) => tv(game).scores.find((s) => s.id === p.id)!.score;
  for (const p of players) assert.equal(score(p), 300 * stories[1].filter((a) => a === p.id).length);

  mock.timers.tick(9000);
  assert.ok(game.tvView().scene.startsWith('lines'));
  assert.ok(tv(game).lines.every((l) => l.award === undefined), 'nobody knows yet who wrote what');
  const before = new Map(players.map((p) => [p, score(p)]));
  const { options } = phone(game, players[0]);
  const target = tv(game).lines.find((l) => /^p[1-3] wrote/.test(l.answer))!;
  const author = players.find((p) => target.answer.startsWith(`${p.id} `))!;
  const other = options.find((o) => o.id !== target.id && !/^p\d/.test(o.text)) ?? options.find((o) => o.id !== target.id)!;
  game.action(author, 'vote', [target.id, other.id]);
  assert.equal(phone(game, author).given, undefined, 'not for your own line');
  for (const p of players) {
    const free = phone(game, p).options.filter((o) => !o.mine && o.id !== target.id).map((o) => o.id);
    game.action(p, 'vote', p === author ? free.slice(0, 2) : [target.id, free[0]]);
  }
  for (let i = 0; i < 60 && tv(game).stage !== 'author'; i++) mock.timers.tick(500);
  const favourite = tv(game).lines.find((l) => l.award?.favourite)!;
  assert.equal(favourite.id, target.id);
  assert.equal(favourite.award!.points, 3 * 200 + 500);
  assert.ok(score(author) - before.get(author)! >= 1100);
  game.dispose();
});

test('a part without an answer is written by Norbert, and does not pay anybody', () => {
  const { players, game } = begin(3);
  mock.timers.tick(100_000);
  assert.deepEqual([...new Set(hearAll(game, players).flat())], ['norbert']);
  assert.ok(tv(game).scores.every((s) => s.score === 0));
  game.dispose();
});

test('has enough stories and questions, short enough for the screens', () => {
  const gaps = TEMPLATES.flatMap((t) => t.gaps);
  assert.ok(TEMPLATES.length >= 30);
  assert.ok(new Set(gaps.map((g) => g.question)).size >= 200);
  for (const g of gaps) {
    assert.ok(g.text.length <= 90 && g.text.endsWith(':'), g.text);
    assert.ok(g.question.length <= 75, g.question);
    assert.ok(g.answers.length >= 4 && g.answers.every((a) => a && a.length <= 60), g.text);
  }
});
