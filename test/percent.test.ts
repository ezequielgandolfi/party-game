import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import type { Player } from '../src/server/game.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { percent, pickRanked, roomRounds, turnsEach } = await import('../src/games/percent/server.ts');
const { WORLD } = await import('../src/games/percent/world.ts');
const { CLIMB_MS } = await import('../src/games/percent/view.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const FACT = { id: 'f', topic: 't', text: 'How many?', percent: 40, source: 'A true source' };
const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

/** Every fact is 40%. */
function table(count: number) {
  const players = crew(count);
  const { content } = percent.prepare!();
  content.world = content.world.map((_, i) => ({ ...FACT, id: `f${i}` }));
  const game = percent.create(fakeContext(players).ctx, content);
  game.start();
  game.skip();
  const tv = () => game.tvView().data as any;
  const phone = (p: Player) => game.playerView(p).data as any;
  const expert = () => players.find((p) => p.id === tv().question.expert)!;
  const others = () => players.filter((p) => p !== expert());
  const answer = (yes: (p: Player) => boolean) => {
    for (let at = 0; at < roomRounds(count); at++) for (const p of players) game.action(p, 'answer', { at, yes: yes(p) });
  };
  const guess = (value: number) => {
    const who = expert();
    game.action(who, 'set', value);
    game.action(who, 'lock', undefined);
  };
  const toAnswer = () => { while (tv().stage !== 'answer') wait(1); };
  const score = (p: Player) => tv().scores.find((s: any) => s.id === p.id).score;
  return { game, players, tv, phone, expert, others, answer, guess, toAnswer, score };
}

test('ends at every size, whether people play or not', () => endsAtEverySize(percent));

test('everybody is the expert equally often, and questions about the room are spread', () => {
  for (let count = 2; count <= 10; count++) {
    const { game, tv, players } = table(count);
    const turns: string[] = [];
    let about = 0;
    let seen = '';
    for (let i = 0; i < 2000 && game.tvView().scene !== 'rank'; i++) {
      const { scene } = game.tvView();
      if (scene.startsWith('guess') && scene !== seen) {
        seen = scene;
        turns.push(tv().question.expert);
        if (tv().kind === 'room') about++;
      }
      for (const p of players) game.autoplay(p);
      wait(1);
    }
    for (const p of players) assert.equal(turns.filter((id) => id === p.id).length, turnsEach(count));
    assert.equal(about, roomRounds(count));
  }
});

test('bets pay by side and distance, and the expert by closeness', () => {
  const t = table(2);
  for (const [guess, bet, forBet, forExpert] of [
    [25, 'much-higher', 1000, 400], [26, 'much-higher', 0, 400], [30, 'higher', 500, 400], [41, 'higher', 0, 1000], [40, 'lower', 0, 1500],
  ] as const) {
    const expert = t.expert();
    const [bettor] = t.others();
    const before = [t.score(expert), t.score(bettor)];
    t.guess(guess);
    t.game.action(expert, 'bet', bet);
    assert.equal(t.tv().ready.length, 0, 'the expert cannot bet');
    t.game.action(bettor, 'bet', bet);
    t.toAnswer();
    assert.deepEqual([t.score(expert) - before[0], t.score(bettor) - before[1]], [forExpert, forBet]);
    while (t.tv().stage || t.game.tvView().scene === 'scores') wait(1);
  }
});

test('a bet that cannot win is not possible', () => {
  const t = table(2);
  t.guess(90);
  const [bettor] = t.others();
  t.game.action(bettor, 'bet', 'much-higher');
  assert.equal(t.phone(bettor).bet, undefined);
});

test('the slider only takes percentages that the room can have', () => {
  const t = table(3);
  t.answer((p) => p === t.players[0]);
  while (t.tv().kind !== 'room') t.game.dev(t.game.tvView().scene.startsWith('bet') ? 'bets' : 'guess'), wait(1);
  const expert = t.expert();
  assert.deepEqual(t.tv().question.steps, [0, 33, 67, 100]);
  t.game.action(expert, 'set', 50);
  assert.equal(t.tv().guess, undefined);
  t.guess(33);
  for (const p of t.others()) t.game.action(p, 'bet', 'exact');
  t.toAnswer();
  assert.equal(t.tv().truth, 33);
  assert.equal(t.phone(expert).points, 1000);
  for (const p of t.others()) assert.equal(t.phone(p).points, 500);
});

test('nobody sees the truth, its source or a bet too early, nor ever who said yes', () => {
  const t = table(3);
  t.answer((p) => p === t.players[0]);
  const all = () => JSON.stringify([t.game.tvView(), ...t.players.map((p) => t.game.playerView(p))]);
  assert.doesNotMatch(all(), /"yes"|true source|"truth"/);
  t.guess(20);
  const [a, b] = t.others();
  t.game.action(a, 'bet', 'much-higher');
  assert.doesNotMatch(JSON.stringify([t.game.tvView(), t.game.playerView(b), t.game.playerView(t.expert())]), /much-higher|true source|"truth"/);
  t.game.action(b, 'bet', 'lower');
  assert.equal(t.tv().stage, 'sides');
  assert.equal(t.tv().truth, undefined);
  while (t.tv().stage === 'sides') wait(1);
  assert.equal(t.phone(a).points, undefined);
  wait(CLIMB_MS / 1000 + 1);
  assert.equal(t.phone(a).points, 1000);
});

test('the last round pays for the three highest, and opens them only after everybody picked', () => {
  const t = table(2);
  t.game.dev('last');
  assert.ok(t.tv().statements.every((s: any) => s.percent === undefined));
  const texts: string[] = t.phone(t.players[0]).statements;
  const percentOf = (text: string) => WORLD.find((f) => f.short === text)!.percent;
  const sorted = texts.map((_, i) => i).sort((a, b) => percentOf(texts[b]) - percentOf(texts[a]));
  t.game.action(t.players[0], 'rank', [sorted[0], sorted[0], sorted[1]]);
  assert.equal(t.tv().ready.length, 0, 'three different ones');
  t.game.action(t.players[0], 'rank', sorted.slice(0, 3));
  t.game.action(t.players[1], 'rank', sorted.slice(2, 5));
  while (t.phone(t.players[0]).hits === undefined) wait(1);
  assert.deepEqual(t.players.map(t.score), [2000, 500]);
});

test('every calculated fact is right, and every other one has a page', () => {
  for (const f of WORLD) {
    const sum = f.source.match(/^Exact: (\d+) of (\d+)/);
    assert.ok(sum || f.url?.startsWith('https://'), f.text);
    if (sum) assert.equal(f.percent, Math.round((100 * Number(sum[1])) / Number(sum[2])), f.text);
    assert.ok(Number.isInteger(f.percent) && f.percent > 0 && f.percent < 100, f.text);
  }
  assert.equal(new Set(WORLD.map((f) => f.id)).size, WORLD.length);
  assert.equal(pickRanked(WORLD.filter((f) => f.short)).length, 9);
});
