import type { TimerView } from '../../shared/protocol.ts';

type Listener = (leftMs: number, total: number) => void;

/** Counts down locally from the last value the server sent. */
export class Clock {
  private endsAt = 0;
  private total = 1;
  private held?: number;
  private interval: number;

  constructor(private owner: HTMLElement, private listener: Listener) {
    this.interval = window.setInterval(() => this.tick(), 100);
  }

  set(timer: TimerView | undefined) {
    if (!timer) return;
    this.endsAt = Date.now() + timer.endsIn;
    this.total = timer.total;
    this.held = timer.paused ? timer.endsIn : undefined;
    this.owner.classList.toggle('paused', !!timer.paused);
    this.listener(timer.endsIn, this.total);
  }

  private tick() {
    if (!this.owner.isConnected) {
      if (this.endsAt) clearInterval(this.interval);
      return;
    }
    if (this.endsAt) this.listener(this.held ?? Math.max(0, this.endsAt - Date.now()), this.total);
  }
}
