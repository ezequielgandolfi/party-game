import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { survey, vary } = await import('../src/games/survey/server.ts');
const { findMatch } = await import('../src/games/survey/match.ts');
const { SURVEYS } = await import('../src/games/survey/surveys.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => {
  for (let i = 0; i < seconds; i++) mock.timers.tick(1000);
};

const SURVEY = { id: 'x', question: 'Name a pet.', answers: [
  { text: 'dog', count: 40, also: ['puppy'] }, { text: 'zebra', count: 30, also: [] }, { text: 'big fish/shark', count: 20, also: [] },
  { text: 'ant', count: 8, also: [] },
] };

function begin(count: number, host = false) {
  const players = crew(count);
  const { ctx, rejected } = fakeContext(players);
  const game = survey.create(ctx, Array(5).fill(SURVEY));
  game.start();
  game.skip();
  if (count > 2) players.forEach((p, i) => game.action(p, 'join', host && !i ? 'host' : i % 2));
  const tv = () => game.tvView().data as any;
  const phone = (p: any) => game.playerView(p).data as any;
  const by = (id: string) => players.find((p) => p.id === id)!;
  const speaker = () => by(tv().speaker);
  /** Until the next one has to do something. */
  const settle = () => {
    for (let i = 0; i < 60 && !['button', 'answer', 'choose', 'result'].includes(tv().stage); i++) wait(1);
  };
  const say = (text: string) => {
    game.action(speaker(), 'answer', text);
    settle();
  };
  settle();
  return { players, game, rejected, tv, phone, by, speaker, say, settle };
}

test('it ends at every size, whether people play or not', () => endsAtEverySize(survey));

test('there are at least 250 surveys, and each answer and variation leads to its own place', () => {
  assert.ok(SURVEYS.length >= 250);
  assert.equal(new Set(SURVEYS.map((s) => s.id)).size, SURVEYS.length);
  for (const { id, question, answers } of SURVEYS) {
    assert.match(question, /[.?!]"?$/, id);
    assert.ok(answers.length >= 5 && answers.length <= 8 && answers.reduce((sum, a) => sum + a.count, 0) <= 100, id);
    answers.forEach((a, i) => [a.text, ...a.also].forEach((text) => assert.equal(findMatch(text, answers), i, `${id}: ${text}`)));
  }
});

test('the numbers change a little and keep their order', () => {
  for (const { answers, id } of SURVEYS) {
    const counts = vary(answers).map((a) => a.count);
    assert.ok(counts.every((c, i) => c >= 1 && (!i || c <= counts[i - 1])), id);
    assert.ok(counts.reduce((sum, c) => sum + c, 0) <= 100, id);
  }
});

test('answers match with other spellings, but not with other things', () => {
  const options = ['clothes', 'hot dog', 'dog', 'swimming', 'go to the beach', 'fire people/boss', 'keys', 'clean bathroom', 'quiet']
    .map((text) => ({ text, also: text === 'keys' ? ['opener'] : [] }));
  const found = (guess: string) => options[findMatch(guess, options)]?.text;
  for (const [guess, text] of [['Clothing', 'clothes'], ['a big dog', 'dog'], ['hotdog', 'hot dog'], ['swim', 'swimming'], ['swiming', 'swimming'],
    ['the beach', 'go to the beach'], ['boss', 'fire people/boss'], ['openers', 'keys'], ['cleaning the bathroom', 'clean bathroom']]) assert.equal(found(guess), text, guess);
  for (const guess of ['cat', 'cleaning', 'not quiet', 'doghouse', 'the', '??']) assert.equal(found(guess), undefined, guess);
});

test('the top answer at the button wins at once, and three mistakes let the others steal', () => {
  const { game, tv, by, say, rejected } = begin(4);
  const [first, second] = tv().duel.map(by);
  assert.equal(tv().question, SURVEY.question);
  game.action(second, 'press', undefined);
  game.action(first, 'press', undefined);
  assert.equal(tv().speaker, second.id);
  say('Puppies');
  assert.deepEqual([tv().stage, tv().speaker], ['choose', second.id]);
  game.action(second, 'choose', true);
  assert.equal(tv().control, 1);
  assert.notEqual(tv().speaker, second.id);
  say('dogs');
  assert.equal(rejected.length, 1);
  say('zebra');
  assert.equal(tv().speaker, second.id);
  const bank = tv().rows[0].count + tv().rows[1].count;
  assert.equal(tv().bank, bank);
  ['cat', 'cow', 'hen'].forEach(say);
  assert.deepEqual([tv().strikes, tv().reason, tv().speaker], [3, 'steal', first.id]);
  say('shark');
  assert.deepEqual([tv().stage, tv().won], ['result', 0]);
  assert.deepEqual(tv().families.map((f: any) => f.score), [bank, 0]);
});

test('without the top answer, the better one of the two wins, and may pass', () => {
  const { game, tv, by, say } = begin(2);
  const [first, second] = tv().duel.map(by);
  game.action(first, 'press', undefined);
  say('ant');
  assert.equal(tv().speaker, second.id);
  say('zebra');
  assert.deepEqual([tv().stage, tv().speaker], ['choose', second.id]);
  game.action(second, 'choose', false);
  assert.deepEqual([tv().control, tv().speaker], [0, first.id]);
  ['cat', 'cow', 'hen', 'rat'].forEach(say);
  assert.equal(tv().won, 0);
});

test('the points count double, then triple, and 300 win the game', () => {
  const { game, tv, by, say, settle } = begin(2);
  const total = [];
  for (const times of [1, 1, 2, 3]) {
    assert.equal(tv().times, times);
    const player = by(tv().duel[0]);
    game.action(player, 'press', undefined);
    say('dog');
    game.action(player, 'choose', true);
    if (times === 1) ['cat', 'cow', 'hen', 'rat'].forEach(say);
    else ['zebra', 'ant', 'shark'].forEach(say);
    total.push(tv().families[0].score);
    if (total[total.length - 1] >= 300) break;
    game.skip();
    settle();
  }
  assert.ok(total[total.length - 1] >= 300);
  game.skip();
  assert.equal(game.tvView().scene, 'final');
});

test('the host decides, also about what is said out loud, without a sign of the numbers', () => {
  const { game, players, tv, by, phone, speaker, settle } = begin(3, true);
  const [host] = players;
  assert.equal(tv().host, host.id);
  assert.ok(!tv().families.some((f: any) => f.members.includes(host.id)));
  game.action(by(tv().duel[0]), 'press', undefined);
  assert.deepEqual(phone(host).options.map((o: any) => o.text), ['Ant', 'Big fish/shark', 'Dog', 'Zebra']);
  game.action(speaker(), 'answer', 'stripy horse');
  assert.equal(tv().stage, 'check');
  const { turn, suggestion, current } = phone(host);
  assert.deepEqual([suggestion, current], [-1, 'stripy horse']);
  assert.ok(!/count|\bby\b/.test(JSON.stringify(phone(host))));
  game.action(host, 'match', { turn, id: 3 });
  settle();
  assert.equal(tv().rows[1].text, 'Zebra');
  game.action(host, 'match', { turn, id: 2 });
  assert.equal(tv().stage, 'answer');
  game.action(host, 'match', { turn: turn + 1, id: 2 });
  settle();
  assert.deepEqual([tv().stage, tv().speaker], ['choose', tv().duel[1]]);
});

test('the host stops the clock, which also waits while the host looks for the answer', () => {
  const { game, players, tv, by, phone, speaker, settle } = begin(3, true);
  const [host] = players;
  const clock = () => game.tvView().timer;
  game.action(by(tv().duel[0]), 'press', undefined);
  const { turn } = phone(host);
  wait(5);
  game.action(speaker(), 'clock', { turn, stop: true });
  assert.ok(!clock()!.paused);
  game.action(host, 'clock', { turn, stop: true });
  const left = clock()!.endsIn;
  wait(60);
  assert.deepEqual([tv().stage, clock()!.endsIn, phone(host).clock], ['answer', left, 'stopped']);
  game.action(host, 'clock', { turn, stop: false });
  wait(3);
  assert.equal(clock()!.endsIn, left - 3000);
  game.action(host, 'clock', { turn, stop: true });
  game.action(speaker(), 'answer', 'cat');
  wait(60);
  assert.deepEqual([tv().stage, tv().deciding, clock()], ['check', true, undefined]);
  game.action(host, 'match', { turn, id: -1 });
  settle();
  assert.equal(tv().speaker, tv().duel[1]);
  game.action(host, 'clock', { turn: turn + 1, stop: true });
  host.connected = false;
  game.presence(host);
  assert.ok(!clock()!.paused);
});

test('the same wrong answer again is another mistake', () => {
  const { game, tv, by, say } = begin(2);
  const player = by(tv().duel[0]);
  game.action(player, 'press', undefined);
  say('dog');
  game.action(player, 'choose', true);
  ['cat', 'cat', 'cats'].forEach(say);
  assert.deepEqual([tv().strikes, tv().reason], [3, 'steal']);
});

test('without the host, the game goes on by itself', () => {
  const { game, players, tv, by, speaker, settle } = begin(3, true);
  game.action(by(tv().duel[0]), 'press', undefined);
  game.action(speaker(), 'answer', 'dog');
  players[0].connected = false;
  game.presence(players[0]);
  settle();
  wait(7);
  assert.equal(tv().rows[0].text, 'Dog');
});
