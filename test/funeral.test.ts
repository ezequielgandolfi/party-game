import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { funeral } = await import('../src/games/funeral/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

function house() {
  const players = crew(3);
  const { ctx } = fakeContext(players);
  const game = funeral.create(ctx, funeral.prepare!().content) as any;
  game.start();
  game.skip();
  game.skip();
  const data = () => game.tvView().data;
  const active = () => players.find((p) => p.id === data().turn)!;
  const family = (p: { id: string }) => data().families.find((f: any) => f.owner === p.id);
  /** Puts a card in the hand of whoever plays now. */
  const give = (kind: string, value = 0) => {
    const id = `${kind}-test-${Math.random()}`;
    game.familyOf(active()).hand[0] = { id, kind, value, title: id, text: 'Text', art: 'food', event: { id, art: 'food', value, title: id, text: 'Text' } };
    return id;
  };
  const play = (kind: string, value: number, target: string) => {
    game.action(active(), 'play', { card: give(kind, value), target });
    wait(4);
  };
  return { players, game, data, active, family, give, play };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(funeral));

test('a card ends the wait at once, and two cards end the turn', () => {
  const { game, data, active, family, give } = house();
  const player = active();
  game.action(player, 'play', { card: give('sad', -2), target: family(player).members[0].id });
  assert.equal(data().left, 1, 'no time has passed');
  assert.equal(family(player).members[0].mood, -2);
  game.action(player, 'play', { card: give('sad', -3), target: family(player).members[0].id });
  assert.equal(data().left, 1, 'the second card waits until the first has been read');
  assert.equal(game.playerView(player).data.queued, true);
  wait(4);
  assert.equal(family(player).members[0].mood, -5);
  assert.notEqual(active(), player);
  assert.equal(game.playerView(player).data.hand.length, 5);
  game.dispose();
});

test('sad cards are for the own family, happy ones for the others, and only the last three events count', () => {
  const { players, game, data, active, family, give } = house();
  const player = active();
  const other = players.find((p) => p !== player)!;
  game.action(player, 'play', { card: give('sad', -2), target: family(other).members[0].id });
  game.action(player, 'play', { card: give('happy', 2), target: family(player).members[0].id });
  game.action(other, 'play', { card: game.familyOf(other).hand[0].id, target: family(other).members[0].id });
  assert.equal(data().left, 2, 'nothing was played');
  const member = game.familyOf(player).members[0];
  member.events = [-4, -1, -1].map((value) => ({ title: 'Old', value }));
  game.action(player, 'play', { card: give('sad', -1), target: member.id });
  assert.deepEqual(family(player).members[0].events, [-1, -1, -1]);
  game.dispose();
});

test('an ending needs misery and the first card, locks the mood, and a whole family ends the game', () => {
  const { game, data, active, family, give } = house();
  const player = active();
  const { members } = game.familyOf(player);
  const [cheerful, ...rest] = members;
  cheerful.events = [{ title: 'Old', value: -3 }];
  game.action(player, 'play', { card: give('ending'), target: cheerful.id });
  assert.equal(data().phase, 'play', 'not sad enough');
  cheerful.events = [{ title: 'Old', value: -4 }];
  game.action(player, 'play', { card: give('sad', -1), target: rest[0].id });
  wait(4);
  game.action(player, 'play', { card: give('ending'), target: cheerful.id });
  wait(4);
  assert.equal(data().phase, 'play', 'not as the second card');
  game.action(player, 'stop', undefined);
  while (active() !== player) game.action(active(), data().left === 2 ? 'bin' : 'stop', game.familyOf(active()).hand[0].id), wait(4);
  for (const m of rest) Object.assign(m, { gone: true, events: [{ title: 'Old', value: -4 }] });
  game.action(player, 'play', { card: give('ending'), target: cheerful.id });
  assert.equal(data().phase, 'funeral');
  wait(13);
  assert.equal(data().over, 'family');
  assert.equal(family(player).total, -16);
  wait(5);
  assert.equal(game.tvView().scene, 'final');
  assert.deepEqual(data().places.map((p: any) => p.place), [1, 2, 2]);
  assert.equal(data().places[0].id, player.id);
  game.dispose();
});

test('nobody else sees the cards in a hand', () => {
  const { players, game } = house();
  for (const p of players) {
    const seen = JSON.stringify([game.tvView(), ...players.filter((o) => o !== p).map((o) => game.playerView(o))]);
    for (const card of game.playerView(p).data.hand.filter((c: any) => c.value || c.kind === 'ending')) assert.ok(!seen.includes(card.title), card.title);
  }
  game.dispose();
});
