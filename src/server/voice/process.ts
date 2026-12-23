import { fork, type ChildProcess } from 'node:child_process';
import type { Job } from './recorder.ts';

export interface Recorder {
  /** Resolves to undefined when this text can't be recorded, and rejects when nothing can be. */
  record(job: Job): Promise<{ file: string; ms: number } | undefined>;
  stop(): void;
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
