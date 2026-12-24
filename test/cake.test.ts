import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { cake } = await import('../src/games/cake/server.ts');
const { blank, deduce, isTrue, newPuzzle } = await import('../src/games/cake/puzzle.ts');
const { CASES, YES } = await import('../src/games/cake/view.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends whether the detective works or not', () => endsAtEverySize(cake));

const orders = (list: number[]): number[][] => (list.length < 2 ? [list] : list.flatMap((v, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [v, ...rest])));

test('every case has exactly one solution, and the clues prove it step by step', () => {
  for (const { suspects, kinds } of CASES.slice(0, 4)) {
    for (let i = 0; i < 4; i++) {
      const { clues, solution, proof, culprit, evidence } = newPuzzle(suspects, kinds);
      const all = orders(solution[0].map((_, s) => s));
      const rows = kinds === 2 ? all.flatMap((a) => all.map((b) => [a, b])) : all.flatMap((a) => all.flatMap((b) => {
        const known = clues.filter((c) => [c.a, 'b' in c && c.b, 'c' in c && c.c].every((w) => !w || w.kind < 3));
        return known.every((c) => isTrue(c, [a, b])) ? all.map((c) => [a, b, c]) : [];
      }));
      assert.deepEqual(rows.filter((s) => clues.every((c) => isTrue(c, s))), [solution]);
      assert.equal(proof.length, suspects * kinds);
      assert.ok(proof.every((p) => solution[p.kind][p.suspect] === p.value));
      assert.equal(solution[evidence.kind][culprit], evidence.value);
      for (const clue of clues) {
        const left = deduce(clues.filter((c) => c !== clue), suspects, kinds, blank(suspects, kinds));
        assert.ok(left.some((row) => row.some((bits) => bits & (bits - 1))), 'no clue is there for nothing');
      }
    }
  }
});

function openCase() {
  const [player] = crew(1);
  const game = cake.create(fakeContext([player]).ctx, undefined) as any;
  game.start();
  game.skip();
  return { game, act: (a: string, v?: unknown) => game.action(player, a, v), view: () => game.playerView(player).data };
}

test('ticks push each other out, and count at the end together with hints and mistakes', () => {
  const { game, act, view } = openCase();
  const { solution, culprit } = game.puzzle;
  const right = solution[0][0];
  act('note', [0, 0, (right + 1) % 3, YES]);
  act('note', [0, 0, right, YES]);
  assert.deepEqual(view().notes[0][0].filter((m: number) => m === YES).length, 1);
  act('note', [1, 0, (solution[1][0] + 1) % 3, YES]);
  act('hint');
  act('accuse', (culprit + 1) % 3);
  assert.equal(view().result, undefined);
  const ticks = game.notes.flatMap((k: number[][], kind: number) => k.flatMap((row, s) => row.flatMap((m, v) => (m === YES ? [solution[kind][s] === v ? 10 : -10] : []))));
  act('accuse', culprit);
  assert.equal(view().result.caught, true);
  assert.equal(view().result.points, 50 - 20 + ticks.reduce((a: number, b: number) => a + b, 0));
  game.dispose();
});

test('after two mistakes the thief gets away', () => {
  const { game, act, view } = openCase();
  const { culprit } = game.puzzle;
  act('accuse', (culprit + 1) % 3);
  act('accuse', (culprit + 1) % 3);
  assert.equal(view().result, undefined, 'nobody is accused twice');
  act('accuse', (culprit + 2) % 3);
  assert.deepEqual([view().result.caught, view().result.points], [false, 0]);
  act('next');
  assert.equal(view().round, 2);
  game.dispose();
});
