import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mock, test } from 'node:test';
import { LINES } from '../src/narration/lines.ts';
import { Narrator } from '../src/server/narrator.ts';
import type { Job } from '../src/server/voice/recorder.ts';
import { textKey } from '../src/server/voice/files.ts';
import { VoiceStudio } from '../src/server/voice/studio.ts';
import { DEFAULT_VOICE } from '../src/shared/voice.ts';

const settled = () => new Promise((r) => setTimeout(r, 5));

function begin(data = mkdtempSync(join(tmpdir(), 'party-')), workers = 1) {
  const jobs: string[] = [];
  const pending: (() => void)[] = [];
  const recorder = {
    record: ({ text, settings }: Job) => {
      jobs.push(`${settings.voice} ${text}`);
      return new Promise<{ file: string; ms: number } | undefined>((resolve, reject) => {
        pending.push(() => {
          if (text === 'crash') reject(new Error('crash'));
          else resolve(text === 'bad' ? undefined : { file: `${textKey(text)}-9.mp3`, ms: 9 });
        });
      });
    },
    stop() {},
  };
  const studio = new VoiceStudio({ data, bundled: data, recorders: Array.from({ length: workers }, () => ({ ...recorder })), general: ['g1', 'g2'], background: ['b1', 'b2'] });
  const finish = async (count: number) => {
    for (let i = 0; i < count; i++) {
      pending.shift()!();
      await settled();
    }
  };
  return { studio, jobs, finish, data };
}

test('records urgent lines first, and skips the ones that cannot be recorded', async () => {
  const { studio, jobs, finish } = begin();
  let pinned = ['bad', 'p1'];
  studio.pinned = () => pinned;
  studio.wake();
  await finish(2);
  pinned = ['p2'];
  await finish(1);
  assert.deepEqual(jobs, ['bm_lewis bad', 'bm_lewis p1', 'bm_lewis g1', 'bm_lewis p2']);
  await finish(4);
  assert.equal(studio.view().state, 'ready');
  studio.stop();
});

test('several record at once, but only after the first recording worked, and fewer during a game', async () => {
  const { studio, jobs, finish } = begin(undefined, 4);
  let playing = false;
  studio.playing = () => playing;
  studio.pinned = () => ['p1', 'p2', 'p3', 'p4'];
  studio.wake();
  assert.equal(jobs.length, 1);
  await finish(1);
  assert.equal(jobs.length, 5);
  playing = true;
  await finish(2);
  assert.equal(jobs.length, 5, 'two of them stop');
  await finish(1);
  assert.equal(jobs.length, 6);
  playing = false;
  studio.wake();
  await finish(4);
  assert.equal(studio.view().state, 'ready');
  assert.equal(new Set(jobs).size, jobs.length, 'nothing is recorded twice');
  studio.stop();
});

test('a name at the end of a sentence follows without a pause', () => {
  const { studio } = begin();
  studio.clip = () => ({ url: 'x', ms: 1000 });
  const ms = (...texts: string[]) => new Narrator(studio).clips(texts.map((text) => ({ text }))).map((c) => c.ms);
  assert.deepEqual(ms('Ana.', 'I will call you', 'Sir Onion.'), [1000, 750, 1000]);
  assert.deepEqual(ms('Who did it?', 'It was', 'Ana.', 'And'), [1000, 750, 1000, 1000]);
});

test('a new voice waits for its main lines and for the game to end, and survives a restart', async () => {
  const { studio, jobs, finish, data } = begin();
  let playing = true;
  studio.playing = () => playing;
  studio.wake();
  await finish(4);
  studio.change({ ...DEFAULT_VOICE, voice: 'am_onyx' });
  await finish(2);
  const old = studio.clip('g1')!.url;
  assert.ok(studio.view().switching);
  assert.ok(begin(data).studio.view().switching, 'a restart remembers the change');
  playing = false;
  studio.wake();
  assert.notEqual(studio.clip('g1')!.url, old);
  assert.deepEqual(jobs.slice(4), ['am_onyx g1', 'am_onyx g2', 'am_onyx b1']);
  studio.stop();
});

test('waiting for lines ends when they are ready, late, or impossible', async () => {
  const { studio, finish } = begin();
  studio.pinned = () => ['p1'];
  let ready = false;
  const waiting = studio.whenReady(['p1'], 60_000).then(() => (ready = true));
  await settled();
  assert.equal(ready, false);
  await finish(1);
  await waiting;
  await studio.whenReady(['b2'], 10);

  studio.pinned = () => ['crash'];
  await finish(1);
  const broken = studio.whenReady(['crash'], 60_000);
  await finish(1);
  await broken;
  assert.equal(studio.view().state, 'failed');
  studio.stop();
});

test('Norbert says every line of a kind before repeating one, and never the same one twice in a row', () => {
  const narrator = new Narrator(begin().studio);
  const count = LINES.shipDamage.length;
  const said = Array.from({ length: count * 3 }, () => narrator.clips(['shipDamage'])[0].text);
  assert.equal(new Set(said.slice(0, count)).size, count);
  assert.ok(said.every((text, i) => text !== said[i - 1]));
});

test('Norbert does not repeat the only recorded line, and remembers what he said after a restart', () => {
  const { studio, data } = begin();
  const [only] = LINES.shipDamage;
  const recorded = { url: 'x', ms: 9 };
  studio.clip = (text) => (text === only ? recorded : undefined);
  const narrator = new Narrator(studio, join(data, 'said.json'));
  const say = (n: Narrator) => n.clips(['shipDamage'])[0].text;
  mock.timers.enable({ apis: ['setTimeout'] });
  assert.equal(say(narrator), only);
  const said = [only, say(narrator), say(narrator)];
  assert.equal(new Set(said).size, 3);
  mock.timers.tick(5000);
  mock.timers.reset();
  assert.ok(!said.includes(say(new Narrator(studio, join(data, 'said.json')))));
});

test('some lines say the name first', () => {
  const narrator = new Narrator(begin().studio);
  const first = LINES.bluffLiar.find((text) => text.startsWith('{name} '))!.replace('{name} ', '');
  const said = Array.from({ length: LINES.bluffLiar.length }, () => narrator.clips(['bluffTruth', 'bluffLiar', { text: 'Ana.' }]).map((c) => c.text));
  assert.ok(said.some((texts) => texts[1] === 'Ana.' && texts[2] === first));
  assert.ok(said.some((texts) => texts[2] === 'Ana.'));
  assert.ok(said.flat().every((text) => !text.includes('{name}')));
});

test('Norbert has several ways to say everything', () => {
  for (const [kind, lines] of Object.entries(LINES)) {
    assert.ok(lines.length >= 6, `${kind} has only ${lines.length}`);
    assert.equal(new Set(lines).size, lines.length, `${kind} repeats a line`);
  }
});
