import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Ballot } from '../src/server/ballot.ts';
import type { Player } from '../src/server/game.ts';

const [ana, ben, cleo] = ['a', 'b', 'c'].map((id) => ({ id, name: id }) as unknown as Player);
const texts = () => [ana, ben, cleo].map((p, id) => ({ id, text: `by ${p.name}`, authors: [p] }));

test('medals add up, and nobody votes twice, for themselves or for the same text', () => {
  const ballot = new Ballot(texts(), [300, 100], [ana, ben, cleo]);
  assert.equal(ballot.vote(ana, [0, 1]), false);
  assert.equal(ballot.vote(ana, [1, 1]), false);
  assert.equal(ballot.vote(ana, [1]), false);
  assert.equal(ballot.vote(ana, [1, 2]), true);
  assert.equal(ballot.vote(ana, [2, 1]), false);
  assert.equal(ballot.vote(cleo, [1, 0]), true);
  assert.deepEqual(ballot.options.map(ballot.points), [100, 600, 100]);
  assert.deepEqual(ballot.best().map((o) => o.id), [1]);
});

test('whoever has nothing to vote for is done', () => {
  const ballot = new Ballot(texts().slice(0, 1), [300, 100], [ana, ben]);
  assert.equal(ballot.isDone(ana), true);
  assert.equal(ballot.isDone(cleo), true);
  assert.equal(ballot.vote(ben, [0]), true);
  assert.deepEqual(new Ballot(texts(), [100], [ana]).best(), []);
});
