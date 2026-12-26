import { Step, type GameContext, type Player } from './game.ts';
import { nameOf } from './narrator.ts';

const HURRY_MS = 15_000;
/** Who plays alone has no clock. After this long, the game moves on without them. */
const CALM_MS = 8 * 60_000;
/** A breath between a line and the next step. */
const BREATH_MS = 400;

/** The base of games where players answer at the same time, against a clock that stops once all are done. */
export abstract class TimedGame {
  protected step: Step;
  private hurry: Step;
  private closing: Step;
  private next?: () => void;
  private clockless = false;

  constructor(protected ctx: GameContext) {
    this.step = new Step(ctx.clock);
    this.hurry = new Step(ctx.clock);
    this.closing = new Step(ctx.clock);
  }

  protected abstract isDone(player: Player): boolean;

  /** Waits for everybody, or until the time is up, and then calls `next`. */
  protected collect(ms: number, next: () => void, hurry = true, clockless = false) {
    this.stop();
    this.clockless = clockless;
    this.next = next;
    this.step.after(ms, () => {
      this.ctx.sfx('timeup');
      this.finish();
    });
    if (hurry && ms > 1.5 * HURRY_MS) this.hurry.after(ms - HURRY_MS, () => this.nag());
    this.ctx.push();
  }

  /** Like `collect`, but without a clock for somebody who plays alone. */
  protected collectCalmly(ms: number, next: () => void) {
    if (this.ctx.players.length > 1) this.collect(ms, next);
    else this.collect(CALM_MS, next, false, true);
  }

  protected pauseClock() {
    this.step.pause();
    this.hurry.pause();
  }

  protected resumeClock() {
    this.step.resume();
    this.hurry.resume();
  }

  protected get paused() {
    return !!this.timer()?.paused;
  }

  private nag() {
    const late = this.ctx.players.filter((p) => !this.isDone(p));
    if (!late.length || this.ctx.talking()) return;
    if (late.length === 1 && late[0].connected) this.ctx.say('waitingFor', nameOf(late[0]));
    else this.ctx.say('hurry');
    for (const p of late) this.ctx.buzz(p, 200);
  }

  private finish() {
    const next = this.next;
    this.stop();
    next?.();
  }

  protected submitted() {
    this.ctx.sfx('submit');
    this.ctx.push();
    this.advance();
  }

  /** Moves on once everybody is done and Norbert has finished his sentence. */
  protected advance() {
    if (!this.next) return;
    const active = this.ctx.players.filter((p) => p.connected);
    if (!active.length || !active.every((p) => this.isDone(p))) return;
    const talking = this.ctx.talking();
    if (talking) this.closing.after(talking + BREATH_MS, () => this.advance());
    else this.finish();
  }

  protected stop() {
    this.next = undefined;
    this.step.cancel();
    this.hurry.cancel();
    this.closing.cancel();
  }

  /** Whether something is still open, even without a clock. */
  protected get collecting() {
    return !!this.next;
  }

  protected timer() {
    return this.next && !this.clockless ? this.step.view() : undefined;
  }

  presence(_player: Player) {
    this.advance();
  }

  skip() {
    this.step.fire();
  }

  dispose() {
    this.stop();
  }
}
