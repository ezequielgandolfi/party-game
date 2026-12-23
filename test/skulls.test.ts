import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { skulls } from '../src/games/skulls/server.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

function table() {
  const players = crew(3);
  const { ctx } = fakeContext(players);
  const game = skulls.create(ctx, undefined);
  game.start();
  game.skip();
  const data = () => game.tvView().data as any;
  const active = () => players.find((p) => p.id === data().turn)!;
  const phone = (p: any) => game.playerView(p).data as any;
  return { players, game, data, active, phone };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(skulls));

test('only flowers win a bid, and two bids win the game', () => {
  const { players, game, data, active } = table();
  for (let round = 0; round < 2; round++) {
    for (const p of players) game.action(p, 'lay', 'flower');
    assert.ok(!JSON.stringify(data().seats).includes('flower'), 'the TV does not know what is face down');
    game.action(active(), 'pass', undefined);
    game.action(active(), 'bid', 4);
    assert.equal(data().bid, undefined, 'not more than there are');
    if (round) assert.equal(active(), players[0], 'the winner starts');
    while (active() !== players[0]) game.action(active(), 'lay', 'flower');
    game.action(players[0], 'bid', 2);
    game.action(active(), 'bid', 2);
    game.action(active(), 'pass', undefined);
    game.action(active(), 'pass', undefined);
    wait(4);
    const [target] = game.playerView(players[0]).data.targets;
    game.action(players[0], 'flip', target.id);
    wait(1);
    assert.equal(data().phase, 'success');
    wait(5);
  }
  assert.equal(game.tvView().scene, 'final');
  assert.equal(data().places[0].id, 'p0');
  game.dispose();
});

test('a skull costs a disc in secret, and the player chooses it when the skull was theirs', () => {
  const { players, game, data, active, phone } = table();
  const starter = active() ?? undefined;
  assert.equal(starter, undefined);
  for (const p of players) game.action(p, 'lay', 'skull');
  const bidder = active();
  game.action(bidder, 'bid', 3);
  wait(6);
  assert.equal(data().phase, 'lose');
  game.action(bidder, 'drop', 'skull');
  assert.equal(data().phase, 'place');
  assert.deepEqual(phone(bidder).hand, ['flower', 'flower', 'flower']);
  assert.equal(phone(bidder).lost, 'skull');
  assert.ok(!JSON.stringify(data()).includes('skull'));
  game.dispose();
});
