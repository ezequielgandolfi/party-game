/** Runs the speech model in its own process, so it never slows the game down and its memory is freed when it ends. */
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { constants, setPriority } from 'node:os';
import { openRecorder, type Job } from './recorder.ts';

const [tools, data] = process.argv.slice(2);
// A normal exit makes the speech engine print a crash.
const quit = () => process.kill(process.pid, 'SIGTERM');
process.on('disconnect', quit);
/** While recording, it doesn't notice that the server is gone until it answers. */
const answer = (message: unknown) => process.send!(message, undefined, undefined, (err) => err && quit());
setPriority(constants.priority.PRIORITY_LOW);
try {
  // If the computer runs out of memory, Linux should stop this process before any other.
  writeFileSync('/proc/self/oom_score_adj', '900');
} catch {
  // Not on Linux.
}

const model = `${data}/model`;
const complete = `${model}/complete`;
try {
  const record = await openRecorder({ tools, model, clips: `${data}/clips`, speech: `${data}/speech`, threads: 1 });
  writeFileSync(complete, '');
  process.on('message', async (job: Job) => {
    try {
      answer({ clip: await record(job) });
    } catch (err) {
      answer({ error: String(err) });
    }
  });
  answer({ ready: true });
} catch (err) {
  console.error('The voice tools did not start:', err);
  // An interrupted download would fail the same way every time.
  if (!existsSync(complete)) rmSync(model, { recursive: true, force: true });
  process.exit(1);
}
