import type { GameContext, Player } from '../../server/game.ts';
import { pick, shuffle } from '../../server/random.ts';
import { editDrawing, PAPER, type Stroke } from '../../shared/drawing.ts';
import type {
  ClockPhone, ClockTv, DoorsPhone, DoorsTv, MashPhone, MashTv, MemoryPhone, MemoryTv, MoustachePhone, MoustacheTv, SneakPhone, SneakTv,
} from './view.ts';

export type MinigameId = 'memory' | 'doors' | 'mash' | 'moustache' | 'clock' | 'sneak';

/** What the game offers to its minigames. */
export interface Host {
  ctx: GameContext;
  /** Waits for everybody who has something to do, or until the time is up. */
  collect(ms: number, next: () => void): void;
  wait(ms: number, next: () => void): void;
  submitted(): void;
  finish(): void;
}

export abstract class Minigame {
  stage = 'play';
  /** Whoever isn't here at the end gets eaten. */
  readonly safe = new Set<Player>();
  /** Shown next to each player at the end. */
  readonly notes = new Map<Player, string>();

  constructor(protected host: Host, readonly players: Player[], protected others: Player[], protected hard: boolean) {}

  abstract start(): void;
  abstract isDone(player: Player): boolean;
  abstract action(player: Player, action: string, value: unknown): void;
  abstract autoplay(player: Player): void;
  abstract tv(): unknown;
  abstract phone(player: Player): unknown;

  /** Whether the player has something to do now. */
  isPlaying(player: Player) {
    return this.players.includes(player);
  }
  presence(_player: Player) {}
  stop() {}
}

const PADS = 4;

class Memory extends Minigame {
  stage = 'show';
  private stepMs = 800;
  private sequence: number[] = [];
  private step = new Map<Player, number>();
  private out = new Set<Player>();

  start() {
    const length = this.hard ? 7 : 6;
    while (this.sequence.length < length) this.sequence.push(pick([0, 1, 2, 3].filter((pad) => pad !== this.sequence[this.sequence.length - 1])));
    this.host.wait(1200 + length * this.stepMs, () => {
      this.stage = 'repeat';
      this.host.ctx.sfx('whoosh');
      this.host.collect(20_000, () => this.host.finish());
    });
  }

  /** Juniors only need the beginning. */
  private length = (p: Player) => (p.junior ? this.sequence.length - 2 : this.sequence.length);
  private at = (p: Player) => this.step.get(p) ?? 0;
  isDone = (p: Player) => !this.players.includes(p) || this.out.has(p) || this.safe.has(p);

  action(player: Player, action: string, value: unknown) {
    if (this.stage !== 'repeat' || action !== 'pad' || this.isDone(player) || !Number.isInteger(value) || (value as number) < 0 || (value as number) >= PADS) return;
    if (value === this.sequence[this.at(player)]) {
      this.step.set(player, this.at(player) + 1);
      if (this.at(player) >= this.length(player)) this.safe.add(player);
    } else {
      this.out.add(player);
      this.host.ctx.buzz(player, 300);
    }
    if (this.isDone(player)) this.host.submitted();
    else this.host.ctx.push();
  }

  autoplay(player: Player) {
    const right = this.sequence[this.at(player)];
    this.action(player, 'pad', Math.random() < 0.9 ? right : (right + 1) % PADS);
  }

  tv = (): MemoryTv => ({
    sequence: this.stage === 'show' ? this.sequence : [],
    stepMs: this.stepMs,
    progress: this.players.map((p) => ({ id: p.id, step: this.at(p), of: this.length(p), out: this.out.has(p) })),
  });
  phone = (p: Player): MemoryPhone => ({ step: this.at(p), of: this.length(p), out: this.out.has(p) });
}

class Doors extends Minigame {
  stage = 'choose';
  private doors = 4;
  private picks = new Map<Player, number>();
  private trapped: number[] = [];

  start() {
    this.host.collect(20_000, () => this.open());
  }

  /** The players who answered well choose where the monster waits, so everybody has a door to pick. */
  isPlaying = () => this.stage === 'choose';
  isDone = (p: Player) => this.picks.has(p);

  private open() {
    const hidden = shuffle([...new Set(this.others.filter((p) => this.picks.has(p)).map((p) => this.picks.get(p)!))]);
    const rest = shuffle([0, 1, 2, 3].filter((d) => !hidden.includes(d)));
    this.trapped = [...hidden, ...rest].slice(0, 2);
    for (const p of this.players) {
      const door = this.picks.get(p);
      if (door !== undefined && !this.trapped.includes(door)) this.safe.add(p);
      this.notes.set(p, door === undefined ? 'Chose no door' : `Door ${door + 1}`);
    }
    this.host.ctx.sfx('drumroll');
    this.host.wait(2100, () => {
      this.stage = 'open';
      this.host.ctx.sfx('roar');
      this.host.wait(3500, () => this.host.finish());
      this.host.ctx.push();
    });
    this.host.ctx.push();
  }

  action(player: Player, action: string, value: unknown) {
    if (this.stage !== 'choose' || action !== 'door' || this.trapped.length || this.picks.has(player)) return;
    if (!Number.isInteger(value) || (value as number) < 0 || (value as number) >= this.doors) return;
    this.picks.set(player, value as number);
    this.host.submitted();
  }

  autoplay(player: Player) {
    if (Math.random() < 0.4) this.action(player, 'door', Math.floor(Math.random() * this.doors));
  }

  tv(): DoorsTv {
    const open = this.stage === 'open';
    const at = (door: number) => this.players.filter((p) => this.picks.get(p) === door).map((p) => p.id);
    return {
      doors: this.doors,
      picks: Array.from({ length: this.doors }, (_, door) => (this.trapped.length ? at(door) : [])),
      trapped: open ? this.trapped : [],
    };
  }
  phone = (p: Player): DoorsPhone => ({ doors: this.doors, picked: this.picks.get(p) });
}

const MASH_MS = 9000;

class Mash extends Minigame {
  private taps = new Map<Player, number>();

  start() {
    this.host.collect(MASH_MS, () => this.host.finish());
  }

  private needed = (p: Player) => (this.hard ? 1.15 : 1) * (p.junior ? 26 : 40);
  private part = (p: Player) => Math.min(1, (this.taps.get(p) ?? 0) / this.needed(p));
  isDone = (p: Player) => !this.players.includes(p) || this.safe.has(p);

  action(player: Player, action: string, value: unknown) {
    if (action !== 'taps' || this.isDone(player) || !Number.isInteger(value) || (value as number) < 1) return;
    // Phones send their taps in small groups, and no finger is faster than this.
    this.taps.set(player, (this.taps.get(player) ?? 0) + Math.min(8, value as number));
    if (this.part(player) >= 1) {
      this.safe.add(player);
      this.host.submitted();
    } else this.host.ctx.push();
  }

  autoplay(player: Player) {
    this.action(player, 'taps', 3 + Math.floor(Math.random() * 5));
  }

  tv = (): MashTv => ({ progress: this.players.map((p) => ({ id: p.id, part: this.part(p) })) });
  phone = (p: Player): MashPhone => ({ taps: this.taps.get(p) ?? 0, needed: Math.ceil(this.needed(p)) });
}

const moustache = (): Stroke => {
  const [dip, wide] = [Math.random() * 60, 90 + Math.random() * 100];
  const p = Array.from({ length: 21 }, (_, i) => {
    const x = (i - 10) / 10;
    return [PAPER / 2 + x * wide, 375 + Math.abs(Math.sin(x * Math.PI)) * dip].map(Math.round);
  });
  return { c: Math.floor(Math.random() * 6), w: 1, p: p.flat() };
};

class Moustache extends Minigame {
  stage = 'draw';
  private drawings = new Map<Player, Stroke[]>();
  private finished = new Set<Player>();
  private votes = new Map<Player, Player>();
  private judges: Player[] = [];

  start() {
    for (const p of this.players) this.drawings.set(p, []);
    // Without anybody safe to judge, the artists judge each other.
    this.judges = this.others.length ? this.others : this.players;
    this.host.collect(40_000, () => {
      this.stage = 'judge';
      this.host.ctx.sfx('whoosh');
      this.host.collect(20_000 + this.host.ctx.say('monsterJudge'), () => this.count());
    });
  }

  isPlaying = (p: Player) => (this.stage === 'draw' ? this.players.includes(p) : this.stage === 'judge' && this.judges.includes(p));
  isDone = (p: Player) => (this.stage === 'draw' ? !this.players.includes(p) || this.finished.has(p) : !this.judges.includes(p) || this.votes.has(p));

  private received = (artist: Player) => [...this.votes.values()].filter((p) => p === artist).length;

  /** Only the worst moustache loses. */
  private count() {
    this.stage = 'votes';
    const score = (p: Player) => (this.drawings.get(p)!.length ? this.received(p) : -1);
    const worst = Math.min(...this.players.map(score));
    const loser = pick(this.players.filter((p) => score(p) === worst));
    for (const p of this.players) {
      if (p !== loser) this.safe.add(p);
      const votes = this.received(p);
      this.notes.set(p, `${votes} ${votes === 1 ? 'vote' : 'votes'}`);
    }
    this.host.ctx.sfx('drumroll');
    this.host.wait(4000, () => this.host.finish());
    this.host.ctx.push();
  }

  action(player: Player, action: string, value: unknown) {
    if (this.stage === 'draw' && this.players.includes(player) && !this.finished.has(player)) {
      if (action === 'draw') {
        editDrawing(this.drawings.get(player)!, value);
        return;
      }
      if (action !== 'finish') return;
      this.finished.add(player);
      this.host.submitted();
    } else if (this.stage === 'judge' && action === 'vote' && this.judges.includes(player) && !this.votes.has(player)) {
      const artist = this.players.find((p) => p.id === value && p !== player);
      if (!artist) return;
      this.votes.set(player, artist);
      this.host.submitted();
    }
  }

  autoplay(player: Player) {
    if (Math.random() > 0.4) return;
    if (this.stage === 'draw' && this.players.includes(player)) {
      const strokes = this.drawings.get(player)!;
      if (strokes.length > 1) this.action(player, 'finish', undefined);
      else strokes.push(moustache());
    } else if (this.stage === 'judge') this.action(player, 'vote', pick(this.players.filter((p) => p !== player)).id);
  }

  tv = (): MoustacheTv => ({
    drawings: this.stage === 'draw' ? [] : this.players.map((p) => ({ id: p.id, strokes: this.drawings.get(p)! })),
    votes: this.stage !== 'votes' ? undefined
      : Object.fromEntries(this.players.map((a) => [a.id, [...this.votes].filter(([, artist]) => artist === a).map(([p]) => p.id)])),
  });
  phone = (p: Player): MoustachePhone => ({
    strokes: this.stage === 'draw' ? this.drawings.get(p) ?? [] : [],
    finished: this.finished.has(p),
    options: this.stage !== 'judge' ? []
      : this.players.filter((a) => a !== p).map((a) => ({ id: a.id, name: a.name, strokes: this.drawings.get(a)! })),
    voted: this.votes.get(p)?.id,
  });
}

const CLOCK_TARGET = 7000;

class StopClock extends Minigame {
  private startedAt = 0;
  private stopped = new Map<Player, number>();

  start() {
    this.startedAt = this.host.ctx.clock.now();
    this.host.collect(13_000, () => this.host.finish());
  }

  private tolerance = (p: Player) => (p.junior ? 1300 : this.hard ? 600 : 800);
  isDone = (p: Player) => !this.players.includes(p) || this.stopped.has(p);

  action(player: Player, action: string) {
    if (action !== 'stop' || this.isDone(player)) return;
    const ms = this.host.ctx.clock.now() - this.startedAt;
    // An accidental tap right after the button appears doesn't count.
    if (ms < 1000) return;
    this.stopped.set(player, ms);
    this.notes.set(player, `${(ms / 1000).toFixed(2)} seconds`);
    if (Math.abs(ms - CLOCK_TARGET) <= this.tolerance(player)) this.safe.add(player);
    this.host.submitted();
  }

  autoplay(player: Player) {
    if (this.host.ctx.clock.now() - this.startedAt > 5800 && Math.random() < 0.5) this.action(player, 'stop');
  }

  tv = (): ClockTv => ({ target: CLOCK_TARGET, running: this.host.ctx.clock.now() - this.startedAt, stopped: [...this.stopped.keys()].map((p) => p.id) });
  phone = (p: Player): ClockPhone => ({ target: CLOCK_TARGET, stopped: this.stopped.has(p) });
}

const TICK_MS = 200;
const SNEAK_MS = 28_000;
/** Time to let go after the eyes open, for slow screens and slow thumbs. */
const GRACE_MS = 500;

class Sneak extends Minigame {
  private eyes: SneakTv['eyes'] = 'shut';
  private changesAt = 0;
  private openedAt = 0;
  private holding = new Set<Player>();
  private ms = new Map<Player, number>();
  private out = new Set<Player>();
  private ticker?: number;

  start() {
    this.changesAt = this.host.ctx.clock.now() + 3000;
    this.ticker = this.host.ctx.clock.setInterval(() => this.tick(), TICK_MS);
    this.host.collect(SNEAK_MS, () => this.host.finish());
  }

  private needed = (p: Player) => (p.junior ? 7000 : this.hard ? 9500 : 8500);
  private part = (p: Player) => Math.min(1, (this.ms.get(p) ?? 0) / this.needed(p));
  isDone = (p: Player) => !this.players.includes(p) || this.out.has(p) || this.safe.has(p);

  private tick() {
    const now = this.host.ctx.clock.now();
    if (now >= this.changesAt) {
      if (this.eyes === 'shut') {
        this.eyes = 'stirring';
        this.changesAt = now + 700 + Math.random() * 600;
        this.host.ctx.sfx('tock');
      } else if (this.eyes === 'stirring') {
        this.eyes = 'open';
        this.openedAt = now;
        this.changesAt = now + 1400 + Math.random() * 900;
        this.host.ctx.sfx('alarm');
      } else {
        this.eyes = 'shut';
        this.changesAt = now + 1500 + Math.random() * 2500;
      }
    }
    const seen = this.eyes === 'open' && now - this.openedAt >= GRACE_MS;
    let finished = false;
    for (const p of this.holding) {
      if (this.isDone(p)) continue;
      if (seen) {
        this.out.add(p);
        this.notes.set(p, 'Seen by the monster');
        this.host.ctx.buzz(p, 400);
      } else if (this.eyes !== 'open') {
        this.ms.set(p, (this.ms.get(p) ?? 0) + TICK_MS);
        if (this.part(p) >= 1) this.safe.add(p);
      }
      finished = finished || this.isDone(p);
    }
    if (finished) this.host.submitted();
    else this.host.ctx.push();
  }

  action(player: Player, action: string, value: unknown) {
    if (action !== 'hold' || this.isDone(player)) return;
    if (value === true) this.holding.add(player);
    else this.holding.delete(player);
  }

  presence(player: Player) {
    if (!player.connected) this.holding.delete(player);
  }

  autoplay(player: Player) {
    this.action(player, 'hold', this.eyes === 'shut' || Math.random() < 0.08);
  }

  stop() {
    this.host.ctx.clock.clear(this.ticker);
  }

  tv = (): SneakTv => ({
    eyes: this.eyes,
    runners: this.players.map((p) => ({ id: p.id, part: this.part(p), moving: this.holding.has(p) && !this.isDone(p), out: this.out.has(p) })),
  });
  phone = (p: Player): SneakPhone => ({ part: this.part(p), out: this.out.has(p) });
}

interface MinigameInfo {
  title: string;
  rules: string;
  line: 'monsterMemory' | 'monsterDoors' | 'monsterMash' | 'monsterMoustache' | 'monsterClock' | 'monsterSneak';
  create: new (...args: ConstructorParameters<typeof Memory>) => Minigame;
  /** Some need more than one victim. */
  fits?(players: number, others: number): boolean;
}

export const MINIGAMES: Record<MinigameId, MinigameInfo> = {
  memory: { title: 'Total Recall', rules: 'Watch the colours, then repeat them on your phone.', line: 'monsterMemory', create: Memory },
  doors: { title: 'Bad Doors', rules: 'Two of the four doors hide a monster. Pick another one.', line: 'monsterDoors', create: Doors },
  mash: { title: 'Hold the Door', rules: 'Tap as fast as you can to shut the door.', line: 'monsterMash', create: Mash },
  moustache: {
    title: 'Moustache Contest', rules: 'Draw a moustache for the monster. The worst one gets eaten.', line: 'monsterMoustache', create: Moustache,
    fits: (players, others) => players >= 2 && players + others >= 3,
  },
  clock: { title: 'Seven Seconds', rules: 'Stop the clock after exactly 7 seconds. You will not see it.', line: 'monsterClock', create: StopClock },
  sneak: { title: 'Do Not Wake It', rules: 'Hold the button to sneak past. Let go when the monster wakes up.', line: 'monsterSneak', create: Sneak },
};
