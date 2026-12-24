import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { nonsense } = await import('../src/games/nonsense/server.ts');
const { around, DISTANCE, Epidemic } = await import('../src/games/nonsense/epidemic.ts');
const { CARRY, FULL, LAB, PLACES, ROLES } = await import('../src/games/nonsense/view.ts');
type Role = keyof typeof ROLES;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const team = (...roles: Role[]) => roles.map((role) => ({ role, at: LAB, samples: [0, 0, 0, 0] }));
const quiet = (...roles: Role[]) => {
  const game = new Epidemic(team(...roles));
  game.towns = PLACES.map(() => [0, 0, 0, 0]);
  return game as any;
};

test('it ends at every size, whether people play or not', () => endsAtEverySize(nonsense));

test('a sensible team of any size wins often, but not always', () => {
  const roles = Object.keys(ROLES) as Role[];
  for (const count of [1, 2, 3, 4]) {
    let won = 0;
    for (let i = 0; i < 200; i++) {
      const game = new Epidemic(team(...Array.from({ length: count }, (_, p) => roles[(p + i) % 4])));
      for (let turn = 0; !game.won && !game.lost && game.daysLeft > 0; turn++) {
        const person = game.people[turn % count];
        for (let next = game.advice(person); next && !game.won; next = game.advice(person)) {
          if ('go' in next) game.move(person, next.go);
          else if ('calm' in next) game.calm(person, next.calm);
          else game.deliver(person);
        }
        if (!game.won) game.endDay();
      }
      won += Number(game.won);
    }
    assert.ok(won > 70 && won < 185, `${count} players won ${won} of 200`);
  }
});

test('a full town spreads to its neighbours, and each town only once per night', () => {
  const game = quiet('nurse');
  const kind = game.kinds[0];
  const [next] = around(0);
  game.towns[0][kind] = game.towns[next][kind] = FULL;
  game.infect(0, 1, 'fresh');
  assert.equal(game.panic, 2);
  for (const town of around(0)) assert.ok(game.towns[town][kind] >= 1);
  assert.ok(game.towns.every((t: number[]) => t.every((n) => n <= FULL)));
  assert.deepEqual(game.towns[LAB], [0, 0, 0, 0]);
});

test('samples become cures, and a cured kind is calmed at once and stays away', () => {
  const game = quiet('postie', 'librarian');
  const [person] = game.people;
  person.at = 0;
  const kind = game.kinds[0];
  game.towns[0][kind] = 3;
  assert.equal(game.calm(person, kind), 1);
  person.samples[kind] = CARRY;
  game.lab[kind] = 3;
  assert.deepEqual(game.deliver(person), { useful: 2, cures: [kind] });
  assert.equal(game.calm(person, kind), 2);
  game.infect(0, 1, 'fresh');
  assert.equal(game.towns[0][kind], 0);
});

test('the talents: a flight per turn, all groups at once, and no new nonsense near the librarian', () => {
  const game = quiet('pilot', 'nurse', 'librarian');
  const [pilot, nurse, librarian] = game.people;
  assert.ok(game.move(pilot, 0));
  assert.equal(game.actions, 3);
  assert.equal(game.cost(pilot, 15), DISTANCE[0][15]);
  nurse.at = 5;
  game.towns[5][1] = 3;
  assert.equal(game.calm(nurse, 1), 3);
  assert.deepEqual(nurse.samples, [0, 3, 0, 0]);
  librarian.at = 8;
  for (const town of [8, ...around(8)]) game.infect(town, 1, 'fresh');
  assert.ok(game.towns.every((t: number[]) => t.every((n) => !n)));
});

test('only the active player acts, and the others can point at a town', () => {
  const players = crew(2);
  const game = nonsense.create(fakeContext(players).ctx, undefined) as any;
  game.start();
  game.skip();
  const [, other] = players;
  const { at } = game.people.get(other);
  game.action(other, 'go', 3);
  game.action(other, 'ping', 3);
  assert.equal(game.people.get(other).at, at);
  assert.deepEqual(game.tvView().data.pings, [{ id: other.id, town: 3 }]);
  game.action(players[0], 'done');
  mock.timers.tick(10_000);
  assert.equal(game.tvView().data.active, other.id);
  assert.deepEqual(game.tvView().data.pings, []);
  game.dispose();
});
