import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { SENTENCES } from '../src/games/telephone/sentences.ts';
import { similar, verdictOf } from '../src/games/telephone/similar.ts';
import { SPARE_DRAWINGS, SPARE_TEXTS } from '../src/games/telephone/spare.ts';
import { TEXT_MAX, type TelephonePhone, type TelephoneTv } from '../src/games/telephone/view.ts';
import type { Game, Player } from '../src/server/game.ts';
import { isStroke, type Stroke } from '../src/shared/drawing.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { telephone } = await import('../src/games/telephone/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});
afterEach(() => mock.restoreAll());

const tv = (game: Game) => game.tvView().data as TelephoneTv;
const phone = (game: Game, p: Player) => game.playerView(p).data as TelephonePhone;
const phase = (game: Game) => game.tvView().scene.split('-')[0];

function begin(count: number) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players);
  const game = telephone.create(ctx, telephone.prepare!().content);
  game.start();
  game.skip();
  return { players, game, rejected };
}

/** The strokes and the texts say who made them, and in which step. */
const mark = (player: number, step: number): Stroke => ({ c: 0, w: 0, p: [player, step] });

function doStep(game: Game, players: Player[]) {
  const { step } = tv(game);
  players.forEach((p, i) => {
    if (step === 0) game.action(p, 'choose', 0);
    if (step % 2) game.action(p, 'write', `${p.id} ${step}`);
    else {
      game.action(p, 'draw', { at: 0, add: mark(i, step) });
      game.action(p, 'finish', undefined);
    }
  });
}
const settle = (game: Game, from: string) => {
  for (let i = 0; i < 300 && game.tvView().scene === from; i++) mock.timers.tick(500);
};

function doRound(game: Game, players: Player[]) {
  while (phase(game) === 'work') {
    const { scene } = game.tvView();
    doStep(game, players);
    settle(game, scene);
  }
}

function untilVote(game: Game) {
  for (let i = 0; i < 3000 && tv(game).stage !== 'vote'; i++) mock.timers.tick(500);
  return tv(game).book!;
}

test('ends at every size, whether people play or not', () => endsAtEverySize(telephone));

test('everybody works in every step, on a page of somebody else, and rarely twice on one book', () => {
  for (let count = 3; count <= 10; count++) {
    const { players, game } = begin(count);
    doRound(game, players);
    for (let i = 0; i < count; i++) {
      const { pages, owner } = untilVote(game);
      const authors = pages.slice(1).map((p) => p.author!);
      assert.equal(authors.length, count === 5 || count === 6 ? 6 : 4);
      assert.equal(authors[0], owner);
      const middle = authors.slice(0, count);
      assert.equal(new Set(middle).size, middle.length, `${count}: ${authors}`);
      assert.ok(authors.slice(count).every((a) => a === owner));
      const { scene } = game.tvView();
      settle(game, scene);
    }
    game.dispose();
  }
});

test('nobody sees more than the page before their own, and not who made it', () => {
  const { players, game } = begin(4);
  const before = new Set<string>();
  while (phase(game) === 'work') {
    const { scene } = game.tvView();
    const { step } = tv(game);
    if (step) {
      const tvText = JSON.stringify(game.tvView());
      for (const p of players) {
        const view = phone(game, p);
        const got = step % 2 ? JSON.stringify(view.look) : view.sentence!;
        assert.ok(got.includes(step % 2 ? `,${step - 1}]` : ` ${step - 1}`), got);
        assert.equal(step % 2 ? view.sentence : view.look, undefined);
        assert.ok(!before.has(got), 'every book is with one person');
        before.add(got);
        assert.ok(!tvText.includes(got));
      }
    }
    doStep(game, players);
    settle(game, scene);
  }
  assert.equal(before.size, 12);
  game.dispose();
});

test('Norbert fills what is empty, and accepts what is half finished', () => {
  const { players, game, rejected } = begin(3);
  game.action(players[0], 'choose', 1);
  game.action(players[0], 'finish', undefined);
  assert.equal(rejected.length, 1);
  game.action(players[0], 'draw', { at: 0, add: mark(0, 0) });
  settle(game, game.tvView().scene);
  assert.ok(players.every((p) => phone(game, p).look!.length));
  const { pages } = untilVote(game);
  assert.deepEqual(pages[1].strokes, [mark(0, 0)]);
  assert.equal(pages[1].author, 'p0');
  for (const page of pages.slice(2)) {
    assert.equal(page.author, undefined);
    assert.ok(page.asleep && (page.text || page.strokes!.length));
  }
  game.dispose();
});

test('only the owner turns the pages, and somebody else when the owner has left', () => {
  const { players, game } = begin(3);
  doRound(game, players);
  const reach = (stage: string) => {
    for (let i = 0; i < 100 && tv(game).stage !== stage; i++) mock.timers.tick(100);
    mock.timers.tick(1000);
  };
  reach('shown');
  const at = () => tv(game).book!.pages[tv(game).book!.pages.length - 1].at;
  assert.equal(tv(game).book!.turner, 'p0');
  game.action(players[1], 'next', undefined);
  assert.equal(tv(game).stage, 'shown');
  game.action(players[0], 'next', undefined);
  assert.equal(tv(game).stage, 'wait');
  const hidden = tv(game).book!.pages[1];
  assert.ok(!hidden.text && !hidden.strokes, 'the next page is still a secret');
  reach('shown');
  assert.equal(at(), 1);
  players[0].connected = false;
  game.presence(players[0]);
  assert.equal(tv(game).book!.turner, 'p1');
  game.action(players[1], 'next', undefined);
  assert.equal(tv(game).stage, 'wait');
  game.dispose();
});

test('each reaction counts once per person, never on your own page, and a vote is worth three', () => {
  const { players, game } = begin(3);
  doRound(game, players);
  while (tv(game).book!.pages.length < 2 || tv(game).stage !== 'shown') mock.timers.tick(100);
  for (let i = 0; i < 3; i++) {
    for (const p of players) {
      game.action(p, 'react', 'heart');
      mock.timers.tick(400);
      game.action(p, 'react', 'laugh');
      mock.timers.tick(400);
    }
    game.action(players[1], 'react', 'nonsense');
  }
  const { pages } = untilVote(game);
  assert.deepEqual(pages.map((p) => p.hearts), [0, 4, 0, 0, 0]);
  const [own] = [1, 2, 3, 4].filter((at) => pages[at].author === 'p1');
  game.action(players[1], 'vote', own);
  game.action(players[1], 'vote', 0);
  assert.deepEqual(tv(game).verdict!.voted, []);
  game.action(players[1], 'vote', 1);
  game.action(players[2], 'vote', 1);
  game.action(players[0], 'vote', own);
  settle(game, '');
  for (let i = 0; i < 20 && tv(game).stage !== 'gold'; i++) mock.timers.tick(200);
  assert.equal(tv(game).verdict!.gold, 1);
  assert.equal(tv(game).book!.pages[1].hearts, 10);
  assert.equal(tv(game).book!.pages[own].hearts, 3);
  game.dispose();
});

test('compares the first sentence with the last', () => {
  const verdict = (a: string, b: string) => verdictOf(similar(a, b));
  assert.equal(verdict('A cat driving a bus full of mice', 'The mouse and mice drive a full bus with a cat'), 'through');
  assert.equal(verdict('A penguin selling ice cream in the desert', 'A penguin on a hill'), 'crackle');
  assert.equal(verdict('A penguin selling ice cream in the desert', 'A man in the bath'), 'wrong');
  assert.equal(verdict('A snail', ''), 'wrong');
});

test('has enough sentences, short enough for a page, and spare pages that are real', () => {
  assert.ok(SENTENCES.length >= 220);
  assert.equal(new Set(SENTENCES.map((s) => s.id)).size, SENTENCES.length);
  for (const text of [...SENTENCES.map((s) => s.id), ...SPARE_TEXTS]) assert.ok(text.length > 8 && text.length <= TEXT_MAX, text);
  assert.ok(SPARE_DRAWINGS.flat().every(isStroke));
});
