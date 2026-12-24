import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Offers, Purses } from '../src/server/deals.ts';
import { crew } from './helpers.ts';

test('money in an open offer cannot be promised twice, and moves only when the offer is taken', () => {
  const [ana, ben, cleo] = crew(3);
  const purses = new Purses([ana, ben, cleo], 10);
  const offers = new Offers(purses);
  assert.ok(offers.make(ana, ben, 7, 'Sign it'));
  assert.equal(offers.make(ana, cleo, 4), false);
  assert.ok(offers.make(ana, ben, 9), 'a new offer to the same person replaces the old one');
  assert.equal(offers.make(ana, ben, 2.5), false);
  assert.equal(purses.of(ana), 10);
  const [{ id }] = offers.phone(ben).received;
  assert.equal(offers.answer(cleo, id, true), undefined, 'only the person who got it can answer');
  offers.answer(ben, id, true);
  assert.equal(offers.answer(ben, id, true), undefined, 'not twice');
  assert.deepEqual([ana, ben, cleo].map(purses.of), [1, 19, 10]);
  assert.deepEqual(offers.phone(cleo), { sent: [], received: [], free: 10 });
});
