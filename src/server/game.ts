import type { DevAction, GameInfo, Music, SceneView, Sfx } from '../shared/protocol.ts';
import type { PausableClock } from '../shared/pausable.ts';
import type { LineKey } from '../narration/lines.ts';
import type { Part } from './narrator.ts';

export interface Player {
  id: string;
  token: string;
  name: string;
  nick: number;
  look: number;
  junior: boolean;
  connected: boolean;
  /** Added in dev mode and played by the server. */
  virtual?: boolean;
}

export interface GameContext {
  players: Player[];
  /** For everything that depends on time, because the lead player can pause the game. */
  clock: PausableClock;
  push(): void;
  /** Whether this is the lead player now, for a choice before the first round. */
  leads(player: Player): boolean;
  /** Plays narration on the TV after whatever is being said, and returns the ms until all of it ends. */
  say(...parts: Part[]): number;
  /** The ms until Norbert is quiet. */
  talking(): number;
  sfx(name: Sfx): void;
  music(name: Music): void;
  /** Sends something small to the current TV scene, many times per second if needed. */
  stream(data: unknown): void;
  reject(player: Player, message: string): void;
  buzz(player: Player, ms: number): void;
  exit(): void;
}

export interface Game {
  /** Introduces the game, and then holds a step that `skip` fires once the players are ready. */
  start(): void;
  action(player: Player, action: string, value: unknown): void;
  presence(player: Player): void;
  tvView(): SceneView;
  playerView(player: Player): SceneView;
  canSkip(): boolean;
  skip(): void;
  dispose(): void;
  /** Called every second for each virtual player. */
  autoplay(player: Player): void;
  devActions(): DevAction[];
  dev(action: string, player?: Player): void;
  shouts?(): string[];
  /** Receives a JPEG that a phone sent. */
  upload?(player: Player, photo: Buffer): void;
  /** The JPEG that the screens see at `/photo/<room>/<id>`. */
  photo?(id: string): Buffer | undefined;
}

/** Content picked before the game starts, so there's time to record it. */
export interface Prepared<T> {
  content: T;
  /** What Norbert will read, in order. */
  lines: string[];
}

export interface GameDefinition<T = any> extends GameInfo {
  intro: LineKey;
  /** Not finished yet, so the lobby hides it. `npm run shots` still plays it. */
  draft?: boolean;
  /** Everything that `prepare` could ever pick, to record it in quiet moments. */
  lines?: string[];
  prepare?(): Prepared<T>;
  create(ctx: GameContext, content: T): Game;
}

/** One pending step at a time: starting a new one replaces the previous. */
export class Step {
  private handle?: number;
  private fn?: () => void;
  private endsAt = 0;
  private total = 0;
  /** The ms that were left when it was paused. */
  private left?: number;

  constructor(private clock: PausableClock) {}

  after(ms: number, fn: () => void) {
    this.cancel();
    this.fn = fn;
    this.total = ms;
    this.endsAt = this.clock.now() + ms;
    this.handle = this.clock.setTimeout(() => this.fire(), ms);
  }

  /** Waits for `fire`, however long it takes. For the introduction, which ends when the lead player is ready. */
  hold(fn: () => void) {
    this.cancel();
    this.fn = fn;
  }

  pause() {
    if (!this.handle || this.left !== undefined) return;
    this.left = Math.max(0, this.endsAt - this.clock.now());
    this.clock.clear(this.handle);
  }

  resume() {
    if (this.left === undefined) return;
    this.endsAt = this.clock.now() + this.left;
    this.handle = this.clock.setTimeout(() => this.fire(), this.left);
    this.left = undefined;
  }

  fire() {
    const fn = this.fn;
    this.cancel();
    fn?.();
  }

  cancel() {
    this.clock.clear(this.handle);
    this.handle = this.left = this.fn = undefined;
  }

  view() {
    const paused = this.left !== undefined;
    return { endsIn: this.left ?? Math.max(0, this.endsAt - this.clock.now()), total: this.total, ...(paused && { paused }) };
  }
}
