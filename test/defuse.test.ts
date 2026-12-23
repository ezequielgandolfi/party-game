import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import type { CodeTable, DefuseEnd, DefusePhone, ManualView, PanelView } from '../src/games/defuse/view.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { defuse } = await import('../src/games/defuse/server.ts');
const { KINDS, makeModule, maxParts } = await import('../src/games/defuse/modules.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

function wire(wires: string[], text: string): number {
  const place = /^Cut the (first|second|third|last) wire\.$/.exec(text)?.[1];
  if (place) return { first: 0, second: 1, third: 2, last: wires.length - 1 }[place]!;
  const [, end, colour] = /^Cut the (?:(first|last) )?(\w+) wire\.$/.exec(text)!;
  return end === 'last' ? wires.lastIndexOf(colour) : wires.indexOf(colour);
}

function isTrue(wires: string[], text: string) {
  const colour = /(red|blue|yellow|green|white|black)/.exec(text)?.[1];
  const count = wires.filter((w) => w === colour).length;
  if (text.startsWith('There is no ')) return count === 0;
  if (text.startsWith('There is exactly one ')) return count === 1;
  if (text.startsWith('There are two or more ')) return count >= 2;
  if (text.startsWith('The first wire')) return wires[0] === colour;
  if (text.startsWith('The last wire')) return wires[wires.length - 1] === colour;
  return text === 'None of these is true';
}

/** Every solution that people find who only see the bomb and read the manual. */
function solve(panel: PanelView, pages: ManualView[]): unknown[][] {
  const parts = <K extends ManualView['kind']>(kind: K) => pages.filter((p): p is ManualView & { kind: K } => p.kind === kind);
  switch (panel.kind) {
    case 'wires':
      return [[wire(panel.wires, parts('wires').flatMap((p) => p.rules).find((r) => isTrue(panel.wires, r.when))!.then)]];
    case 'pictures':
      return parts('pictures').flatMap((p) => p.columns).filter((c) => panel.pictures.every((x) => c.includes(x)))
        .map((c) => c.filter((x) => panel.pictures.includes(x)));
    case 'code': {
      const seen: Record<CodeTable['by'], string | undefined> = { label: panel.label, lamps: String(panel.lamps.filter(Boolean).length), sticker: panel.sticker };
      const tables = parts('code').flatMap((p) => p.tables).sort((a, b) => a.digit - b.digit);
      return [[tables.map((t) => t.rows.find((r) => r.value === seen[t.by])!.digit).join('')]];
    }
    case 'dial':
      return parts('dial').flatMap((p) => p.rows.filter((r) => r.picture === panel.picture).map((r) => [r.positions[p.lamps.indexOf(panel.lamp)]]));
    case 'colours': {
      const rows = parts('colours').flatMap((p) => p.tables).filter((t) => t.sign === panel.sign).flatMap((t) => t.rows);
      return [panel.sequence.map((c) => rows.find((r) => r.shown === c)!.press)];
    }
    case 'maze': {
      const [{ size, walls }] = parts('maze');
      const routes: string[][] = [];
      const walk = (at: number, seen: number[], path: string[]) => {
        if (at === panel.goal) return void routes.push(path);
        const go = (to: number, direction: string, blocked: boolean) => !blocked && !seen.includes(to) && walk(to, [...seen, to], [...path, direction]);
        if (at % size) go(at - 1, 'left', walls.right.includes(at - 1));
        if (at % size < size - 1) go(at + 1, 'right', walls.right.includes(at));
        if (at >= size) go(at - size, 'up', walls.below.includes(at - size));
        if (at < size * (size - 1)) go(at + size, 'down', walls.below.includes(at));
      };
      walk(panel.at, [panel.at], []);
      return routes;
    }
  }
}

test('the manual always leads to exactly one solution', () => {
  for (const kind of KINDS) {
    for (let i = 0; i < 600; i++) {
      const module = makeModule(kind, i % 2 === 0);
      const solutions = solve(module.panel(), module.manual(1 + (i % 4 > 1 ? maxParts(kind) - 1 : 0)));
      assert.equal(solutions.length, 1, kind);
      const outcomes = solutions[0].map((step) => module.act(step));
      assert.ok(outcomes.slice(0, -1).every((o) => o === 'ok') && outcomes[outcomes.length - 1] === 'solved', `${kind}: ${outcomes}`);
    }
  }
});

function armed(count: number) {
  const players = crew(count);
  const game = defuse.create(fakeContext(players).ctx, undefined);
  game.start();
  game.skip();
  game.skip();
  const phone = (i: number) => game.playerView(players[i]).data as DefusePhone;
  const defuser = players.findIndex((_, i) => phone(i).isDefuser);
  return { players, game, phone, defuser, experts: players.map((_, i) => i).filter((i) => i !== defuser) };
}

test('every expert has a page, and only the defuser sees the bomb', () => {
  for (let count = defuse.min; count <= defuse.max; count++) {
    const { phone, defuser, experts } = armed(count);
    assert.equal(phone(defuser).pages.length, 0);
    for (const i of experts) {
      assert.ok(phone(i).pages.length);
      assert.equal(phone(i).modules.length, 0);
    }
  }
});

test('a mistake costs ten seconds, and the third one explodes the bomb', () => {
  const { players, game, phone, defuser, experts } = armed(3);
  game.dev!('kind:wires');
  const pages = players.flatMap((_, i) => phone(i).pages).map((p) => p.manual).filter((m) => m.kind === 'wires');
  const id = phone(defuser).modules.findIndex((m) => m.panel.kind === 'wires');
  const [[right]] = solve(phone(defuser).modules[id].panel, pages);
  const wrong = { id, to: right === 0 ? 1 : 0 };
  const before = game.tvView().timer!.endsIn;
  game.action(players[experts[0]], 'use', wrong);
  assert.equal(phone(defuser).strikes, 0);
  game.action(players[defuser], 'use', wrong);
  assert.equal(phone(defuser).strikes, 1);
  assert.equal(game.tvView().timer!.endsIn, before - 10_000);
  game.action(players[defuser], 'use', wrong);
  game.action(players[defuser], 'use', wrong);
  assert.match(game.tvView().scene, /^boom/);
  game.dispose();
});

test('others take over from people who leave', () => {
  const { players, game, phone, defuser, experts } = armed(4);
  const pages = () => players.flatMap((p, i) => (p.connected ? phone(i).pages.map((x) => x.id) : [])).sort();
  const all = pages();
  players[experts[0]].connected = false;
  game.presence(players[experts[0]]);
  assert.deepEqual(pages(), all);
  players[defuser].connected = false;
  game.presence(players[defuser]);
  const next = players.findIndex((_, i) => phone(i).isDefuser);
  assert.ok(players[next].connected);
  assert.deepEqual(pages(), all);
  game.dispose();
});

test('the campaign can be won, and three explosions lose it', () => {
  const { game } = armed(3);
  for (let i = 0; i < 5; i++) {
    game.dev!('safe');
    game.skip();
    if (i < 4) game.skip();
  }
  assert.deepEqual(game.tvView().data, { won: true, stars: 3, defused: 5, levels: 5 } satisfies DefuseEnd);

  const lost = armed(3).game;
  for (let i = 0; i < 3; i++) {
    lost.dev!('boom');
    lost.skip();
    if (i < 2) lost.skip();
  }
  assert.deepEqual(lost.tvView().data, { won: false, stars: 0, defused: 0, levels: 5 } satisfies DefuseEnd);
});

test('it ends with any number of players', () => endsAtEverySize(defuse));
