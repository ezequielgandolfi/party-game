/** Looked up at every call, because tests replace the global timers. */
const GLOBAL = {
  now: () => Date.now(),
  setTimeout: (fn: () => void, ms: number): unknown => setTimeout(fn, ms),
  setInterval: (fn: () => void, ms: number): unknown => setInterval(fn, ms),
  clear: (handle: any) => clearTimeout(handle),
};

interface Timer {
  fn: () => void;
  at: number;
  /** The ms between two calls, if it repeats. */
  every?: number;
  handle?: unknown;
}

/** A clock with its own timers. While it's paused, its time stands still and nothing fires. */
export class PausableClock {
  private timers = new Map<number, Timer>();
  private lastId = 0;
  private lost = 0;
  private pausedAt?: number;

  constructor(private source: typeof GLOBAL = GLOBAL) {}

  get paused() {
    return this.pausedAt !== undefined;
  }

  now = () => (this.pausedAt ?? this.source.now()) - this.lost;

  setTimeout = (fn: () => void, ms = 0) => this.add(fn, ms);

  setInterval = (fn: () => void, ms = 0) => this.add(fn, ms, ms);

  clear = (id: number | undefined) => {
    const timer = id !== undefined && this.timers.get(id);
    if (!timer) return;
    this.source.clear(timer.handle);
    this.timers.delete(id!);
  };

  pause() {
    if (this.paused) return;
    this.pausedAt = this.source.now();
    for (const timer of this.timers.values()) this.source.clear(timer.handle);
  }

  resume() {
    if (this.pausedAt === undefined) return;
    this.lost += this.source.now() - this.pausedAt;
    this.pausedAt = undefined;
    for (const [id, timer] of this.timers) this.run(id, timer);
  }

  private add(fn: () => void, ms: number, every?: number) {
    const id = ++this.lastId;
    const timer: Timer = { fn, at: this.now() + ms, every };
    this.timers.set(id, timer);
    if (!this.paused) this.run(id, timer);
    return id;
  }

  private run(id: number, timer: Timer) {
    const { fn, every } = timer;
    const left = Math.max(0, timer.at - this.now());
    const tick = () => {
      timer.at = this.now() + every!;
      fn();
    };
    if (every === undefined) {
      timer.handle = this.source.setTimeout(() => {
        this.timers.delete(id);
        fn();
      }, left);
    } else if (left === every) timer.handle = this.source.setInterval(tick, every);
    else {
      timer.handle = this.source.setTimeout(() => {
        timer.handle = this.source.setInterval(tick, every);
        tick();
      }, left);
    }
  }
}
