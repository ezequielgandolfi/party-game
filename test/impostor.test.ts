import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type { Player } from '../src/server/game.ts';
import { PAIRS, type Pair } from '../src/games/impostor/pairs.ts';
import { MAX_ANSWER, POINTS } from '../src/games/impostor/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { impostor, twists } = await import('../src/games/impostor/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});
afterEach(() => mock.restoreAll());

/** The first `kind` decides what the first round asks. */
function begin(count: number, kind: Pair['kind'] = 'word') {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const said: string[] = [];
  const { say } = ctx;
  ctx.say = (...parts) => {
    said.push(...parts.map((p) => (typeof p === 'string' ? p : p.text)));
    return say(...parts);
  };
  const content = (impostor.prepare!().content as Pair[]).sort((a, b) => Number(b.kind === kind) - Number(a.kind === kind));
  const game = impostor.create(ctx, content);
  const tv = () => game.tvView().data as any;
  const phone = (p: Player) => game.playerView(p).data as any;
  const until = (ready: () => boolean, what: string) => {
    for (let i = 0; i < 4000 && !ready(); i++) mock.timers.tick(100);
    assert.ok(ready(), what);
  };
  const reach = (stage: string) => until(() => tv().stage === stage, stage);
  const everybody = (action: string, value?: unknown) => players.forEach((p) => game.action(p, action, value));
  game.start();
  game.skip();
  const answer = () => {
    players.forEach((p, i) => game.action(p, 'answer', `answer ${i}`));
    reach('talk');
  };
  /** The place in the list is the voter, and the value is the accused one. */
  const vote = (votes: (Player | undefined)[]) => {
    everybody('ready');
    votes.forEach((v, i) => game.action(players[i], 'accuse', v?.id ?? 'nobody'));
  };
  const scores = () => {
    until(() => game.tvView().scene.startsWith('scores'), 'scores');
    return (p: Player) => tv().scores.find((s: any) => s.id === p.id).gained;
  };
  const asked = () => players.map((p) => phone(p).question as string);
  /** Whoever got the question that only one has. */
  const odd = () => players.find((p) => asked().filter((q) => q === phone(p).question).length === 1);
  return { game, players, said, content, tv, phone, reach, everybody, answer, vote, scores, asked, odd };
}

test('ends at every size', () => endsAtEverySize(impostor));

test('one player gets the other question, and nothing tells before the end', () => {
  const g = begin(5);
  const odd = g.odd()!;
  const honest = g.players.filter((p) => p !== odd);
  const [wrong, real] = [g.phone(odd).question, g.phone(honest[0]).question];
  assert.deepEqual([wrong, real].sort(), [...g.content[0].questions].sort());
  const same = () => assert.deepEqual(Object.keys(g.phone(odd)), Object.keys(g.phone(honest[0])));
  const quiet = (...texts: string[]) => {
    for (const text of texts) {
      assert.ok(!JSON.stringify(g.tv()).includes(text));
      assert.ok(!g.said.includes(text));
    }
    assert.equal(g.tv().impostors, undefined);
    same();
  };
  quiet(wrong, real);
  g.players.forEach((p, i) => g.game.action(p, 'answer', `answer ${i}`));
  g.reach('answers');
  quiet(wrong, real);
  assert.ok(!JSON.stringify(g.phone(odd)).includes(wrong));
  g.reach('wonder');
  quiet(wrong, real);
  g.reach('question');
  quiet(wrong);
  assert.ok(g.said.includes(real));
  assert.ok(honest.every((p) => !g.phone(p).card.odd && !JSON.stringify(g.phone(p)).includes(wrong)));
  assert.deepEqual([g.phone(odd).card.odd, g.phone(odd).card.asked, g.phone(odd).question], [true, wrong, real]);
  g.reach('talk');
  g.vote(g.players.map((p) => (p === odd ? honest[0] : odd)));
  quiet(wrong);
  g.reach('suspense');
  quiet(wrong);
  g.reach('asked');
  assert.deepEqual([g.tv().impostors, g.tv().odd], [[odd.id], wrong]);
});

test('catching pays the group, and a caught impostor gets something for everybody who was fooled', () => {
  const g = begin(5);
  const odd = g.odd()!;
  const [a, b, c, d] = g.players.filter((p) => p !== odd);
  g.answer();
  g.vote(g.players.map((p) => (p === odd ? a : p === d ? b : odd)));
  const gained = g.scores();
  assert.equal(gained(odd), POINTS.fooled);
  assert.deepEqual([a, b, c].map(gained), Array(3).fill(POINTS.caught + POINTS.vote));
  assert.equal(gained(d), POINTS.caught);
});

test('the impostor escapes after a tie, and right votes still count', () => {
  const g = begin(4);
  const odd = g.odd()!;
  const [a, b, c] = g.players.filter((p) => p !== odd);
  g.answer();
  g.vote(g.players.map((p) => (p === a || p === b ? odd : a === p ? b : a)));
  g.reach('suspense');
  assert.equal(g.tv().verdict, 'tie');
  const gained = g.scores();
  assert.deepEqual([odd, a, b, c].map(gained), [POINTS.escaped, POINTS.vote, POINTS.vote, 0]);
});

test('a round without an impostor is won by accusing nobody', () => {
  // This luck gives one round of each kind of twist, and then the shuffle decides where.
  mock.method(Math, 'random', () => 0.5);
  const g = begin(4);
  for (let round = 0; round < 5; round++) {
    if (new Set(g.asked()).size === 1) break;
    g.game.dev!('round', g.players[0]);
    g.game.skip();
  }
  assert.equal(new Set(g.asked()).size, 1);
  g.reach('talk');
  assert.ok(g.players.every((p) => !g.phone(p).card.odd));
  g.vote([undefined, undefined, undefined, g.players[0]]);
  g.reach('none');
  assert.equal(g.tv().right, true);
  const gained = g.scores();
  assert.deepEqual(g.players.map(gained), [...Array(3).fill(POINTS.caught + POINTS.vote), POINTS.caught]);
});

test('Norbert answers for whoever is too late, with something that suits both questions', () => {
  const g = begin(4);
  g.players.slice(1).forEach((p) => g.game.action(p, 'answer', 'cheese'));
  g.reach('wonder');
  const [late] = g.tv().answers.filter((a: any) => a.norbert);
  assert.equal(late.id, g.players[0].id);
  assert.ok(g.content[0].both.includes(late.text));
  assert.ok(g.said.includes('impostorSilent'));
});

test('only takes answers that suit the question', () => {
  const bad = { word: ['  ', 7], number: [-1, 1.5, 1e6, '3'], rate: [0, 11], who: ['nobody', 2], finish: [null] };
  for (const [kind, values] of Object.entries(bad)) {
    const g = begin(4, kind as Pair['kind']);
    const [me] = g.players;
    for (const value of values) g.game.action(me, 'answer', value);
    assert.equal(g.phone(me).answer, undefined, kind);
    g.game.action(me, 'answer', kind === 'who' ? me.id : kind === 'number' || kind === 'rate' ? 4 : 'x'.repeat(99));
    assert.deepEqual(g.phone(me).answer, kind === 'who' ? { who: me.id } : { text: kind === 'number' || kind === 'rate' ? '4' : 'x'.repeat(MAX_ANSWER) });
    g.game.dispose();
  }
});

test('nobody is the impostor for a third time while others never were', () => {
  for (let game = 0; game < 60; game++) {
    const g = begin(4);
    const times = g.players.map(() => 0);
    for (let round = 0; round < 5; round++) {
      const odd = g.odd();
      if (odd) times[g.players.indexOf(odd)]++;
      g.game.dev!('round', g.players[0]);
      g.game.skip();
    }
    assert.ok(Math.max(...times) < 3 || Math.min(...times) > 0, times.join());
    g.game.dispose();
  }
});

test('the first round is normal, and only large groups can have two impostors', () => {
  for (let i = 0; i < 200; i++) {
    for (const [rounds, players] of [[5, 4], [5, 7], [4, 10]]) {
      const plan = twists(rounds, players);
      assert.equal(plan.length, rounds);
      assert.equal(plan[0], 1);
      assert.ok(plan.filter((n) => n !== 1).length <= 3 && (players >= 7 || !plan.includes(2)));
    }
  }
});

test('there are enough pairs, and their answers fit on a board', () => {
  assert.ok(PAIRS.length >= 200);
  const questions = PAIRS.flatMap((p) => p.questions);
  assert.equal(new Set(questions).size, questions.length);
  for (const { id, kind, both, max, usual: [low, high] } of PAIRS) {
    if (kind === 'word' || kind === 'finish') assert.ok(both.length >= 4 && both.every((text) => text.length <= MAX_ANSWER), id);
    assert.ok(low < high && high <= max, id);
  }
});
