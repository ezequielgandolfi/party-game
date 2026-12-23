import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { rooms } = await import('../src/games/rooms/server.ts');

/** In small steps, so that timers can start other timers. */
const tick = (ms: number) => {
  for (let t = 0; t < ms; t += 100) mock.timers.tick(100);
};

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** Opens these rooms first. */
function begin(...cards: object[]) {
  const players = crew(3);
  const game = rooms.create(fakeContext(players).ctx, undefined);
  const inner = game as any;
  const { openRoom } = inner;
  inner.openRoom = function (spoken: number) {
    inner.openRoom = openRoom;
    inner.deck.push(...cards.reverse());
    openRoom.call(game, spoken);
  };
  game.start();
  game.skip();
  tick(3000);
  const choose = (...choices: string[]) => {
    choices.forEach((c, i) => c && game.action(players[i], 'choose', c));
  };
  const explorer = (i: number) => game.tvView().data.explorers[i];
  return { game, players, choose, explorer };
}

test('One More Room ends at every size, whether people play or not', () => endsAtEverySize(rooms));

test('splits treasure, and gives what is on the floor to whoever leaves', () => {
  const { game, choose, explorer } = begin({ value: 11 }, { value: 9 });
  assert.deepEqual([explorer(0).carried, game.tvView().data.floor], [3, 2]);
  choose('leave', 'stay', 'stay');
  assert.equal(explorer(0).saved, 5);
  assert.deepEqual([explorer(1).fate, game.tvView().data.floor], ['stays', 0]);
  tick(6000);
  assert.deepEqual([explorer(0).carried, explorer(1).carried], [0, 3 + 4]);
});

test('the same monster twice takes everything from those inside, and has one copy less in the next house', () => {
  const { game, choose, explorer } = begin({ value: 30 }, { monster: 'mummy' }, { monster: 'mummy' });
  choose('leave', 'stay', 'stay');
  tick(6000);
  choose('', 'stay', 'stay');
  tick(3500);
  assert.deepEqual([explorer(1).fate, explorer(1).carried, explorer(0).saved], ['scared', 0, 10]);
  assert.equal((game as any).copies.get('mummy'), 2);
});

test('whoever does not choose in time goes home with the bag', () => {
  const { choose, explorer } = begin({ value: 30 });
  choose('stay', 'stay');
  tick(26_000);
  assert.equal(explorer(2).saved, 10);
});
