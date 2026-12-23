import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, mock, test } from 'node:test';
import { QUESTIONS } from '../src/games/alibi/content.ts';
import { crew, endsAtEverySize, fakeContext } from './helpers.ts';

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'party-'));
const { alibi } = await import('../src/games/alibi/server.ts');

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});

const wait = (seconds: number) => { for (let i = 0; i < seconds; i++) mock.timers.tick(1000); };

test('ends at every size, whether people play or not', () => endsAtEverySize(alibi));

test('compares the answers, and the detective who asked gets the points for a contradiction', () => {
  const players = crew(3);
  const { ctx } = fakeContext(players);
  const game = alibi.create(ctx, alibi.prepare!().content);
  const data = () => game.tvView().data as any;
  const phone = (p: any) => game.playerView(p).data as any;
  game.start();
  game.skip();
  const suspects = data().suspects.map((id: string) => players.find((p) => p.id === id)!);
  const detective = players.find((p) => !suspects.includes(p))!;
  assert.deepEqual(phone(suspects[0]).options, []);
  game.action(detective, 'questions', phone(detective).options.slice(0, 4).map((q: any) => q.id));
  assert.equal(data().stage, 'plot', 'a quick detective does not shorten the planning');
  game.action(suspects[0], 'ready', undefined);

  const answer = (a: string, b: string) => {
    game.action(suspects[0], 'answer', a);
    assert.equal(data().asked.at(-1).answers, undefined);
    game.action(suspects[1], 'answer', b);
  };
  answer('A pizza!', 'pizza');
  wait(2);
  assert.equal(data().asked[0].same, true, 'nobody has to compare what is obviously the same');
  wait(3);
  answer('Rain', 'It was raining');
  game.action(suspects[0], 'same', true);
  assert.equal(data().stage, 'compare');
  game.action(detective, 'same', true);
  wait(3);
  answer('Bob', 'A goose');
  game.action(detective, 'same', false);
  wait(3);
  game.action(suspects[0], 'answer', 'Six');
  wait(43);
  assert.equal(data().asked[3].same, false, 'no answer is not an alibi');
  wait(3);
  assert.equal(data().stage, 'verdict');
  assert.equal(data().innocent, false, 'half is not enough');
  const score = (p: any) => data().scores.find((s: any) => s.id === p.id).score;
  assert.deepEqual([...suspects, detective].map(score), [600, 600, 1100]);
  game.dispose();
});

test('has enough different questions', () => {
  assert.ok(QUESTIONS.length >= 200);
  assert.equal(new Set(QUESTIONS.map((q) => q.text)).size, QUESTIONS.length);
});
