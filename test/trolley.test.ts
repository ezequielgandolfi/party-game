import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import type { TrolleyPhone, TrolleyTv } from '../src/games/trolley/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { trolley } = await import('../src/games/trolley/server.ts');
const { DETAILS, GOOD, MOODS, TERRIBLE } = await import('../src/games/trolley/content.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function begin(count: number) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players);
  const game = trolley.create(ctx, trolley.prepare!().content);
  const tv = () => game.tvView().data as TrolleyTv;
  const phone = (i: number) => game.playerView(players[i]).data as TrolleyPhone;
  const until = (stage: string) => {
    for (let s = 0; s < 400 && tv().stage !== stage; s++) mock.timers.tick(1000);
    assert.equal(tv().stage, stage);
  };
  const all = (act: (i: number, d: TrolleyPhone) => void) => players.forEach((_, i) => act(i, phone(i)));
  const act = (i: number, action: string, value?: unknown) => game.action(players[i], action, value);
  const driver = () => players.findIndex((p) => p.id === tv().driver);
  const playCards = () => all((i) => {
    for (let d = phone(i); d.task; d = phone(i)) act(i, d.task === 'mood' ? 'mood' : 'play', d.hand[0].id);
  });
  game.start();
  game.skip();
  return { players, game, tv, phone, until, all, act, driver, playCards, rejected };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(trolley));

test('teams of different sizes play the same cards, and everybody plays at least one', () => {
  for (const count of [3, 4, 6, 8, 10]) {
    const { game, tv, playCards, until, players } = begin(count);
    playCards();
    until('talk');
    const { tracks, teams, places } = tv();
    assert.deepEqual(tracks.map((t) => t.length), [places, places]);
    const cards = tracks.flat();
    for (const team of teams) {
      assert.equal(cards.filter((c) => team.includes(c.by)).length, places);
      assert.equal(cards.filter((c) => c.detail && team.includes(c.detail.by)).length, cards.filter((c) => c.detail).length / 2);
      for (const id of team) assert.ok(cards.some((c) => c.by === id || c.detail?.by === id));
    }
    tracks.forEach((track, side) => {
      for (const c of track) assert.equal(teams[side].includes(c.by), !c.terrible, 'the terrible ones come from the other team');
    });
    assert.equal(teams.flat().length, players.length - 1);
    game.dispose();
  }
});

test('nobody drives twice before everybody else, except with 3 players, when all drive twice', () => {
  for (const [count, rounds] of [[3, 6], [5, 5], [10, 4]]) {
    const { game, tv } = begin(count);
    const drove: string[] = [];
    for (let round = 0; round < rounds; round++) {
      for (let s = 0; s < 400 && tv().number !== round + 1; s++) mock.timers.tick(1000);
      drove.push(tv().driver);
    }
    assert.equal(new Set(drove).size, Math.min(count, rounds));
    game.dispose();
  }
});

test('cards, details and guesses stay secret until they are shown', () => {
  const { game, tv, phone, until, all, act, driver, playCards, players } = begin(5);
  const secret = phone((driver() + 1) % 5).hand[0].text;
  playCards();
  const seen = () => JSON.stringify([game.tvView(), ...players.map((p) => game.playerView(p))]);
  assert.equal(tv().stage, 'board');
  assert.ok(!seen().includes(secret));
  until('detail');
  assert.ok(seen().includes(secret));
  const [first] = players.map((_, i) => i).filter((i) => phone(i).task === 'detail');
  const { hand, targets } = phone(first);
  act(first, 'pin', { detail: hand[0].id, target: targets[0].id });
  assert.ok(!seen().includes(hand[0].text));
  until('free');
  const calm = JSON.stringify({ ...tv(), done: [] });
  all((i, d) => i !== driver() && act(i, 'guess', d.side));
  assert.equal(JSON.stringify({ ...tv(), done: [] }), calm);
  assert.ok(phone(driver()).guess === undefined);
  game.dispose();
});

test('a character takes only one detail', () => {
  const { game, until, playCards, phone, act, players, rejected } = begin(5);
  playCards();
  until('detail');
  const [a, b] = players.map((_, i) => i).filter((i) => phone(i).task === 'detail');
  const target = phone(a).targets[0].id;
  act(a, 'pin', { detail: phone(a).hand[0].id, target });
  act(b, 'pin', { detail: phone(b).hand[0].id, target });
  assert.equal(phone(b).task, 'detail');
  assert.equal(rejected.length, 1);
  game.dispose();
});

test('the track that is not hit scores, and the driver is paid for doing what most expected', () => {
  for (const [expected, bonus] of [[4, 800], [2, 400], [1, 0]]) {
    const { game, tv, until, all, act, driver, players } = begin(5);
    until('free');
    let left = expected;
    all((i) => i !== driver() && act(i, 'guess', left-- > 0 ? 1 : 0));
    until('lever');
    act(driver(), 'confirm');
    assert.equal(tv().stage, 'lever', 'the lever has to move first');
    act(driver(), 'lever', 0.9);
    act((driver() + 1) % 5, 'lever', -1);
    act(driver(), 'confirm');
    until('result');
    assert.equal(tv().hit, 1);
    const { scores, teams, result } = tv();
    const of = (id: string) => scores.find((s) => s.id === id)!.gained;
    assert.equal(of(tv().driver), bonus);
    assert.equal(result!.guessed.length, expected);
    for (const p of players.filter((_, i) => i !== driver())) {
      assert.equal(of(p.id), (teams[0].includes(p.id) ? 1000 : 0) + (result!.guessed.includes(p.id) ? 200 : 0));
    }
    game.dispose();
  }
});

test('a driver who leaves does not stop the game, and earns nothing without touching the lever', () => {
  const { game, tv, until, driver, players } = begin(4);
  until('lever');
  players[driver()].connected = false;
  game.presence(players[driver()]);
  assert.equal(tv().stage, 'go');
  until('result');
  assert.equal(tv().result!.driverPoints, 0);
  game.dispose();
});

test('has enough different content that fits on a card', () => {
  assert.ok(GOOD.length >= 110 && TERRIBLE.length >= 110 && DETAILS.length >= 100 && MOODS.length >= 50);
  for (const items of [GOOD, TERRIBLE, DETAILS, MOODS]) {
    assert.equal(new Set(items.map((i) => i.text)).size, items.length);
    for (const { text } of items) assert.ok(text.length <= 46, `${text.length}: ${text}`);
  }
});
