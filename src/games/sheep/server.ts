import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { Field, TICK_MS, type Sheep } from './flock.ts';
import { dealJobs, friendJob, jobDone, jobText, type Job } from './jobs.ts';
import { PLACE_RADIUS, PLACES, type CaughtView, type SheepPhone, type SheepTv } from './view.ts';

const FLOCK = 30;
const ROUNDS = 3;
const ROUND_MS = 100_000;
const AIM_MS = 2200;
const CAUGHT_MS = 5000;
const BLEAT_MS = 2500;
/** Shared among the jobs, so juniors with fewer of them can score as much. */
const JOBS_POINTS = 600;
const ALL_JOBS_POINTS = 300;
const TAG_POINTS = 400;
const HIDDEN_POINTS = 200;
const FRIEND_NEAR = 125;
/** Leaving takes more than arriving, or the progress would flicker while the other sheep walks. */
const FRIEND_FAR = 175;

/** When the dog comes and the bell rings, in seconds from the start of each round. */
const DOG_AT = [[], [22, 50, 76], [34]];
const BELL_AT = [[], [], [16, 52, 80]];
const BELL_SHOW_MS = 4000;

type Phase = 'intro' | 'play' | 'reveal' | 'scores' | 'final';

interface Shepherd {
  sheep?: Sheep;
  jobs: Job[];
  tags: number;
  aim?: { sheep: Sheep; at: number };
  /** When someone who was caught gets another sheep. */
  returnAt: number;
  wasCaught: boolean;
  /** Whether the current step of a job is counting. */
  holding?: Job;
  result?: string;
}

class SheepGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private round = -1;
  private scores: Scoreboard;
  private field = new Field(FLOCK);
  private people = new Map<Player, Shepherd>();
  private caught: CaughtView[] = [];
  private news?: string;
  private bellUntil = 0;
  private ticker?: number;

  constructor(ctx: GameContext) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('baa');
    this.ctx.say('sheepIntro');
    this.step.hold(() => this.play());
  }

  private play() {
    this.round++;
    this.phase = 'play';
    this.field = new Field(FLOCK);
    this.caught = [];
    this.news = undefined;
    this.bellUntil = 0;
    this.scores.newRound();
    const sheep = shuffle(this.field.sheep);
    const friends = sheep.slice(this.ctx.players.length).map((s) => s.index);
    this.people = new Map(this.ctx.players.map((p, i) => [p, {
      sheep: sheep[i], jobs: dealJobs(p.junior, friends), tags: p.junior ? 3 : 2, returnAt: 0, wasCaught: false,
    }]));
    this.ctx.music('farm');
    this.ctx.sfx('whoosh');
    const spoken = this.ctx.say(this.round === 0 ? 'sheepRound' : this.round === 1 ? 'sheepDog' : 'sheepBell');
    for (const p of this.ctx.players) this.ctx.buzz(p, 200);
    this.collect(ROUND_MS + spoken, () => this.reveal(), false);
    this.ticker = this.ctx.clock.setInterval(() => this.tick(), TICK_MS);
  }

  protected stop() {
    super.stop();
    this.ctx.clock.clear(this.ticker);
    this.ticker = undefined;
  }

  private steers = (p: Player) => p.connected && !p.virtual;

  private tick() {
    const steered = new Set([...this.people].filter(([p]) => this.steers(p)).map(([, me]) => me.sheep).filter((s) => s !== undefined));
    this.field.tick(steered);
    let changed = this.surprises();
    for (const [player, me] of this.people) {
      if (me.returnAt && this.field.now >= me.returnAt) changed = this.comeBack(player, me);
      if (me.aim && this.field.now >= me.aim.at) changed = this.resolve(player, me);
      if (this.work(player, me)) changed = true;
      if (!this.ticker) return;
    }
    this.ctx.stream(this.field.flock());
    if (changed) this.ctx.push();
  }

  private surprises(): boolean {
    const { now } = this.field;
    if (DOG_AT[this.round].includes(now / 1000)) {
      this.field.releaseDog();
      this.ctx.sfx('alarm');
    }
    if (BELL_AT[this.round].includes(now / 1000)) {
      this.bellUntil = now + BELL_SHOW_MS;
      this.ctx.sfx('ding');
      // Most sheep know what the bell means. Whoever doesn't come looks suspicious.
      for (const s of this.field.sheep) {
        if (Math.random() < 0.2) continue;
        this.field.send(s, PLACES.trough, true, 2500 + Math.random() * 4500, 160);
        s.thinkAt = now + 200 + Math.random() * 1500;
      }
      return true;
    }
    if (this.bellUntil !== now) return false;
    this.bellUntil = 0;
    return true;
  }

  private free() {
    const taken = [...this.people.values()].map((me) => me.sheep);
    const free = this.field.sheep.filter((s) => !s.gone && !s.aimed && !taken.includes(s));
    const unknown = free.filter((s) => !s.innocent);
    return unknown.length ? unknown : free;
  }

  private comeBack(player: Player, me: Shepherd) {
    me.returnAt = 0;
    me.sheep = pick(this.free());
    me.sheep.innocent = false;
    me.sheep.dir = 0;
    me.sheep.graze = false;
    this.ctx.buzz(player, 200);
    return true;
  }

  /** Continues the job that fits what the sheep is doing. Returns whether a screen has to change. */
  private work(player: Player, me: Shepherd): boolean {
    const current = me.sheep && me.jobs.find((job) => !jobDone(job) && this.isDoing(me, job));
    const before = me.holding;
    me.holding = current;
    for (const job of me.jobs) if (job !== current) job.held = 0;
    if (!current) return before !== undefined;
    current.held += TICK_MS;
    if (current.held < current.steps[current.step].ms) return before !== current;
    current.held = 0;
    current.step++;
    me.holding = undefined;
    this.ctx.buzz(player, 120);
    if (!jobDone(current)) return true;
    this.scores.award(player, Math.round(JOBS_POINTS / me.jobs.length));
    this.ctx.sfx('coin');
    if (me.jobs.every(jobDone)) {
      this.scores.award(player, ALL_JOBS_POINTS);
      if (!this.ctx.talking()) this.ctx.say('sheepAllJobs');
      this.advance();
    }
    return true;
  }

  private isDoing({ sheep, holding }: Shepherd, job: Job) {
    const { at, graze } = job.steps[job.step];
    const me = sheep!;
    if (graze && !(me.graze && !me.dir)) return false;
    if (typeof at === 'number') {
      const friend = this.field.sheep[at];
      return Math.hypot(friend.x - me.x, friend.y - me.y) < (holding === job ? FRIEND_FAR : FRIEND_NEAR);
    }
    return this.field.isStill(me) && Math.hypot(PLACES[at].x - me.x, PLACES[at].y - me.y) < PLACE_RADIUS;
  }

  private resolve(player: Player, me: Shepherd) {
    const { sheep } = me.aim!;
    me.aim = undefined;
    sheep.aimed = false;
    const found = [...this.people].find(([, other]) => other.sheep === sheep);
    if (!found) {
      sheep.innocent = true;
      if (me.sheep) me.sheep.bleatUntil = this.field.now + BLEAT_MS;
      me.result = 'Only a sheep. Yours went BAA.';
      this.news = `Sheep ${sheep.index + 1} is innocent, and somebody bleats in shame`;
      this.ctx.sfx('baa');
      if (!this.ctx.talking()) this.ctx.say('sheepWrong');
      return true;
    }
    const [victim, other] = found;
    sheep.gone = true;
    other.sheep = undefined;
    other.holding = undefined;
    other.returnAt = this.field.now + CAUGHT_MS;
    other.wasCaught = true;
    // The sheep that somebody has to stand next to may be gone now.
    for (const { jobs } of this.people.values()) {
      jobs.forEach((job, i) => {
        if (!jobDone(job) && job.steps[0].at === sheep.index) jobs[i] = friendJob(pick(this.free()).index);
      });
    }
    this.caught.push({ sheep: sheep.index, player: victim.id });
    this.scores.award(player, TAG_POINTS);
    me.result = `You caught ${victim.name}! +${TAG_POINTS}`;
    this.news = `Sheep ${sheep.index + 1} was ${victim.name}!`;
    this.ctx.sfx('truth');
    this.ctx.buzz(victim, 500);
    if (!this.ctx.talking()) this.ctx.say('sheepCaught', nameOf(victim));
    return true;
  }

  private aim(player: Player, value: unknown) {
    const me = this.people.get(player)!;
    const sheep = Number.isInteger(value) ? this.field.sheep[value as number] : undefined;
    if (!sheep || !me.tags || me.aim || sheep.gone || sheep.innocent) return;
    if (sheep === me.sheep) {
      this.ctx.reject(player, 'That is you. Have some self-respect.');
      return;
    }
    if (sheep.aimed) {
      this.ctx.reject(player, 'Someone else is already pointing at that one.');
      return;
    }
    me.tags--;
    me.aim = { sheep, at: this.field.now + AIM_MS };
    me.result = undefined;
    sheep.aimed = true;
    this.news = `Somebody points at sheep ${sheep.index + 1}...`;
    this.ctx.sfx('beep');
    this.ctx.push();
  }

  private reveal() {
    this.phase = 'reveal';
    for (const me of this.people.values()) me.aim = undefined;
    for (const s of this.field.sheep) s.aimed = false;
    for (const [player, me] of this.people) if (!me.wasCaught) this.scores.award(player, HIDDEN_POINTS);
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    const spoken = this.ctx.say(this.caught.length ? 'sheepReveal' : 'sheepNobody');
    this.step.after(Math.max(8000, spoken + 2500), () => this.showScores());
    this.ctx.push();
  }

  private get last() {
    return this.round >= ROUNDS - 1;
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    const spoken = this.last ? 0 : this.ctx.say('sheepScores');
    this.step.after(Math.max(5000, spoken + 1500), () => (this.last ? this.showFinal() : this.play()));
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'sheepWinner', 'sheepLoser');
  }

  protected isDone(player: Player) {
    return this.people.get(player)!.jobs.every(jobDone);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'play') return;
    if (action === 'tag') this.aim(player, value);
    const sheep = this.people.get(player)?.sheep;
    if (!sheep) return;
    if (action === 'move' && Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 8) sheep.dir = value as number;
    if (action === 'graze') sheep.graze = value === true;
  }

  presence(player: Player) {
    const sheep = this.people.get(player)?.sheep;
    if (sheep) {
      sheep.dir = 0;
      sheep.graze = false;
      sheep.goal = undefined;
      sheep.thinkAt = this.field.now + 500;
    }
    super.presence(player);
  }

  /** The game walks for virtual players, so this only gives them ideas. */
  autoplay(player: Player) {
    const me = this.people.get(player);
    if (this.phase !== 'play' || !me?.sheep) return;
    if (me.tags && Math.random() < 0.015) this.aim(player, pick(this.field.sheep.filter((s) => s !== me.sheep)).index);
    if (me.holding || me.sheep.goal || Math.random() < 0.6) return;
    const job = me.jobs.find((j) => !jobDone(j));
    if (!job) return;
    const { at, graze, ms } = job.steps[job.step];
    this.field.send(me.sheep, typeof at === 'number' ? this.field.sheep[at] : PLACES[at], graze, ms + 1500, 50);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'play'
        ? [{ id: 'dog', label: 'Send the dog' }, { id: 'over', label: 'End the round' }, { id: 'catch', label: 'Gets caught', player: true }]
        : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'dog') {
      this.field.releaseDog();
      return;
    }
    if (action === 'over') {
      this.skip();
      return;
    }
    if (!player) return;
    if (action === 'catch') {
      const { sheep } = this.people.get(player) ?? {};
      const hunter = this.ctx.players.find((p) => p !== player && !this.people.get(p)?.aim);
      if (!sheep || sheep.aimed || !hunter) return;
      this.people.get(hunter)!.tags++;
      this.aim(hunter, sheep.index);
      return;
    }
    this.stop();
    this.scores.putFirst(player, TAG_POINTS);
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'reveal' || this.phase === 'scores';
  }

  private scene() {
    return this.phase === 'intro' || this.phase === 'final' ? this.phase : `${this.phase}-${this.round}`;
  }

  private tvData(): SheepTv {
    const jobs = [...this.people.values()].flatMap((me) => me.jobs);
    return {
      round: this.round + 1,
      rounds: ROUNDS,
      sheep: FLOCK,
      jobsDone: jobs.filter(jobDone).length,
      jobs: jobs.length,
      caught: this.caught,
      news: this.news,
      bell: this.bellUntil > 0,
      reveal: this.phase !== 'reveal' ? undefined : {
        flock: this.field.flock().slice(0, FLOCK * 3),
        players: [...this.people].flatMap(([p, me]) => (me.sheep ? [{ sheep: me.sheep.index, player: p.id }] : [])),
      },
    };
  }

  tvView(): SceneView<SheepTv> {
    const showsScores = this.phase === 'scores' || this.phase === 'final';
    return { scene: this.scene(), timer: this.timer(), data: showsScores ? (this.scores.tv() as any) : this.tvData() };
  }

  private phoneData(player: Player): SheepPhone | undefined {
    const me = this.people.get(player);
    return me && {
      sheep: me.sheep?.index,
      count: FLOCK,
      jobs: me.jobs.map((job) => {
        const total = job.steps[Math.min(job.step, job.steps.length - 1)].ms;
        return { text: jobText(job), done: jobDone(job), hold: me.holding === job ? { endsIn: total - job.held, total } : undefined };
      }),
      tags: me.tags,
      aim: me.aim?.sheep.index,
      closed: this.field.sheep.filter((s) => s.gone || s.innocent || s.aimed).map((s) => s.index),
      result: me.result,
    };
  }

  playerView(player: Player): SceneView<any> {
    const showsScores = this.phase === 'scores' || this.phase === 'final';
    return { scene: this.scene(), timer: this.timer(), data: showsScores ? this.scores.phone(player) : this.phoneData(player) };
  }
}

export const sheep: GameDefinition = {
  id: 'sheep',
  name: 'Sneaky Sheep',
  tagline: 'Hide among the sheep, and find the fake ones.',
  inspiredBy: 'Hidden in Plain Sight',
  min: 3,
  max: 8,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'hide', 'quick'],
  intro: 'sheepIntro',
  create: (ctx) => new SheepGame(ctx),
};
