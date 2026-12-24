import { fork, type ChildProcess } from 'node:child_process';
import { cpus, totalmem } from 'node:os';
import type { Job } from './recorder.ts';

export interface Recorder {
  /** Resolves to undefined when this text can't be recorded, and rejects when nothing can be. */
  record(job: Job): Promise<{ file: string; ms: number } | undefined>;
  stop(): void;
}

/**
 * How many recorders to run. The speech model hardly gains from more threads, but several copies of it, with one thread
 * each, are nearly that many times faster. Leaves a core free, and each copy needs about 0.5 GB of memory.
 */
export function voiceWorkers() {
  const wanted = Number(process.env.VOICE_WORKERS);
  if (Number.isInteger(wanted) && wanted > 0) return wanted;
  return Math.max(1, Math.min(4, cpus().length - 1, Math.floor(totalmem() / 1.8e9)));
}

/** The voice tools don't work at all, so it's not the text's fault. */
export class StartError extends Error {}

type Answer = { ready?: true; clip?: { file: string; ms: number }; error?: string };

/** Starts the voice worker when there's something to record. Takes one job at a time. */
export class RecorderProcess implements Recorder {
  private child?: Promise<ChildProcess>;

  constructor(private script: string, private args: string[]) {}

  async record(job: Job) {
    this.child ??= this.start();
    const child = await this.child;
    const answer = await this.answer(child, () => child.send(job));
    if (answer.error) console.warn(`Could not record "${job.text}":`, answer.error);
    return answer.clip;
  }

  stop() {
    void this.child?.then((child) => child.kill(), () => {});
    this.child = undefined;
  }

  private async start() {
    const child = fork(this.script, this.args, { execArgv: [] });
    child.on('exit', () => (this.child = undefined));
    child.on('error', () => (this.child = undefined));
    try {
      await this.answer(child);
    } catch (err) {
      throw new StartError(String(err));
    }
    return child;
  }

  private answer(child: ChildProcess, ask?: () => void) {
    return new Promise<Answer>((resolve, reject) => {
      const done = () => {
        child.off('message', onMessage);
        child.off('exit', onExit);
        child.off('error', onExit);
      };
      const onMessage = (msg: unknown) => {
        done();
        resolve(msg as Answer);
      };
      const onExit = (reason: unknown) => {
        done();
        reject(new Error(`The voice worker stopped (${reason})`));
      };
      child.on('message', onMessage);
      child.on('exit', onExit);
      child.on('error', onExit);
      ask?.();
    });
  }
}
