import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import type { VoiceSettings } from '../../shared/voice.ts';

/** Raise it when the sound effect changes, so everything is processed again. */
const EFFECT_VERSION = 2;

const hash = (...parts: unknown[]) => createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 12);

const keys = new Map<string, string>();
/** Remembered, because the studio looks up all the lines after every recording. */
export function textKey(text: string) {
  let key = keys.get(text);
  if (!key) keys.set(text, (key = hash(text)));
  return key;
}
export const clipFolder = (s: VoiceSettings) => hash(EFFECT_VERSION, s.voice, s.speed, s.pitch, s.robot);
/** Pitch and robot effect are added later, so changing only those doesn't need the speech model again. */
export const speechFolder = (s: VoiceSettings) => `${s.voice}-${s.speed}`;

/** Clips are called `<text key>-<ms>.mp3`, so the folder is its own index. */
export function readClips(folder: string): Map<string, { file: string; ms: number }> {
  const clips = new Map<string, { file: string; ms: number }>();
  let files: string[] = [];
  try {
    files = readdirSync(folder);
  } catch {
    // Nothing recorded yet.
  }
  for (const file of files) {
    const match = /^([0-9a-f]+)-(\d+)\.mp3$/.exec(file);
    if (match) clips.set(match[1], { file, ms: Number(match[2]) });
  }
  return clips;
}
