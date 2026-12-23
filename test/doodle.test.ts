import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { PROMPTS } from '../src/games/doodle/prompts.ts';
import { normalize } from '../src/server/text.ts';
import { editDrawing, type Stroke } from '../src/shared/drawing.ts';
import { crew, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { doodle } = await import('../src/games/doodle/server.ts');

const line = (x: number): Stroke => ({ c: 0, w: 0, p: [x, 1, x, 2] });

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
});

test('edits a drawing, ignores repeated messages and refuses anything odd', () => {
  const strokes: Stroke[] = [];
  editDrawing(strokes, { at: 0, add: line(1) });
  editDrawing(strokes, { at: 0, add: line(1) });
  editDrawing(strokes, { at: 1, add: line(2) });
  assert.deepEqual(strokes, [line(1), line(2)]);
  for (const bad of [{ c: 99, w: 0, p: [1, 1] }, { c: 0, w: 0, p: [1] }, { c: 0, w: 0, p: [1, 9999] }, { c: 0, w: 0, p: [] }, 'x']) {
    editDrawing(strokes, { at: 2, add: bad });
  }
  editDrawing(strokes, { at: 7, add: line(3) });
  editDrawing(strokes, null);
  assert.equal(strokes.length, 2);
  editDrawing(strokes, { at: 1 });
  assert.deepEqual(strokes, [line(1)]);
});

test('the artist stays out of the vote and scores when somebody recognises the drawing', () => {
  const players = crew(3);
  const game = doodle.create(fakeContext(players).ctx, doodle.prepare!().content);
  game.start();
  game.skip();
  // Only one drawing, so its artist is known.
  game.action(players[0], 'draw', { at: 0, add: line(5) });
  const { prompt } = game.playerView(players[0]).data;
  game.action(players[0], 'finish', undefined);
  while (game.tvView().scene.startsWith('draw')) mock.timers.tick(1000);
  assert.equal(game.tvView().data.artist, 'p0');
  assert.match(game.playerView(players[0]).scene, /^artist/);
  assert.equal(game.playerView(players[1]).data.prompt, undefined);

  game.action(players[0], 'lie', 'not allowed');
  game.action(players[1], 'lie', 'one');
  game.action(players[2], 'lie', 'two');
  const id = (text: string) => game.tvView().data.options.find((o: any) => o.text.toLowerCase() === text.toLowerCase()).id;
  game.action(players[1], 'vote', id(prompt));
  game.action(players[2], 'vote', id('one'));
  while (!game.tvView().scene.startsWith('scores')) mock.timers.tick(500);
  const score = (i: number) => game.tvView().data.scores.find((s: any) => s.id === `p${i}`).score;
  assert.deepEqual([0, 1, 2].map(score), [500, 1500, 0]);
});

test('no prompt has a repeated title', () => {
  assert.ok(PROMPTS.length >= 200);
  for (const p of PROMPTS) assert.equal(new Set([p.truth, ...p.decoys].map(normalize)).size, 5, p.id);
  assert.equal(new Set(PROMPTS.map((p) => p.id)).size, PROMPTS.length);
});
