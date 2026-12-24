import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { geese } = await import('../src/games/geese/server.ts');
const { countOf, deduce, isFair, newField, open } = await import('../src/games/geese/field.ts');
const { FIELDS } = await import('../src/games/geese/view.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(geese));

test('what the numbers prove is always true, and enough to finish every field', () => {
  for (const { width, height, geese: count } of FIELDS) {
    for (let i = 0; i < 20; i++) {
      const field = newField(width, height, count);
      assert.equal(field.geese.size, count);
      assert.equal(countOf(field, field.start), 0);
      const opened = new Set<number>();
      const known = new Set<number>();
      open(field, opened, field.start);
      while (opened.size < width * height - count) {
        const now = deduce(field, opened, known);
        assert.ok(now.safe.size + now.geese.size);
        for (const c of now.safe) assert.ok(!field.geese.has(c));
        for (const c of now.geese) assert.ok(field.geese.has(c));
        now.geese.forEach((c) => known.add(c));
        now.safe.forEach((c) => open(field, opened, c));
      }
    }
  }
});

test('a field where somebody has to guess is refused', () => {
  assert.ok(!isFair({ width: 4, height: 2, start: 0, geese: new Set([3]) }));
  assert.ok(isFair({ width: 3, height: 3, start: 0, geese: new Set([8]) }));
});

test('signs protect, and three bites end the walk', () => {
  const [player] = crew(1);
  const game = geese.create(fakeContext([player]).ctx, undefined) as any;
  game.start();
  game.skip();
  const hidden = [...game.field.geese] as number[];
  const view = () => game.playerView(player).data;
  game.action(player, 'sign', hidden[0]);
  game.action(player, 'walk', hidden[0]);
  assert.equal(view().hearts, 3);
  game.action(player, 'walk', hidden[1]);
  game.action(player, 'walk', hidden[2]);
  assert.equal(view().hearts, 2, 'after a bite, the player has to wait');
  for (const c of hidden.slice(2, 4)) {
    mock.timers.tick(4000);
    game.action(player, 'walk', c);
  }
  assert.deepEqual([view().stage, view().hearts], ['lost', 0]);
  game.dispose();
});
