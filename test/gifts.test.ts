import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { gifts } from '../src/games/gifts/server.ts';
import { countOf, GIFTS } from '../src/games/gifts/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

function table(count = 3) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const game = gifts.create(ctx, undefined);
  game.start();
  game.skip();
  const data = () => game.tvView().data as any;
  const phone = (p: any) => game.playerView(p).data as any;
  const by = (id: string) => players.find((p) => p.id === id)!;
  const giver = () => by(data().giver);
  const held = (p: any) => GIFTS.find((g) => phone(p).hand[g])!;
  return { players, game, data, phone, by, giver, held };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(gifts));

test('whoever is wrong keeps the present and starts the next turn', () => {
  for (const [honest, verdict, giverKeeps] of [[true, 'true', true], [true, 'lie', false], [false, 'lie', true], [false, 'true', false]] as const) {
    const { players, game, data, giver, held } = table();
    const from = giver();
    const to = players.find((p) => p !== from)!;
    const gift = held(from);
    game.action(from, 'give', { gift, to: to.id, claim: honest ? gift : GIFTS.find((g) => g !== gift) });
    game.action(from, 'judge', verdict);
    assert.equal(data().phase, 'judge', 'only the receiver judges');
    game.action(to, 'judge', verdict);
    wait(12);
    const keeper = giverKeeps ? from : to;
    assert.equal(data().phase, 'turn');
    assert.equal(data().giver, keeper.id);
    assert.deepEqual(data().seats.map((s: any) => countOf(s.kept)), players.map((p) => (p === keeper ? 1 : 0)));
    game.dispose();
  }
});

test('a present goes only to those who have not seen it, and the last one has to judge', () => {
  const { players, game, data, phone, giver, held } = table();
  const from = giver();
  const [second, third] = players.filter((p) => p !== from);
  const gift = held(from);
  const claim = GIFTS.find((g) => g !== gift)!;
  game.action(from, 'give', { gift, to: from.id, claim });
  assert.equal(data().phase, 'turn', 'not to yourself');
  game.action(from, 'give', { gift, to: second.id, claim });
  assert.equal(phone(from).secret, gift);
  for (const view of [data(), phone(second), phone(third)]) assert.ok(view.present === undefined && view.secret === undefined);
  game.action(second, 'peek', undefined);
  assert.equal(phone(second).secret, gift);
  assert.ok(data().present === undefined && phone(third).secret === undefined);
  game.action(second, 'pass', { to: from.id, claim });
  assert.equal(data().phase, 'peek', 'the first giver has seen it');
  game.action(second, 'pass', { to: third.id, claim: gift });
  assert.ok(data().last);
  game.action(third, 'peek', undefined);
  assert.equal(data().phase, 'judge');
  game.action(third, 'judge', 'lie');
  wait(9);
  assert.equal(data().keeper, third.id);
  game.dispose();
});

test('the fourth of a kind ends the game, and that player is last even with few presents', () => {
  let { players, game, data, phone, giver } = table();
  // The shortcut gives 3 of the first kind, so whoever starts needs one of those.
  while (!phone(giver()).hand[data().kinds[0]]) {
    game.dispose();
    ({ players, game, data, phone, giver } = table());
  }
  const from = giver();
  const to = players.find((p) => p !== from)!;
  game.dev('three', to);
  const gift = data().kinds[0];
  game.action(from, 'give', { gift, to: to.id, claim: gift });
  game.action(to, 'judge', 'lie');
  wait(11);
  assert.equal(data().phase, 'four');
  wait(6);
  assert.equal(game.tvView().scene, 'final');
  assert.deepEqual(data().places.map((p: any) => p.place), [1, 1, 3]);
  assert.equal(data().places[2].id, to.id);
  game.dispose();
});

test('a player whose turn comes without presents loses', () => {
  const { players, game, data } = table(6);
  game.dev('empty', players[2]);
  assert.equal(data().phase, 'empty');
  wait(6);
  assert.equal(data().places[5].id, players[2].id);
  game.dispose();
});
