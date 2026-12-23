import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawn } from '../src/client/lib/avatar.ts';
import { NICKNAMES } from '../src/narration/lines.ts';
import { LOOK_COUNT } from '../src/shared/protocol.ts';

test('every avatar has a drawing', () => assert.equal(drawn, LOOK_COUNT));

test('has enough different nicknames', () => {
  assert.ok(NICKNAMES.length >= 50);
  assert.equal(new Set(NICKNAMES).size, NICKNAMES.length);
});
