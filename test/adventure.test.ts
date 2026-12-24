import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { adventure } = await import('../src/games/adventure/server.ts');
const { SETTINGS, STORIES } = await import('../src/games/adventure/scenes.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

test('it ends at every size, whether people play or not', () => endsAtEverySize(adventure));

test('every chapter has its own id, three choices that differ, and one of them does no harm', () => {
  assert.equal(new Set(STORIES.map((s) => s.id)).size, STORIES.length);
  for (const { id, options, text } of STORIES) {
    const plain = options.filter((o) => !o.needs);
    assert.equal(plain.length, 3, id);
    assert.ok(plain.some(({ effect: { h = 0, c = 0 } }) => h >= 0 && c >= 0), id);
    assert.ok(options.every((o) => o.label.length <= 34 && o.outcome.length <= 130), id);
    assert.ok(text.length <= 190, id);
    for (const o of options.filter((one) => one.needs)) assert.ok((o.effect.h ?? 0) + (o.effect.c ?? 0) > 0, id);
  }
});

test('Norbert has recorded everything that he may read', () => {
  const { content, lines } = adventure.prepare!();
  for (const s of content.stories) for (const text of [s.text, ...s.options.map((o: any) => o.outcome)]) assert.ok(lines.includes(text) && adventure.lines!.includes(text));
});

const story = (options: object[]) => ({ id: 'x', text: 'What now?', art: ['door'], options: options.map((o, i) => ({ label: `${i}`, outcome: `It was ${i}.`, effect: {}, ...o })) });
function play(count: number, ...stories: object[]) {
  const players = crew(count);
  const game = adventure.create(fakeContext(players).ctx, { setting: SETTINGS[0], opening: 'Once.', stories: stories as any[], item: 'rope' }) as any;
  game.start();
  game.skip();
  game.skip();
  const vote = (i: number, label: string) => game.action(players[i], 'vote', game.options.findIndex((o: any) => o.label === label));
  return { game, players, vote, tv: () => game.tvView().data };
}

test('most votes decide, good ideas and warnings give points', () => {
  const { game, players, vote, tv } = play(3, story([{ effect: { c: 4 } }, { effect: { h: -1 } }]), story([{ effect: { c: 1 } }, { effect: { h: -1 } }]));
  vote(0, '1');
  vote(1, '1');
  vote(2, '0');
  assert.deepEqual([tv().hearts, tv().coins], [2, 0]);
  assert.deepEqual(players.map((p) => game.board.of(p)), [0, 0, 20]);
  game.dispose();
});

test('a golden choice needs its item, and uses it up', () => {
  const gold = story([{}, { needs: 'key', effect: { c: 5 } }, { needs: 'rope', effect: { c: 6 } }]);
  const { game, vote, tv } = play(1, gold, gold);
  assert.deepEqual(tv().options.map((o: any) => o.needs), [undefined, 'rope']);
  vote(0, '2');
  assert.deepEqual([tv().coins, tv().items], [6, []]);
  mock.timers.tick(10_000);
  assert.equal(tv().options.length, 1);
  game.dispose();
});

test('without hearts the story is over at once', () => {
  const { game, vote, tv } = play(1, story([{ effect: { h: -3 } }]), story([{}]));
  vote(0, '0');
  mock.timers.tick(5000);
  assert.deepEqual([tv().stage, tv().alive, tv().step], ['end', false, 1]);
  game.dispose();
});
