/**
 * Records Norbert's lines as MP3 with Kokoro, a free text-to-speech model that runs on this computer.
 * Only new or changed lines are recorded. Downloads the model (about 90 MB) the first time.
 */
import { fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KokoroTTS } from 'kokoro-js';
import { BLANK, FACTS } from '../../src/games/bluff/facts.ts';
import { mp3 } from '../../scripts/audio-files.ts';
import { LINES, NICKNAMES } from '../../src/narration/lines.ts';

const VOICE = process.env.VOICE ?? 'bm_lewis';
const SPEED = Number(process.env.SPEED ?? 1);
/** Below 1 the voice gets deeper and slower. */
const PITCH = 0.94;
/** [delay in seconds, volume]: very short echoes make it sound like it comes out of a tin box. */
const ECHOES = [[0.009, 0.35], [0.017, 0.22]];
const LOUDNESS = 0.14;
const PAUSE_SECONDS = 0.25;
const EFFECT_VERSION = 1;

function robotize(input: Float32Array, rate: number): Float32Array {
  const loud = (v: number) => Math.abs(v) > 0.006;
  const first = Math.max(0, input.findIndex(loud) - rate * 0.02);
  const voice = input.subarray(first, input.findLastIndex(loud) + rate * 0.05);

  const out = new Float32Array(Math.round(voice.length / PITCH + PAUSE_SECONDS * rate));
  const sample = (i: number) => {
    const at = i * PITCH;
    const whole = Math.floor(at);
    const [a, b] = [voice[whole] ?? 0, voice[whole + 1] ?? 0];
    return a + (b - a) * (at - whole);
  };
  for (let i = 0; i < out.length; i++) {
    out[i] = sample(i);
    for (const [delay, volume] of ECHOES) out[i] += sample(i - Math.round(delay * rate)) * volume;
  }
  const spoken = out.filter(loud);
  const rms = Math.sqrt(spoken.reduce((sum, v) => sum + v * v, 0) / Math.max(1, spoken.length));
  // tanh rounds off the peaks that the volume boost would otherwise clip.
  return out.map((v) => Math.tanh((v * LOUDNESS) / rms));
}

const OUT = 'public/audio/voice';
const MANIFEST = join(OUT, 'manifest.json');
/** Each worker keeps about four CPU cores busy. */
const WORKERS = 2;
type Entry = { file: string; ms: number; hash: string };
type Job = { id: string; text: string; hash: string };

async function work() {
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });
  process.on('message', async ({ id, text, hash }: Job) => {
    const speech = await tts.generate(text, { voice: VOICE as 'bm_lewis', speed: SPEED });
    const samples = robotize(speech.audio, speech.sampling_rate);
    writeFileSync(join(OUT, `${id}.mp3`), mp3(samples, speech.sampling_rate, 64));
    const entry: Entry = { file: `${id}.mp3`, hash, ms: Math.round((samples.length / speech.sampling_rate) * 1000) };
    process.send!({ id, entry });
  });
  process.send!({});
}

async function main() {
  const wanted = new Map<string, string>();
  for (const [key, variants] of Object.entries(LINES)) variants.forEach((text, i) => wanted.set(`${key}-${i}`, text));
  NICKNAMES.forEach((nick, i) => wanted.set(`nick-${i}`, `${nick}.`));
  for (const fact of FACTS) wanted.set(`fact-${fact.id}`, fact.text.replace(BLANK, '... blank ...'));

  mkdirSync(OUT, { recursive: true });
  const old: Record<string, Entry> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
  const manifest: Record<string, Entry> = {};
  const jobs: Job[] = [];
  for (const [id, text] of wanted) {
    const hash = createHash('sha1').update([VOICE, SPEED, EFFECT_VERSION, text].join('|')).digest('hex').slice(0, 10);
    if (old[id]?.hash === hash && existsSync(join(OUT, `${id}.mp3`))) manifest[id] = old[id];
    else jobs.push({ id, text, hash });
  }
  // Saved after every line, so an interrupted run continues where it stopped.
  const save = () => writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
  const total = jobs.length;
  let done = 0;

  const runWorker = () =>
    new Promise<void>((resolve, reject) => {
      const child = fork(fileURLToPath(import.meta.url), ['worker']);
      child.on('message', ({ id, entry }: { id?: string; entry?: Entry }) => {
        if (id && entry) {
          manifest[id] = entry;
          save();
          if (++done % 20 === 0) console.log(`${done} of ${total} recorded`);
        }
        const next = jobs.shift();
        if (next) child.send(next);
        else child.kill();
      });
      child.on('exit', (code) => (code ? reject(new Error(`A recording worker failed with code ${code}`)) : resolve()));
    });
  await Promise.all(Array.from({ length: Math.min(WORKERS, total) }, runWorker));

  for (const file of readdirSync(OUT)) {
    if (file.endsWith('.mp3') && !wanted.has(file.slice(0, -4))) rmSync(join(OUT, file));
  }
  save();
  console.log(`${total} recorded, ${wanted.size - total} unchanged`);
}

await (process.argv[2] === 'worker' ? work() : main());
