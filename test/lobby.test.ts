import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock, test } from 'node:test';
import type { WebSocket } from 'ws';
import { drawn } from '../src/client/lib/avatar.ts';
import { LINES, NICKNAMES } from '../src/narration/lines.ts';
import type { GameDefinition } from '../src/server/game.ts';
import type { Narrator, Part } from '../src/server/narrator.ts';
import { LOOK_COUNT } from '../src/shared/protocol.ts';
import { Screen } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { Room } = await import('../src/server/room.ts');

const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

/** Two players in the lobby, already welcomed, and everything that Norbert has said. */
async function lobby() {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const said: Part[] = [];
  const clips = (parts: Part[]) => {
    said.push(...parts);
    return parts.length ? [{ text: 'x', ms: 3000 }] : [];
  };
  const narrator = { clips, whenReady: async () => {}, studio: { wake() {} } } as unknown as Narrator;
  const games = [{ id: 'dice', name: 'dice', tagline: '', min: 2, max: 8, minutes: 10, tags: [] }] as unknown as GameDefinition[];
  const room = new Room({ code: 'ABCD', joinUrl: '', qr: '', games, narrator, version: '1', update: () => undefined });
  const [tv, ana, ben] = [new Screen(), new Screen(), new Screen()];
  room.addTv(tv as unknown as WebSocket, false);
  room.join(ana as unknown as WebSocket, 'Ana', undefined);
  room.join(ben as unknown as WebSocket, 'Ben', undefined);
  for (let i = 0; i < 20; i++) {
    await settle();
    mock.timers.tick(1000);
  }
  said.length = 0;
  return { tv, ana, ben, said };
}
const errors = (screen: Screen) => screen.got.filter((m) => m.t === 'error').map((m) => m.message);

test('every avatar has a drawing', () => assert.equal(drawn, LOOK_COUNT));

test('has enough different nicknames', () => {
  assert.ok(NICKNAMES.length >= 50);
  assert.equal(new Set(NICKNAMES).size, NICKNAMES.length);
});

test('players change their name, and Norbert makes a remark instead of welcoming them again', async () => {
  const { tv, ana, ben, said } = await lobby();
  const { nick } = ana.state.me;
  ana.act('room:name', '  Anna   Banana Split ');
  await settle();
  assert.equal(ana.state.me.name, 'Anna Banana');
  assert.equal(ana.state.me.nick, nick);
  assert.equal(tv.state.players[0].name, 'Anna Banana');
  assert.ok(said.includes('renamed') && !said.includes('welcome'));
  ben.act('room:name', 'anna banana');
  ben.act('room:name', ' ');
  assert.equal(ben.state.me.name, 'Ben');
  assert.equal(errors(ben).length, 2);
});

test('Norbert tells jokes only while nobody does anything, and then gives up', async () => {
  const { tv, ana, said } = await lobby();
  const jokes = () => said.filter((part) => part === 'lobbyJoke').length;
  for (let i = 0; i < 6; i++) {
    mock.timers.tick(15_000);
    ana.act('room:look', i);
  }
  assert.equal(jokes(), 0);
  for (let i = 0; i < 50; i++) mock.timers.tick(1000);
  assert.equal(jokes(), 1);
  ana.act('room:rules', true);
  for (let i = 0; i < 300; i++) mock.timers.tick(1000);
  assert.equal(jokes(), 1, 'he does not talk while people read the rules');
  ana.act('room:rules', false);
  for (let i = 0; i < 7200; i++) mock.timers.tick(1000);
  assert.equal(jokes(), 16);
  assert.equal(tv.state.game, 'lobby');
  assert.ok(LINES.lobbyJoke.length >= 50);
});
