import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type { Player } from '../src/server/game.ts';
import { THINGS } from '../src/games/oneline/things.ts';
import { POINTS } from '../src/games/oneline/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { oneline } = await import('../src/games/oneline/server.ts');

const LINE = { c: 3, w: 1, p: [10, 10, 100, 10, 100, 200] };

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});
afterEach(() => mock.restoreAll());

function begin(count: number) {
  const players = crew(count);
  const { ctx } = fakeContext(players);
  const streamed: any[] = [];
  const said: string[] = [];
  const { say } = ctx;
  ctx.stream = (data) => void streamed.push(data);
  ctx.say = (...parts) => {
    said.push(...parts.map((p) => (typeof p === 'string' ? p : p.text)));
    return say(...parts);
  };
  const content = oneline.prepare!().content;
  const game = oneline.create(ctx, content);
  const tv = () => game.tvView().data as any;
  const phone = (p: Player) => game.playerView(p).data as any;
  const until = (scene: string) => {
    for (let i = 0; i < 4000 && !game.tvView().scene.startsWith(scene); i++) mock.timers.tick(100);
    assert.ok(game.tvView().scene.startsWith(scene), scene);
  };
  const artist = () => {
    for (let i = 0; i < 40 && !players.some((p) => game.playerView(p).scene.startsWith('draw')); i++) mock.timers.tick(100);
    return players.find((p) => game.playerView(p).scene.startsWith('draw'))!;
  };
  const everybody = (action: string) => players.forEach((p) => game.action(p, action, undefined));
  game.start();
  game.skip();
  const fraud = players.find((p) => !phone(p).card.word)!;
  const honest = players.filter((p) => p !== fraud);
  const draw = () => {
    everybody('ready');
    while (tv().lines.length < count * tv().laps) game.action(artist(), 'line', { turn: phone(players[0]).turn, line: LINE });
    until('draw');
    for (let i = 0; i < 40 && !tv().talking; i++) mock.timers.tick(100);
  };
  /** The place in the list is the voter, and the value is who gets the vote. */
  const vote = (votes: Player[]) => {
    everybody('ready');
    votes.forEach((v, i) => game.action(players[i], 'accuse', v.id));
  };
  const gained = (p: Player) => tv().scores.find((s: any) => s.id === p.id).gained;
  return { game, players, content, streamed, said, tv, phone, until, artist, everybody, fraud, honest, draw, vote, gained };
}

test('ends at every size', () => endsAtEverySize(oneline));

test('the word stays off the TV, out of the narration and away from the fraud until the end', () => {
  const g = begin(5);
  const word = `"${g.content[0].text}"`;
  const hidden = () => {
    assert.ok(!JSON.stringify(g.tv()).includes(word));
    assert.ok(!g.said.some((s) => s === `${g.content[0].text}.`));
    assert.equal(g.tv().fraud, undefined);
    const own = g.phone(g.fraud);
    assert.ok(!JSON.stringify(own).includes(word));
    assert.deepEqual(Object.keys(own), Object.keys(g.phone(g.honest[0])));
  };
  hidden();
  assert.equal(g.honest.filter((p) => g.phone(p).card.word === g.content[0].text).length, 4);
  g.draw();
  hidden();
  g.everybody('ready');
  hidden();
  g.players.forEach((p) => g.game.action(p, 'accuse', (p === g.fraud ? g.honest[0] : g.fraud).id));
  g.until('guess');
  assert.ok(!JSON.stringify(g.tv()).includes(word));
  assert.equal(g.phone(g.fraud).options.length, 8);
  assert.ok(g.honest.every((p) => !g.phone(p).options));
  g.until('exhibit');
  assert.equal(g.tv().word, g.content[0].text);
});

test('takes one line per turn, only from the artist, and passes it on while it is drawn', () => {
  const g = begin(4);
  g.everybody('ready');
  const first = g.artist();
  const other = g.players.find((p) => p !== first)!;
  const color = g.phone(first).artists.find((a: any) => a.id === first.id).ink;
  g.game.action(other, 'ink', { from: 0, ...LINE });
  g.game.action(other, 'line', { turn: 0, line: LINE });
  g.game.action(first, 'line', { turn: 0, line: { ...LINE, p: [5, 5, 6, 6] } });
  g.game.action(first, 'line', { turn: 3, line: LINE });
  assert.equal(g.streamed.length + g.tv().lines.length, 0);
  g.game.action(first, 'ink', { from: 0, ...LINE });
  g.game.action(first, 'ink', { from: 9, ...LINE });
  assert.deepEqual(g.streamed, [{ from: 0, c: color, w: 0, p: LINE.p }]);
  g.game.action(first, 'line', { turn: 0, line: LINE });
  g.game.action(first, 'line', { turn: 0, line: LINE });
  assert.deepEqual(g.tv().lines, [{ by: first.id, c: color, w: 0, p: LINE.p }]);
  assert.notEqual(g.artist(), first);
});

test('keeps an unfinished line when the time is up, and goes on without one', () => {
  const g = begin(4);
  g.everybody('ready');
  const first = g.artist();
  g.game.action(first, 'ink', { from: 0, ...LINE });
  g.game.action(first, 'ink', { from: 3, c: 0, w: 0, p: [300, 300] });
  mock.timers.tick(22_000);
  assert.deepEqual(g.tv().lines[0].p, [...LINE.p, 300, 300]);
  const second = g.artist();
  second.connected = false;
  g.game.presence(second);
  mock.timers.tick(8000);
  assert.equal(g.tv().lines.length, 1);
  assert.notEqual(g.artist(), second);
});

test('a caught fraud loses, unless the guess is right', () => {
  for (const right of [true, false]) {
    const g = begin(4);
    const [ally] = g.honest;
    g.everybody('ready');
    g.game.action(ally, 'mark', g.fraud.id);
    g.draw();
    // A tie, which is enough to catch the fraud.
    g.vote(g.players.map((p) => (p === g.fraud || p === g.honest[2] ? ally : g.fraud)));
    g.until('guess');
    const { options } = g.phone(g.fraud);
    const word = g.content[0].text;
    g.game.action(ally, 'guess', word);
    g.game.action(g.fraud, 'guess', right ? word : options.find((o: string) => o !== word));
    g.until('exhibit');
    const share = right ? 0 : POINTS.artist;
    assert.equal(g.gained(g.fraud), right ? POINTS.guessed : 0);
    assert.equal(g.gained(ally), share + POINTS.vote + POINTS.early);
    assert.equal(g.gained(g.honest[2]), share);
  }
});

test('a fraud who is not among the most accused escapes', () => {
  const g = begin(4);
  g.draw();
  const [a, b] = g.honest;
  g.vote(g.players.map((p) => (p === a ? g.fraud : p === b ? g.honest[2] : b)));
  g.until('exhibit');
  assert.equal(g.gained(g.fraud), POINTS.escaped);
  assert.equal(g.gained(a), POINTS.vote);
  assert.equal(g.gained(b), 0);
});

test('there are enough things, and all of them are different', () => {
  assert.ok(THINGS.length >= 240);
  assert.equal(new Set(THINGS.map((t) => t.id)).size, THINGS.length);
  for (const t of THINGS) assert.equal(new Set([t.text, ...t.alike, ...t.others]).size, 16, t.id);
});
