import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanSettings, DEFAULT_VOICE, type VoiceSettings, type VoiceView } from '../../shared/voice.ts';
import { clipFolder, readClips, speechFolder, textKey } from './files.ts';
import { StartError, type Recorder } from './process.ts';
import type { Job } from './recorder.ts';

const RETRY_MS = 60_000;
/** How many record during a game, so the game itself stays fast. */
const WHILE_PLAYING = 2;
/** The speech model uses a lot of memory, so it closes soon after the last recording. */
const IDLE_MS = 60_000;
const PREVIEW = 'Hello. I am Norbert, and this is my new voice. Please act impressed.';

interface StudioOptions {
  data: string;
  /** Recordings of the default voice that come with the game. */
  bundled: string;
  /** They work at the same time. None when the voice tools aren't installed. */
  recorders: Recorder[];
  /** Lines for any moment of any game. A new voice is used once it has these. */
  general: string[];
  /** The rest of the content, recorded when there's nothing more urgent. */
  background: string[];
}

/** Keeps every line recorded in the chosen voice, the most urgent first. */
export class VoiceStudio {
  /** What the open rooms need soon, the most urgent first. */
  pinned: () => string[] = () => [];
  /** The voice never changes in the middle of a game. */
  playing: () => boolean = () => false;

  private active: VoiceSettings = DEFAULT_VOICE;
  private target: VoiceSettings = DEFAULT_VOICE;
  private clips = new Map<string, ReturnType<typeof readClips>>();
  private bundled: ReturnType<typeof readClips>;
  private impossible = new Set<string>();
  private crashedOn = new Set<string>();
  private previews: Job[] = [];
  private waiting = new Set<() => void>();
  /** Keys of the texts that are being recorded. */
  private recording = new Set<string>();
  private busy = new Set<Recorder>();
  /** One recording worked, so the model is downloaded and the others can start too. */
  private proven = false;
  private most: number;
  private broken = false;
  private outdated = true;
  private retry?: NodeJS.Timeout;
  private idle = new Map<Recorder, NodeJS.Timeout>();

  constructor(private options: StudioOptions) {
    this.most = options.recorders.length;
    this.bundled = readClips(options.bundled);
    try {
      const saved = JSON.parse(readFileSync(this.settingsFile, 'utf8'));
      this.active = cleanSettings(saved.active) ?? DEFAULT_VOICE;
      this.target = cleanSettings(saved.target) ?? this.active;
    } catch {
      // Nobody has changed the voice.
    }
  }

  private get settingsFile() {
    return join(this.options.data, 'settings.json');
  }

  clip(text: string) {
    return this.find(text, this.active);
  }

  private find(text: string, settings: VoiceSettings): { url: string; ms: number } | undefined {
    const folder = clipFolder(settings);
    let clips = this.clips.get(folder);
    if (!clips) this.clips.set(folder, (clips = readClips(join(this.options.data, 'clips', folder))));
    const own = clips.get(textKey(text));
    if (own) return { url: `/voice/${folder}/${own.file}`, ms: own.ms };
    const bundled = folder === clipFolder(DEFAULT_VOICE) && this.bundled.get(textKey(text));
    return bundled ? { url: `/audio/voice/${bundled.file}`, ms: bundled.ms } : undefined;
  }

  private missing(text: string, settings: VoiceSettings) {
    return !this.find(text, settings) && !this.impossible.has(textKey(text));
  }

  private next(): Job | undefined {
    const isFree = (text: string) => !this.recording.has(textKey(text));
    const preview = this.previews.find((job) => isFree(job.text));
    if (preview) return preview;
    const { active, target } = this;
    const pinned = this.pinned();
    const plan: [VoiceSettings, string[]][] = [
      [active, pinned], [target, pinned], [target, this.options.general], [target, this.options.background],
    ];
    for (const [settings, texts] of plan) {
      const text = texts.find((t) => isFree(t) && this.missing(t, settings));
      if (text) return { text, settings };
    }
    return undefined;
  }

  /** How many may record right now. */
  private get allowed() {
    return this.proven ? Math.min(this.most, this.playing() ? WHILE_PLAYING : Infinity) : 1;
  }

  /** Records whatever is missing. Call it when the open rooms may need something new. */
  wake() {
    this.settle();
    if (this.broken) return;
    for (const recorder of this.options.recorders) {
      if (this.busy.size >= this.allowed) return;
      if (!this.busy.has(recorder) && this.next()) void this.work(recorder);
    }
  }

  private async work(recorder: Recorder) {
    this.busy.add(recorder);
    clearTimeout(this.idle.get(recorder));
    try {
      while (!this.broken && this.busy.size <= this.allowed) {
        const job = this.next();
        if (!job) break;
        await this.record(recorder, job);
        if (!this.proven) {
          this.proven = true;
          this.wake();
        }
        this.settle();
      }
    } catch (err) {
      this.fail(err);
    }
    this.busy.delete(recorder);
    this.idle.set(recorder, setTimeout(() => recorder.stop(), IDLE_MS).unref());
    if (!this.busy.size && !this.broken && this.outdated && this.active === this.target && !this.next()) this.clean();
    this.settle();
  }

  /** It may be because of too little memory, so from now on fewer work at the same time. */
  private fail(err: unknown) {
    this.previews = [];
    this.most = Math.max(1, this.most - 1);
    if (this.broken) return;
    console.warn(`Norbert's voice failed, trying again in ${RETRY_MS / 1000} seconds:`, err);
    this.broken = true;
    this.retry = setTimeout(() => {
      this.broken = false;
      this.wake();
    }, RETRY_MS).unref();
  }

  private async record(recorder: Recorder, job: Job) {
    const key = textKey(job.text);
    this.recording.add(key);
    let clip;
    try {
      clip = await recorder.record(job);
    } catch (err) {
      if (!(err instanceof StartError)) {
        if (this.crashedOn.has(key)) this.impossible.add(key);
        this.crashedOn.add(key);
      }
      throw err;
    } finally {
      this.recording.delete(key);
    }
    if (clip) {
      this.find(job.text, job.settings);
      this.clips.get(clipFolder(job.settings))!.set(key, clip);
    } else this.impossible.add(key);
    this.previews = this.previews.filter((p) => p !== job);
  }

  private settle() {
    if (this.active !== this.target && !this.playing()) {
      const needed = [...this.pinned(), ...this.options.general];
      if (!needed.some((t) => this.missing(t, this.target))) {
        this.active = this.target;
        this.outdated = true;
        this.save();
      }
    }
    for (const check of [...this.waiting]) check();
  }

  /** Waits until all these lines are recorded, but never longer than `ms`. */
  async whenReady(texts: string[], ms: number) {
    await this.until(() => !texts.some((t) => this.missing(t, this.active)), ms);
  }

  private until(done: () => boolean, ms: number) {
    this.wake();
    return new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        this.waiting.delete(check);
        resolve();
      };
      const check = () => {
        if (done() || !this.options.recorders.length || this.broken) finish();
      };
      const timer = setTimeout(finish, ms);
      this.waiting.add(check);
      check();
    });
  }

  async preview(settings: VoiceSettings) {
    // Moving a slider several times only needs the last one.
    if (!this.find(PREVIEW, settings)) this.previews = [{ text: PREVIEW, settings }];
    await this.until(() => Boolean(this.find(PREVIEW, settings)) || !this.previews.length, 60_000);
    return this.find(PREVIEW, settings)?.url;
  }

  change(settings: VoiceSettings) {
    this.target = clipFolder(settings) === clipFolder(this.active) ? this.active : settings;
    this.save();
    this.wake();
  }

  private save() {
    mkdirSync(this.options.data, { recursive: true });
    writeFileSync(this.settingsFile, JSON.stringify({ active: this.active, target: this.target }));
  }

  /** Deletes the recordings of voices that aren't used anymore. */
  private clean() {
    this.outdated = false;
    for (const [kind, keep] of [['clips', clipFolder(this.active)], ['speech', speechFolder(this.active)]]) {
      let folders: string[] = [];
      try {
        folders = readdirSync(join(this.options.data, kind));
      } catch {
        // Nothing recorded yet.
      }
      for (const folder of folders.filter((f) => f !== keep)) {
        rmSync(join(this.options.data, kind, folder), { recursive: true, force: true });
        this.clips.delete(folder);
      }
    }
  }

  view(): VoiceView {
    const all = [...this.options.general, ...this.options.background];
    const left = all.filter((t) => this.missing(t, this.target)).length;
    return {
      state: !this.options.recorders.length ? 'missing' : this.broken ? 'failed' : left ? 'recording' : 'ready',
      settings: this.target,
      switching: this.active !== this.target,
      done: all.length - left,
      total: all.length,
    };
  }

  stop() {
    clearTimeout(this.retry);
    for (const recorder of this.options.recorders) {
      clearTimeout(this.idle.get(recorder));
      recorder.stop();
    }
  }
}
