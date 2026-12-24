import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readInk } from '../src/shared/drawing.ts';

test('a line in progress is only passed on when it makes sense', () => {
  assert.deepEqual(readInk({ from: 3, c: 1, w: 0, p: [1, 2], secret: 1 }), { from: 3, c: 1, w: 0, p: [1, 2] });
  assert.deepEqual(readInk({ from: 0, p: [] }), { from: 0, c: 0, w: 0, p: [] });
  for (const bad of [undefined, null, 'x', {}, { from: -1, c: 0, w: 0, p: [1, 2] }, { from: 2, c: 0, w: 0, p: [] }, { from: 0, c: 99, w: 0, p: [1, 2] }, { from: 0, c: 0, w: 0, p: [1, 9999] }]) {
    assert.equal(readInk(bad), undefined);
  }
});
