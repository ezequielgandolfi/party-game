import type { Clip, Music, Sfx } from '../../shared/protocol.ts';
import { versioned } from '../lib/version.ts';

const MUSIC_VOLUME = 0.32;
const DUCKED_VOLUME = 0.09;

const AudioCtx: typeof AudioContext = window.AudioContext ?? (window as any).webkitAudioContext;
// Larger buffers: the default low-latency output sounds bad on weak TV devices such as a Chromecast.
const ctx = new AudioCtx({ latencyHint: 'playback' });
const musicGain = ctx.createGain();
musicGain.gain.value = MUSIC_VOLUME;
musicGain.connect(ctx.destination);
const sfxGain = ctx.createGain();
sfxGain.gain.value = 0.6;
sfxGain.connect(ctx.destination);

const buffers = new Map<string, Promise<AudioBuffer | undefined>>();

function load(url: string) {
  let buffer = buffers.get(url);
  if (!buffer) {
    buffer = fetch(versioned(url))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => new Promise<AudioBuffer>((ok, fail) => ctx.decodeAudioData(data, ok, fail)))
      .catch((err) => {
        console.warn('Sound unavailable', url, err);
        buffers.delete(url);
        return undefined;
      });
    buffers.set(url, buffer);
  }
  return buffer;
}

export const unlocked = () => ctx.state === 'running';
export const unlock = () => ctx.resume();

let held = false;
let waking = false;
/** Whether a sound that starts now will be heard. A context that is about to run again keeps it until then. */
const audible = () => !held && (waking || unlocked());

/** Stops all sound where it is, or goes on from there. */
export function hold(on: boolean) {
  if (on === held) return;
  held = on;
  waking = !on;
  if (on) void ctx.suspend();
  else void ctx.resume().then(() => (waking = false));
}

const EFFECTS: Sfx[] = [
  'join', 'leave', 'tick', 'tock', 'timeup', 'submit', 'whoosh', 'pop', 'drumroll', 'stamp', 'truth',
  'fanfare', 'fall', 'piano', 'start', 'good', 'damage', 'alarm', 'boom', 'warp', 'levelup',
  'roar', 'chomp', 'ghost', 'coin', 'door', 'card', 'rattle', 'shutter', 'beep', 'baa', 'ding',
  'paper', 'lift', 'overload', 'organ', 'chop', 'clang', 'trombone', 'applause', 'boo', 'tram', 'crash',
  'slime', 'whistle', 'punch', 'robot', 'dice', 'stomp', 'splash',
  'creak', 'sniff', 'leak', 'storm', 'scream', 'lock',
  'till', 'hammer', 'latch', 'bang', 'click',
  'pencil', 'crumple', 'sewing',
  'howl', 'church', 'heartbeat', 'rooster', 'siren',
  'boing', 'buzzing', 'sizzle', 'zap',
  'skid', 'putt', 'cup', 'static', 'build',
  'nibble', 'slurp', 'meow', 'hiss',
];
export const preload = () => EFFECTS.forEach((name) => load(`/audio/sfx/${name}.mp3`));

export async function sfx(name: Sfx) {
  const buffer = await load(`/audio/sfx/${name}.mp3`);
  if (!buffer || !audible()) return;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(sfxGain);
  source.start();
}

let playing: { name: Music; source?: AudioBufferSourceNode } = { name: 'none' };

export async function music(name: Music) {
  if (playing.name === name) return;
  playing.source?.stop();
  const mine: typeof playing = { name };
  playing = mine;
  if (name === 'none') return;
  // WAV because MP3 adds silence at the ends, which would make the loop stutter.
  const buffer = await load(`/audio/music/${name}.wav`);
  if (!buffer || playing !== mine) return;
  mine.source = ctx.createBufferSource();
  mine.source.buffer = buffer;
  mine.source.loop = true;
  mine.source.connect(musicGain);
  mine.source.start();
}

/** Makes the current music faster or slower, until the next one starts. */
export const tempo = (rate: number) => {
  if (playing.source) playing.source.playbackRate.value = rate;
};

let speech = 0;
let voice: AudioBufferSourceNode | undefined;
let queue = Promise.resolve();
let waiting = 0;

/** Splits long narration into subtitle-sized pieces at sentence ends. */
function subtitles(text: string) {
  const pieces: string[] = [];
  for (const sentence of text.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) ?? [text]) {
    const last = pieces.length - 1;
    if (last >= 0 && pieces[last].length + sentence.length < 110) pieces[last] += sentence;
    else pieces.push(sentence);
  }
  return pieces;
}

/** Speaks the clips in order, after the ones from earlier calls, or instead of them with `cut`. */
export function say(clips: Clip[], cut: boolean | undefined, onClip: (text: string | undefined) => void) {
  if (cut) {
    speech++;
    voice?.stop();
    voice = undefined;
    queue = Promise.resolve();
    waiting = 0;
  }
  const id = speech;
  waiting++;
  clips.forEach((c) => c.url && load(c.url));
  queue = queue.then(() => speak(clips, id, onClip)).then(() => {
    if (id === speech) waiting--;
  });
}

async function speak(clips: Clip[], id: number, onClip: (text: string | undefined) => void) {
  if (id !== speech) return;
  musicGain.gain.setTargetAtTime(DUCKED_VOLUME, ctx.currentTime, 0.08);
  const loaded = clips.map((c) => (c.url ? load(c.url) : undefined));
  let shown = '';
  for (let i = 0; i < clips.length; i++) {
    const buffer = await loaded[i];
    if (id !== speech) return;
    if (buffer && audible()) {
      voice = ctx.createBufferSource();
      voice.buffer = buffer;
      voice.connect(ctx.destination);
      voice.start();
    }
    for (const piece of subtitles(clips[i].text)) {
      const joined = `${shown} ${piece}`.trim();
      shown = i > 0 && joined.length < 110 ? joined : piece.trim();
      onClip(shown);
      await new Promise((r) => setTimeout(r, clips[i].ms * (piece.length / clips[i].text.length)));
      if (id !== speech) return;
    }
  }
  if (waiting > 1) return;
  musicGain.gain.setTargetAtTime(MUSIC_VOLUME, ctx.currentTime, 0.3);
  onClip(undefined);
}
