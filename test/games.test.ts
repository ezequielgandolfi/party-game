import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { endsAtEverySize } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { agents } = await import('../src/games/agents/server.ts');
const { brain } = await import('../src/games/brain/server.ts');
const { doodle } = await import('../src/games/doodle/server.ts');
const { monster } = await import('../src/games/monster/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

for (const definition of [brain, doodle, agents, monster]) {
  test(`${definition.name} ends at every size, whether people play or not`, () => endsAtEverySize(definition));
}
