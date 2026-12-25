import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { offer, offerFor, planOpenings } = await import('../src/games/offer/server.ts');
const { FINE, JUNK, TREASURE } = await import('../src/games/offer/things.ts');
const { BOXES, VALUES } = await import('../src/games/offer/view.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(offer));

test('there are at least 200 different things', () => {
  const all = [...JUNK, ...FINE, ...TREASURE].map((t) => t.id);
  assert.ok(all.length >= 200, String(all.length));
  assert.equal(new Set(all).size, all.length);
});

test('one box is left on the table at every size', () => {
  for (let players = 1; players <= 8; players++) {
    const plan = planOpenings(BOXES - players);
    assert.equal(plan.reduce((sum, n) => sum + n, 0), BOXES - players - 1);
    assert.ok(plan.every((n) => n >= 1));
  }
});

test('offers get more generous, and depend on what is left', () => {
  const offers = [1, 2, 3, 4, 5].map((round) => offerFor(VALUES, round, 1));
  assert.deepEqual(offers, [...offers].sort((a, b) => a - b));
  assert.ok(offerFor([0, 1, 5], 5, 1) < 5);
  assert.ok(offerFor([850, 1000], 5, 1) > 850);
});

test('whoever takes the money gets it, and their box opens at once', () => {
  const players = crew(2);
  const game = offer.create(fakeContext(players).ctx, offer.prepare!().content);
  game.start();
  game.skip();
  const tv = () => game.tvView().data as any;
  game.action(players[0], 'box', 0);
  game.action(players[1], 'box', 0);
  assert.equal(tv().seats[1].box, undefined);
  game.action(players[1], 'box', 1);
  for (let i = 0; i < 100 && tv().stage !== 'offer'; i++) mock.timers.tick(1000);
  const price = tv().offer;
  game.action(players[0], 'answer', true);
  assert.equal(tv().seats[0].deal, undefined);
  game.action(players[1], 'answer', false);
  assert.equal(tv().seats[0].score, price);
  mock.timers.tick(4000);
  assert.notEqual(tv().boxes[0].value, undefined);
  assert.equal(tv().boxes[1].value, undefined);
});
