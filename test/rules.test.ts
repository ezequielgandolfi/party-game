import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { WebSocket } from 'ws';
import type { GameDefinition } from '../src/server/game.ts';
import type { Narrator } from '../src/server/narrator.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { Room } = await import('../src/server/room.ts');

class Screen extends EventEmitter {
  OPEN = 1;
  readyState = 1;
  got: any[] = [];
  send = (raw: string) => void this.got.push(JSON.parse(raw));
  close = () => void this.emit('close');
  act = (a: string, v?: unknown) => void this.emit('message', JSON.stringify({ t: 'act', a, v }));
  get state() {
    return this.got.filter((m) => m.t === 'state').pop();
  }
  get scrolled() {
    return this.got.filter((m) => m.t === 'stream').map((m) => m.data);
  }
}

function lobby() {
  const narrator = { clips: () => [], whenReady: () => new Promise(() => {}), studio: { wake() {} } } as unknown as Narrator;
  const games = ['dice', 'ship'].map((id) => ({ id, name: id, tagline: '', min: 2, max: 8, tags: [] })) as unknown as GameDefinition[];
  const room = new Room({ code: 'ABCD', joinUrl: '', qr: '', games, narrator, version: '1', update: () => undefined });
  const [tv, lead, other] = [new Screen(), new Screen(), new Screen()];
  room.addTv(tv as unknown as WebSocket, false);
  room.join(lead as unknown as WebSocket, 'Ana', undefined);
  room.join(other as unknown as WebSocket, 'Ben', undefined);
  return { tv, lead, other };
}

test('only the lead player opens, scrolls and closes the rules', () => {
  const { tv, lead, other } = lobby();
  other.act('room:rules', true);
  lead.act('room:scroll', 1);
  assert.equal(tv.state.rules, false);
  lead.act('room:rules', true);
  assert.equal(tv.state.rules, true);
  other.act('room:scroll', 1);
  lead.act('room:scroll', 1);
  lead.act('room:scroll', 5);
  lead.act('room:scroll', -1);
  assert.deepEqual(tv.scrolled, [1, -1]);
  lead.act('room:rules', false);
  assert.equal(tv.state.rules, false);
});

test('the rules close when another game is picked, and when it starts', () => {
  const { tv, lead } = lobby();
  lead.act('room:rules', true);
  lead.act('room:browse', 1);
  assert.equal(tv.state.rules, false);
  lead.act('room:rules', true);
  lead.act('room:start', 'ship');
  assert.equal(tv.state.starting, 'ship');
  assert.equal(tv.state.rules, false);
});

test('the rules never cover the lobby when nobody can close them', () => {
  const { tv, lead, other } = lobby();
  lead.act('room:rules', true);
  lead.close();
  assert.equal(tv.state.rules, true);
  other.close();
  assert.equal(tv.state.rules, false);
});

test('only the lead player jumps to a game, and only to one that exists', () => {
  const { tv, lead, other } = lobby();
  other.act('room:pick', 'ship');
  lead.act('room:pick', 'chess');
  assert.equal(tv.state.pick, 'dice');
  lead.act('room:pick', 'ship');
  assert.equal(tv.state.pick, 'ship');
});
