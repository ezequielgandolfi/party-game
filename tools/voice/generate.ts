/** Records the lines that come with the game, in Norbert's original voice. The server records everything else. */
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundledLines } from '../../src/server/narrator.ts';
import { clipFolder, readClips, textKey } from '../../src/server/voice/files.ts';
import { openRecorder } from '../../src/server/voice/recorder.ts';
import { DEFAULT_VOICE } from '../../src/shared/voice.ts';

const OUT = 'public/audio/voice';
const wanted = new Map(bundledLines().map((text) => [textKey(text), text]));
const old = readClips(OUT);
for (const [key, { file }] of old) if (!wanted.has(key)) rmSync(join(OUT, file));

const missing = [...wanted].filter(([key]) => !old.has(key)).map(([, text]) => text);
if (missing.length) {
  const folder = mkdtempSync(join(tmpdir(), 'party-voice-'));
  const [clips, speech] = [join(folder, 'clips'), join(folder, 'speech')];
  const record = await openRecorder({ tools: 'tools/voice', model: 'data/voice/model', clips, speech, threads: 4 });
  for (const text of missing) await record({ text, settings: DEFAULT_VOICE });
  cpSync(join(clips, clipFolder(DEFAULT_VOICE)), OUT, { recursive: true });
  rmSync(folder, { recursive: true });
}
console.log(`${missing.length} recorded, ${wanted.size - missing.length} unchanged`);
