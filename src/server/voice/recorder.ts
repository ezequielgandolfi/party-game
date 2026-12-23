import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { mp3 } from '../../../scripts/audio-files.ts';
import type { VoiceSettings } from '../../shared/voice.ts';
import { clipFolder, speechFolder, textKey } from './files.ts';

export interface Job {
  text: string;
  settings: VoiceSettings;
}

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const RATE = 24_000;
const PAUSE_SECONDS = 0.25;
const LOUDNESS = 0.14;
/** [delay in seconds, volume]: very short echoes make it sound like it comes out of a tin box. */
const ECHOES = [[0.009, 0.35], [0.017, 0.22]];

function robotize(input: Float32Array, { pitch, robot }: VoiceSettings): Float32Array {
  const loud = (v: number) => Math.abs(v) > 0.006;
  if (!input.some(loud)) return new Float32Array(Math.round(PAUSE_SECONDS * RATE));
  const first = Math.max(0, input.findIndex(loud) - RATE * 0.02);
  const voice = input.subarray(first, input.findLastIndex(loud) + RATE * 0.05);

  const out = new Float32Array(Math.round(voice.length / pitch + PAUSE_SECONDS * RATE));
  const sample = (i: number) => {
    const at = i * pitch;
    const whole = Math.floor(at);
    const [a, b] = [voice[whole] ?? 0, voice[whole + 1] ?? 0];
    return a + (b - a) * (at - whole);
  };
  for (let i = 0; i < out.length; i++) {
    out[i] = sample(i);
    for (const [delay, volume] of ECHOES) out[i] += sample(i - Math.round(delay * RATE)) * volume * robot;
  }
  const spoken = out.filter(loud);
  const rms = Math.sqrt(spoken.reduce((sum, v) => sum + v * v, 0) / Math.max(1, spoken.length));
  // tanh rounds off the peaks that the volume boost would otherwise clip.
  return out.map((v) => Math.tanh((v * LOUDNESS) / rms));
}

/** Renaming at the end means an interrupted write never leaves half a file behind. */
function save(folder: string, name: string, data: Uint8Array) {
  mkdirSync(folder, { recursive: true });
  const temporary = join(folder, `${name}.part`);
  writeFileSync(temporary, data);
  renameSync(temporary, join(folder, name));
}

interface RecorderOptions {
  /** Folder whose node_modules has kokoro-js. */
  tools: string;
  model: string;
  /** Gets a folder of MP3s for each voice. */
  clips: string;
  /** Gets the voice before the effects. */
  speech: string;
  threads: number;
}

/** Kokoro is a free text-to-speech model that runs on this computer. Downloads it (about 90 MB) the first time. */
export async function openRecorder(options: RecorderOptions) {
  const load = createRequire(join(resolve(options.tools), 'package.json'));
  const { env, AutoTokenizer, StyleTextToSpeech2Model } = load('@huggingface/transformers');
  const { KokoroTTS } = load('kokoro-js');
  env.cacheDir = resolve(options.model);
  const model = await StyleTextToSpeech2Model.from_pretrained(MODEL, {
    dtype: 'q8',
    device: 'cpu',
    session_options: { intraOpNumThreads: options.threads, interOpNumThreads: 1 },
  });
  const tts = new KokoroTTS(model, await AutoTokenizer.from_pretrained(MODEL));

  return async ({ text, settings }: Job) => {
    const folder = join(options.speech, speechFolder(settings));
    const name = `${textKey(text)}.raw`;
    if (!existsSync(join(folder, name))) {
      const { audio } = await tts.generate(text, { voice: settings.voice, speed: settings.speed });
      save(folder, name, new Uint8Array(Int16Array.from(audio as Float32Array, (v) => Math.max(-1, Math.min(1, v)) * 32767).buffer));
    }
    const raw = Uint8Array.from(readFileSync(join(folder, name)));
    const samples = robotize(Float32Array.from(new Int16Array(raw.buffer), (v) => v / 32767), settings);
    const clip = { file: '', ms: Math.round((samples.length / RATE) * 1000) };
    clip.file = `${textKey(text)}-${clip.ms}.mp3`;
    save(join(options.clips, clipFolder(settings)), clip.file, mp3(samples, RATE, 64));
    return clip;
  };
}
