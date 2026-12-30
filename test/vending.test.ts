import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { vending } = await import('../src/games/vending/server.ts');
const { anyMove, bestMove, DAYS, DAYS_IN_ALL, earnings, EMPTY, newOffers, put, sleep, TARGETS, total } = await import('../src/games/vending/machine.ts');
const { hasArt } = await import('../src/client/lib/vending.ts');
const { THINGS } = await import('../src/games/vending/objects.ts');
type Machine = import('../src/games/vending/machine.ts').Machine;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** Places are 0 to 15, from the top left. */
const machineOf = (things: Record<number, string>) => Object.entries(things).reduce<Machine>((m, [place, id]) => put(m, Number(place), id), EMPTY);
const earned = (things: Record<number, string>) => earnings(machineOf(things));
const nights = (machine: Machine, n: number) => Array.from({ length: n }).reduce<Machine>((m) => sleep(m).machine, machine);

test('it ends at every size, whether people play or not', () => endsAtEverySize(vending));

test('there are more than 60 objects, each with a drawing, and what comes out of another one exists', () => {
  assert.ok(THINGS.length > 60);
  assert.deepEqual(THINGS.filter((t) => !hasArt(t.id)), []);
  assert.equal(new Set(THINGS.map((t) => t.id)).size, THINGS.length);
  for (const { rules } of THINGS) for (const rule of rules) if (rule[0] === 'becomes') assert.ok(THINGS.some((t) => t.id === rule[2]));
});

test('only what is above, below, left or right counts as next to it', () => {
  assert.equal(earned({ 5: 'donut', 6: 'sandwich', 1: 'sandwich', 10: 'sandwich' })[5], 4);
  // The end of one row and the start of the next one don't touch.
  assert.equal(earned({ 3: 'donut', 4: 'sandwich' })[3], 2);
});

test('objects help, ruin, double and copy their neighbours, but nothing earns less than 0', () => {
  assert.equal(earned({ 0: 'coffee', 1: 'sandwich' })[1], 4);
  assert.equal(earned({ 0: 'goose', 1: 'rat', 4: 'goose', 5: 'frog' })[1], 1);
  assert.equal(earned({ 0: 'piano', 1: 'whistle' })[1], 6);
  assert.equal(earned({ 0: 'mirror', 1: 'idol' })[0], 7);
  assert.equal(earned({ 5: 'planet', 1: 'sock', 4: 'sock', 6: 'sock', 9: 'sock' })[5], 2);
  assert.equal(earned({ 1: 'sock', 0: 'sock', 2: 'idol', 5: 'sock', 6: 'dust' })[6], 0);
});

test('at night, things grow, go bad, get eaten and turn into something else', () => {
  assert.equal(nights(machineOf({ 0: 'chest' }), 20)[0]!.worth, 22);
  assert.equal(nights(machineOf({ 0: 'milk' }), 5)[0], null);
  assert.equal(nights(machineOf({ 0: 'egg' }), 4)[0]!.id, 'dragon');
  const { machine, gone } = sleep(machineOf({ 5: 'rat', 6: 'sandwich', 1: 'donut' }));
  assert.deepEqual([machine[5]!.worth, machine[1], machine[6]!.id, gone], [5, null, 'sandwich', [1]]);
});

test('three different objects are delivered, and never the ones from yesterday', () => {
  let before: string[] = [];
  for (let i = 0; i < 300; i++) {
    const now = newOffers(i % TARGETS.length, before);
    assert.equal(new Set([...now, ...before]).size, now.length + before.length);
    before = now;
  }
});

test('the targets can be reached by thinking, and not by luck', () => {
  const GAMES = 40;
  const survive = (clever: boolean) => Array.from({ length: GAMES }).filter(() => {
    let machine = EMPTY;
    let offers: string[] = [];
    let week = 0;
    for (let day = 0; day < DAYS_IN_ALL; day++) {
      offers = newOffers(Math.floor(day / DAYS), offers);
      const move = clever ? bestMove(machine, offers, DAYS_IN_ALL - day) : anyMove(machine, offers);
      if (move) machine = put(machine, move.place, offers[move.offer]);
      week += total(earnings(machine));
      machine = sleep(machine).machine;
      if (day % DAYS < DAYS - 1) continue;
      if (week < TARGETS[Math.floor(day / DAYS)]) return false;
      week = 0;
    }
    return true;
  }).length / GAMES;
  assert.ok(survive(true) > 0.55);
  assert.ok(survive(false) < 0.2);
});

test('without enough coins, Norbert takes the best object, or closes the machine of somebody alone', () => {
  for (const count of [1, 2]) {
    const players = crew(count);
    const game = vending.create(fakeContext(players).ctx, undefined);
    game.start();
    game.skip!();
    // In a whole week, a lucky object could earn enough on its own.
    game.dev('week');
    game.action(players[0], 'put', { offer: 0, place: 5 });
    if (count > 1) game.action(players[1], 'nothing', undefined);
    const seat = () => (game.tvView().data as any).seats[0];
    for (let i = 0; i < 40 && (game.tvView().data as any).stage !== 'rent'; i++) {
      for (const p of players) game.action(p, 'nothing', undefined);
      mock.timers.tick(1000);
    }
    assert.equal(seat().enough, false);
    if (count > 1) assert.ok(seat().taken || seat().machine.every((x: unknown) => !x));
    mock.timers.tick(8000);
    assert.equal(game.tvView().scene, count > 1 ? 'week-1' : 'final');
    game.dispose();
  }
});
