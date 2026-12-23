import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import type { GameDefinition } from '../src/server/game.ts';
import { crew, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { agents } = await import('../src/games/agents/server.ts');
const { brain } = await import('../src/games/brain/server.ts');
const { doodle } = await import('../src/games/doodle/server.ts');
const { monster } = await import('../src/games/monster/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

/** Plays with virtual players only, and returns the scenes that the TV showed. */
function playThrough(definition: GameDefinition, count: number, idle: boolean, juniors: number) {
  const players = crew(count);
  players.slice(0, juniors).forEach((p) => (p.junior = true));
  const { ctx } = fakeContext(players, 6000);
  const game = definition.create(ctx, definition.prepare!().content);
  const scenes = new Set<string>();
  game.start();
  for (let second = 0; second < 7200; second++) {
    const { scene } = game.tvView();
    scenes.add(scene.split('-')[0]);
    if (scene === 'final') {
      game.dispose();
      return scenes;
    }
    JSON.stringify([game.tvView(), ...players.map((p) => game.playerView(p)), game.devActions(), game.shouts?.()]);
    if (!idle) for (const p of players) game.autoplay(p);
    mock.timers.tick(1000);
  }
  assert.fail(`${definition.id} never ended with ${count} players`);
}

for (const definition of [brain, doodle, agents, monster]) {
  test(`${definition.name} ends at every size, whether people play or not`, () => {
    for (let count = definition.min; count <= definition.max; count++) {
      for (const juniors of [0, 1, count]) playThrough(definition, count, false, juniors);
    }
    playThrough(definition, definition.min, true, 0);
  });
}
