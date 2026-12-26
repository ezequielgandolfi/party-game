import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import type { DevAction, SceneView, TimerView } from '../../shared/protocol.ts';
import { KINDS, makeModule, maxParts, SIMPLE, type Module } from './modules.ts';
import { KIND_NAMES, type DefuseEnd, type DefusePhone, type DefuseTv, type Kind, type ManualView } from './view.ts';

/** How many modules each bomb has, and the seconds for each of them. */
const LEVELS = [
  { modules: 2, seconds: 95 },
  { modules: 3, seconds: 78 },
  { modules: 3, seconds: 66 },
  { modules: 4, seconds: 62 },
  { modules: 5, seconds: 58 },
];
const MAX_STRIKES = 3;
const MAX_EXPLOSIONS = 3;
const STRIKE_MS = 10_000;
const HURRY_MS = 30_000;
const JUNIOR_TIME = 1.3;

type Phase = 'intro' | 'brief' | 'bomb' | 'safe' | 'boom' | 'final';

interface Page {
  id: number;
  module: Module;
  part: number;
  parts: number;
  manual: ManualView;
  reader?: Player;
}

class DefuseGame implements Game {
  private phase: Phase = 'intro';
  private step: Step;
  private hurry: Step;
  private level = 0;
  private bombs = 0;
  private strikes = 0;
  private explosions = 0;
  private limit = 0;
  private modules: Module[] = [];
  private pages: Page[] = [];
  private queue: Player[];
  private defuser: Player;
  private won = false;

  constructor(private ctx: GameContext) {
    this.step = new Step(ctx.clock);
    this.hurry = new Step(ctx.clock);
    // Juniors have seen how it's done before their turn.
    this.queue = shuffle(ctx.players).sort((a, b) => Number(a.junior) - Number(b.junior));
    this.defuser = this.queue[0];
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('defuseIntro');
    this.step.hold(() => this.brief());
  }

  private nextInLine() {
    const next = this.queue.find((p) => p.connected) ?? this.queue[0];
    this.queue = [...this.queue.filter((p) => p !== next), next];
    return next;
  }

  private brief(forced?: Kind) {
    this.phase = 'brief';
    this.bombs++;
    this.strikes = 0;
    this.defuser = this.nextInLine();
    this.build(forced);
    this.ctx.music('none');
    this.ctx.sfx('whoosh');
    this.ctx.buzz(this.defuser, 300);
    this.step.after(Math.max(5000, this.ctx.say('defuseTurn', nameOf(this.defuser)) + 800), () => this.arm());
    this.ctx.push();
  }

  private get experts() {
    return this.ctx.players.filter((p) => p !== this.defuser);
  }

  private build(forced?: Kind) {
    const juniors = this.experts.filter((p) => p.junior).length;
    const easy = this.level === 0 || this.defuser.junior;
    const count = Math.max(LEVELS[this.level].modules, Math.ceil(this.experts.length / 2));
    const recent = this.modules.map((m) => m.kind);
    const kinds = shuffle(KINDS).sort((a, b) => Number(recent.includes(a)) - Number(recent.includes(b)));
    const simple = kinds.filter((k) => SIMPLE.includes(k)).slice(0, easy ? count : juniors);
    const chosen = [...new Set([...(forced ? [forced] : []), ...simple, ...kinds])].slice(0, count);
    this.modules = shuffle(chosen).map((kind) => makeModule(kind, easy || (juniors > 0 && SIMPLE.includes(kind))));

    const parts = new Map(this.modules.map((m) => [m, 1]));
    for (const m of shuffle(this.modules)) {
      const total = [...parts.values()].reduce((sum, n) => sum + n, 0);
      if (total < this.experts.length) parts.set(m, maxParts(m.kind));
    }
    this.pages = this.modules.flatMap((module) => {
      const manuals = module.manual(parts.get(module)!);
      return manuals.map((manual, i) => ({ id: 0, module, part: i + 1, parts: manuals.length, manual }));
    });
    this.pages.forEach((page, id) => (page.id = id));
    this.dealPages();
  }

  /** Gives pages without a present reader to whoever has the fewest, and one to everybody who has none. */
  private dealPages() {
    const readers = this.experts.filter((p) => p.connected);
    if (!readers.length) return;
    const of = (p: Player) => this.pages.filter((page) => page.reader === p);
    const isSimple = (page: Page) => SIMPLE.includes(page.module.kind);
    const free = shuffle(this.pages.filter((page) => !page.reader || !readers.includes(page.reader)));
    for (const page of free.sort((a, b) => Number(isSimple(a)) - Number(isSimple(b)))) {
      const fewest = Math.min(...readers.map((p) => of(p).length));
      const idle = shuffle(readers.filter((p) => of(p).length === fewest));
      page.reader = idle.find((p) => p.junior === isSimple(page)) ?? idle[0];
    }
    for (const reader of readers) {
      if (of(reader).length) continue;
      const most = [...readers].sort((a, b) => of(b).length - of(a).length)[0];
      if (of(most).length < 2) return;
      const spare = of(most);
      (spare.find((page) => !page.module.solved) ?? spare[0]).reader = reader;
    }
  }

  private arm() {
    this.phase = 'bomb';
    const relaxed = this.ctx.players.some((p) => p.junior) ? JUNIOR_TIME : 1;
    this.limit = this.modules.length * LEVELS[this.level].seconds * 1000 * relaxed;
    this.ctx.music('tense');
    this.ctx.sfx('start');
    this.runFor(this.limit);
    this.ctx.push();
  }

  private runFor(ms: number) {
    this.step.after(ms, () => this.explode());
    const warnIn = ms - HURRY_MS;
    if (warnIn <= 0) {
      this.hurry.cancel();
      return;
    }
    this.hurry.after(warnIn, () => {
      this.ctx.sfx('alarm');
      if (!this.ctx.talking()) this.ctx.say('defuseClock');
    });
  }

  private operate(value: unknown) {
    const { id, to } = (value ?? {}) as { id?: number; to?: unknown };
    const module = this.modules[id as number];
    const outcome = module?.act(to);
    if (!outcome) return;
    if (outcome === 'strike') this.strike();
    else if (outcome === 'ok') {
      this.ctx.sfx('beep');
      this.ctx.push();
    } else this.solved();
  }

  private solved() {
    if (this.modules.every((m) => m.solved)) {
      this.safe();
      return;
    }
    this.ctx.sfx('good');
    this.ctx.buzz(this.defuser, 100);
    this.ctx.push();
  }

  private strike() {
    this.strikes++;
    this.ctx.buzz(this.defuser, 400);
    const left = this.step.view().endsIn - STRIKE_MS;
    if (this.strikes >= MAX_STRIKES || left <= 0) {
      this.explode();
      return;
    }
    this.ctx.sfx('damage');
    if (!this.ctx.talking()) this.ctx.say('defuseStrike');
    this.runFor(left);
    this.ctx.push();
  }

  private stop() {
    this.step.cancel();
    this.hurry.cancel();
  }

  private safe() {
    this.stop();
    this.phase = 'safe';
    this.ctx.music('none');
    this.ctx.sfx('levelup');
    const last = this.level === LEVELS.length - 1;
    const spoken = last ? 0 : this.ctx.say('defuseSafe');
    this.step.after(Math.max(4500, spoken + 1200), () => {
      this.level++;
      if (last) this.finish(true);
      else this.brief();
    });
    this.ctx.push();
  }

  private explode() {
    this.stop();
    this.phase = 'boom';
    this.explosions++;
    this.ctx.music('none');
    this.ctx.sfx('boom');
    for (const p of this.ctx.players) this.ctx.buzz(p, 600);
    const last = this.explosions >= MAX_EXPLOSIONS;
    const spoken = last ? 0 : this.ctx.say('defuseBoom');
    this.step.after(Math.max(4500, spoken + 1200), () => (last ? this.finish(false) : this.brief()));
    this.ctx.push();
  }

  private finish(won: boolean) {
    this.stop();
    this.phase = 'final';
    this.won = won;
    this.ctx.music('none');
    this.ctx.sfx(won ? 'fanfare' : 'timeup');
    this.ctx.say(won ? 'defuseWon' : 'defuseLost');
    this.ctx.push();
  }

  action(player: Player, action: string, value: unknown) {
    if (action === 'use' && this.phase === 'bomb' && player === this.defuser) this.operate(value);
  }

  presence(player: Player) {
    if (this.phase !== 'bomb' && this.phase !== 'brief') return;
    if (player === this.defuser && !player.connected) {
      const others = this.queue.filter((p) => p.connected);
      if (!others.length) return;
      this.defuser = others.find((p) => !p.virtual) ?? others[0];
      this.queue = [...this.queue.filter((p) => p !== this.defuser), this.defuser];
      this.ctx.buzz(this.defuser, 300);
      this.ctx.say('defuseTakeover', nameOf(this.defuser));
    }
    for (const page of this.pages) if (page.reader === this.defuser) page.reader = undefined;
    this.dealPages();
  }

  autoplay(player: Player) {
    if (this.phase !== 'bomb' || player !== this.defuser || Math.random() > 0.16) return;
    const id = this.modules.findIndex((m) => !m.solved);
    const module = this.modules[id];
    this.operate({ id, to: Math.random() < 0.05 ? module.mistake() : module.next() });
  }

  /** What virtual experts would read out, already worked out. */
  shouts() {
    if (this.phase !== 'bomb' || this.defuser.virtual) return [];
    return this.pages.filter((p) => p.reader?.virtual && p.part === 1 && !p.module.solved)
      .map((p) => `${p.reader!.name}: ${KIND_NAMES[p.module.kind]}, ${p.module.hint()}`);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'bomb'
        ? [{ id: 'solve', label: 'Solve a module' }, { id: 'strike', label: 'Strike' }, { id: 'safe', label: 'Defuse' }, { id: 'boom', label: 'Explode' }]
        : []),
      ...KINDS.map((kind) => ({ id: `kind:${kind}`, label: KIND_NAMES[kind] })),
      { id: 'at', label: 'Gets the bomb', player: true },
      { id: 'win', label: 'Win the game' },
      { id: 'lose', label: 'Lose the game' },
    ];
  }

  dev(action: string, player?: Player) {
    const [name, kind] = action.split(':');
    if (name === 'solve') {
      const module = this.modules.find((m) => !m.solved)!;
      while (!module.solved) module.act(module.next());
      this.solved();
    } else if (name === 'strike') this.strike();
    else if (name === 'safe') this.safe();
    else if (name === 'boom') this.explode();
    else if (name === 'win') this.finish(true);
    else if (name === 'lose') this.finish(false);
    else {
      this.stop();
      const next = name === 'at' ? player : this.defuser;
      if (next) this.queue = [next, ...this.queue.filter((p) => p !== next)];
      this.brief(kind as Kind | undefined);
      this.arm();
    }
  }

  canSkip() {
    return this.phase !== 'bomb' && this.phase !== 'final';
  }

  skip() {
    this.step.fire();
  }

  dispose() {
    this.stop();
  }

  private timer(): TimerView | undefined {
    return this.phase === 'bomb' ? { endsIn: this.step.view().endsIn, total: this.limit } : undefined;
  }

  private end(): DefuseEnd {
    return {
      won: this.won,
      stars: this.won ? Math.max(1, 3 - this.explosions) : 0,
      defused: this.won ? LEVELS.length : this.level,
      levels: LEVELS.length,
    };
  }

  tvView(): SceneView<DefuseTv | DefuseEnd> {
    if (this.phase === 'intro' || this.phase === 'final') return { scene: this.phase, data: this.end() };
    const title = ({ module, part, parts }: Page) => KIND_NAMES[module.kind] + (parts > 1 ? ` ${part}` : '');
    return {
      scene: `${this.phase}-${this.bombs}`,
      timer: this.timer(),
      data: {
        level: this.level + 1,
        levels: LEVELS.length,
        strikes: this.strikes,
        maxStrikes: MAX_STRIKES,
        explosions: this.explosions,
        maxExplosions: MAX_EXPLOSIONS,
        defuser: this.defuser.id,
        experts: this.experts.map((p) => ({ id: p.id, pages: this.pages.filter((page) => page.reader === p).map(title) })),
        modules: this.modules.map((m) => ({ kind: m.kind, solved: m.solved })),
      },
    };
  }

  playerView(player: Player): SceneView<DefusePhone | DefuseEnd> {
    if (this.phase === 'intro' || this.phase === 'final') return { scene: this.phase, data: this.end() };
    const isDefuser = player === this.defuser;
    const pages = isDefuser ? [] : this.pages.filter((page) => page.reader === player);
    const armed = this.phase === 'bomb';
    const scene = !armed ? this.phase : isDefuser ? 'panel' : 'manual';
    return {
      // New pages need a new screen.
      scene: `${scene}-${this.bombs}-${isDefuser}-${pages.map((p) => p.id).join('.')}`,
      timer: this.timer(),
      data: {
        level: this.level + 1,
        strikes: this.strikes,
        maxStrikes: MAX_STRIKES,
        defuser: nameOf(this.defuser).text.slice(0, -1),
        isDefuser,
        modules: isDefuser && armed ? this.modules.map((m) => ({ solved: m.solved, panel: m.panel() })) : [],
        pages: armed ? pages.map(({ id, part, parts, manual, module }) => ({ id, part, parts, manual, solved: module.solved })) : [],
      },
    };
  }
}

export const defuse: GameDefinition = {
  id: 'defuse',
  name: 'Defuse It',
  tagline: 'One bomb, many manuals. Talk fast.',
  inspiredBy: 'Keep Talking and Nobody Explodes',
  min: 3,
  max: 6,
  minutes: 15,
  party: 'together',
  tags: ['kids', 'talk'],
  intro: 'defuseIntro',
  create: (ctx) => new DefuseGame(ctx),
};
