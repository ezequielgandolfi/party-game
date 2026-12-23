import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { LINES } from '../src/narration/lines.ts';
import { Narrator } from '../src/server/narrator.ts';
import type { Job } from '../src/server/voice/recorder.ts';
import { textKey } from '../src/server/voice/files.ts';
import { VoiceStudio } from '../src/server/voice/studio.ts';
import { DEFAULT_VOICE } from '../src/shared/voice.ts';

const settled = () => new Promise((r) => setTimeout(r, 5));

function begin(data = mkdtempSync(join(tmpdir(), 'party-'))) {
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
  const studio = new VoiceStudio({ data, bundled: data, recorder, general: ['g1', 'g2'], background: ['b1', 'b2'] });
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
