import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { costume } from '../src/games/costume/server.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('ends at every size, whether people play or not', () => endsAtEverySize(costume));

test('the vision is secret, safe costumes score, twins share, and the teller earns the rest', () => {
  const players = crew(5);
  const { ctx } = fakeContext(players);
  const game = costume.create(ctx, undefined);
  game.start();
  game.skip();
  const { teller: id, board } = game.tvView().data;
  const teller = players.find((p) => p.id === id)!;
  const guests = players.filter((p) => p !== teller);
  const seen: string[] = game.playerView(teller).data.vision;
  assert.equal(seen.length, 3);
  assert.ok(!('vision' in JSON.parse(JSON.stringify([game.tvView().data, ...guests.map((g) => game.playerView(g).data)]))[1]));
  game.skip();
  assert.equal(game.playerView(teller).data.vision, undefined, 'it disappears');
  game.action(teller, 'claim', seen.slice(0, 1));
  assert.ok(!game.playerView(teller).data.claimed, 'needs two');
  game.action(teller, 'claim', board.slice(0, 2));
  mock.timers.tick(3000);
  const safe = board.filter((c: string) => !seen.includes(c));
  [safe[0], safe[1], safe[1], seen[0]].forEach((c, i) => game.action(guests[i], 'wear', c));
  assert.equal(game.tvView().data.seen, undefined);
  for (let i = 0; i < 9; i++) mock.timers.tick(1000);
  const scoreOf = (p: any) => game.tvView().data.scores.find((s: any) => s.id === p.id).score;
  assert.deepEqual([...guests, teller].map(scoreOf), [1000, 500, 500, 0, 400]);
  game.dispose();
});
