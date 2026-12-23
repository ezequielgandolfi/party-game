/** Runs the speech model in its own process, so it never slows the game down and its memory is freed when it ends. */
import { rmSync, writeFileSync } from 'node:fs';
import { constants, cpus, setPriority } from 'node:os';
import { openRecorder, type Job } from './recorder.ts';

const [tools, data] = process.argv.slice(2);
// A normal exit makes the speech engine print a crash.
process.on('disconnect', () => process.kill(process.pid, 'SIGTERM'));
setPriority(constants.priority.PRIORITY_LOW);
try {
  // If the computer runs out of memory, Linux should stop this process before any other.
  writeFileSync('/proc/self/oom_score_adj', '900');
} catch {
  // Not on Linux.
}

const model = `${data}/model`;
try {
  const threads = cpus().length >= 4 ? 2 : 1;
  const record = await openRecorder({ tools, model, clips: `${data}/clips`, speech: `${data}/speech`, threads });
  process.on('message', async (job: Job) => {
    try {
      process.send!({ clip: await record(job) });
    } catch (err) {
      process.send!({ error: String(err) });
    }
  });
  process.send!({ ready: true });
} catch (err) {
  console.error('The voice tools did not start:', err);
  // An interrupted download would fail the same way every time.
  rmSync(model, { recursive: true, force: true });
  process.exit(1);
}
