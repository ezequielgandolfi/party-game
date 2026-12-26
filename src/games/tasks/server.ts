import { randomBytes } from 'node:crypto';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { PLACEHOLDERS } from './placeholders.ts';
import { TASKS, type Task } from './tasks.ts';
import type { TasksPhone, TasksTv } from './view.ts';

const SHOOT_MS = 90_000;
const VOTE_MS = 45_000;
const SHOW_MS = 4500;
const DRUMROLL_MS = 2100;
/** After the time is up, for photos that are already on their way. */
const LATE_MS = 8000;
/** Phones often lose the connection while the camera is open. */
const CAMERA_MS = 40_000;
const MEDALS = [300, 100];
const MAX_ROUNDS = 5;

const roundsFor = (players: number) => (players <= 3 ? MAX_ROUNDS : players <= 6 ? 4 : 3);

type Phase = 'intro' | 'shoot' | 'show' | 'vote' | 'reveal' | 'scores' | 'final';

interface Photo {
  id: string;
  author: Player;
  data: Buffer;
}

interface Content {
  any: Task[];
  easy: Task[];
}

export class TasksGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private round = -1;
  private photos: Photo[] = [];
  private finished = new Set<Player>();
  private sending = new Set<Player>();
  private late = false;
  private showing = 0;
  /** Photo ids for the gold and silver medal. */
  private votes = new Map<Player, string[]>();
  private revealed = false;
  private leftAt = new Map<Player, number>();
  private camera = new Step(this.ctx.clock);
  private scores: Scoreboard;
  private tasks: Task[];

  constructor(ctx: GameContext, content: Content) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    this.tasks = ctx.players.some((p) => p.junior) ? content.easy : content.any;
  }

  private get rounds() {
    return roundsFor(this.ctx.players.length);
  }

  private get last() {
    return this.round >= this.rounds - 1;
  }

  private get multiplier() {
    return this.last ? 2 : 1;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('tasksIntro');
    this.step.hold(() => this.startShooting());
  }

  private startShooting() {
    this.round++;
    this.phase = 'shoot';
    this.photos = [];
    this.finished.clear();
    this.sending.clear();
    this.votes.clear();
    this.late = false;
    this.revealed = false;
    this.scores.newRound();
    const task = this.tasks[this.round];
    markUsed('tasks', [task]);
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    const spoken = this.ctx.say(this.last ? 'tasksLast' : 'tasksGo', { text: task.id });
    for (const p of this.ctx.players) this.ctx.buzz(p, 200);
    this.collect(SHOOT_MS + spoken, () => this.develop());
  }

  private develop() {
    this.camera.cancel();
    if (!this.sending.size) {
      this.openGallery();
      return;
    }
    this.late = true;
    this.step.after(LATE_MS, () => this.openGallery());
    this.ctx.push();
  }

  private photoOf = (player: Player) => this.photos.find((p) => p.author === player);

  upload(player: Player, data: Buffer) {
    this.sending.delete(player);
    if (this.phase !== 'shoot') return;
    this.photos = [...this.photos.filter((p) => p.author !== player), { id: randomBytes(8).toString('hex'), author: player, data }];
    this.finished.delete(player);
    this.ctx.sfx('shutter');
    if (this.late && !this.sending.size) this.openGallery();
    else this.ctx.push();
  }

  photo(id: string) {
    return this.photos.find((p) => p.id === id)?.data;
  }

  private openGallery() {
    this.stop();
    this.phase = 'show';
    this.late = false;
    this.photos = shuffle(this.photos);
    this.ctx.music('none');
    if (!this.photos.length) {
      this.ctx.sfx('timeup');
      this.showing = -1;
      this.step.after(Math.max(4000, this.ctx.say('tasksNone') + 1000), () => this.showScores());
      this.ctx.push();
      return;
    }
    this.show(0);
  }

  private show(index: number) {
    if (index >= this.photos.length) {
      if (this.photos.length > 1) this.startVote();
      else this.startReveal();
      return;
    }
    this.showing = index;
    this.ctx.sfx('shutter');
    const comment = this.photos.length <= 5 || index % 2 === 0;
    const spoken = comment ? this.ctx.say('tasksPhoto') : 0;
    this.step.after(Math.max(SHOW_MS, spoken + 1000), () => this.show(index + 1));
    this.ctx.push();
  }

  private others = (player: Player) => this.photos.filter((p) => p.author !== player);
  private medalsOf = (player: Player) => Math.min(MEDALS.length, this.others(player).length);

  private startVote() {
    this.phase = 'vote';
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.collect(VOTE_MS + this.ctx.say('tasksVote'), () => this.startReveal());
  }

  private vote(player: Player, value: unknown) {
    if (!Array.isArray(value) || this.votes.has(player) || value.length !== this.medalsOf(player)) return;
    const allowed = this.others(player).map((p) => p.id);
    if (new Set(value).size !== value.length || !value.every((id) => allowed.includes(id))) return;
    this.votes.set(player, value);
    this.submitted();
  }

  private count = (photo: Photo, medal: number) => [...this.votes.values()].filter((v) => v[medal] === photo.id).length;

  private points(photo: Photo) {
    // Alone in the gallery, there's nothing to compare it with.
    const medals = this.photos.length === 1 ? MEDALS[0] : MEDALS.reduce((sum, value, i) => sum + value * this.count(photo, i), 0);
    return medals * this.multiplier;
  }

  private get best() {
    const most = Math.max(1, ...this.photos.map((p) => this.points(p)));
    return this.photos.filter((p) => this.points(p) === most);
  }

  private startReveal() {
    this.phase = 'reveal';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(DRUMROLL_MS, () => {
      this.revealed = true;
      for (const photo of this.photos) if (this.points(photo)) this.scores.award(photo.author, this.points(photo));
      const names = this.best.map((p) => nameOf(p.author));
      this.ctx.sfx('truth');
      const spoken = names.length ? this.ctx.say(this.photos.length === 1 ? 'tasksOnly' : 'tasksBest', ...names) : 0;
      this.step.after(Math.max(6500, spoken + 2500), () => this.showScores());
      this.ctx.push();
    });
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    const spoken = this.last ? 0 : this.ctx.say('tasksScores');
    this.step.after(Math.max(5000, spoken + 1500), () => (this.last ? this.showFinal() : this.startShooting()));
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.photos = [];
    this.scores.finale(this.ctx, this.step, 'tasksWinner', 'tasksLoser');
  }

  protected isDone(player: Player) {
    return this.phase === 'vote' ? this.votes.has(player) : this.finished.has(player);
  }

  /** Whoever just left may only have the camera open. */
  protected advance() {
    if (this.phase === 'shoot') {
      const since = this.ctx.clock.now() - CAMERA_MS;
      const away = this.ctx.players.filter((p) => !p.connected && !this.isDone(p)).map((p) => this.leftAt.get(p) ?? 0);
      const recent = away.filter((at) => at > since);
      if (recent.length) {
        this.camera.after(Math.max(...recent) - since, () => this.advance());
        return;
      }
      if (this.sending.size) return;
    }
    super.advance();
  }

  presence(player: Player) {
    if (!player.connected) this.leftAt.set(player, this.ctx.clock.now());
    super.presence(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'vote' && action === 'vote') this.vote(player, value);
    if (this.phase !== 'shoot' || this.late) {
      if (action === 'failed' && this.sending.delete(player) && this.late && !this.sending.size) this.openGallery();
      return;
    }
    if (action === 'sending') {
      this.sending.add(player);
      this.finished.delete(player);
      this.ctx.push();
    } else if (action === 'failed') {
      this.sending.delete(player);
      this.advance();
    } else if (action === 'done' && !this.finished.has(player) && !this.sending.has(player)) {
      this.finished.add(player);
      this.submitted();
    }
  }

  private placeholder(player: Player) {
    this.upload(player, Buffer.from(pick(PLACEHOLDERS), 'base64'));
  }

  autoplay(player: Player) {
    if (this.phase === 'shoot' && !this.late && !this.finished.has(player)) {
      if (Math.random() > 0.12) return;
      if (this.photoOf(player)) this.action(player, 'done', undefined);
      else this.placeholder(player);
    } else if (this.phase === 'vote' && !this.votes.has(player) && Math.random() < 0.3) {
      this.vote(player, shuffle(this.others(player)).slice(0, this.medalsOf(player)).map((p) => p.id));
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'shoot' && !this.late ? [{ id: 'photos', label: 'Finish all photos' }] : []),
      ...(this.phase === 'shoot' || this.phase === 'show' || this.phase === 'vote' ? [{ id: 'round', label: 'Wins the round', player: true }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    if (action === 'photos') {
      for (const p of this.ctx.players) if (!this.photoOf(p)) this.placeholder(p);
      this.openGallery();
      return;
    }
    if (!winner) return;
    this.stop();
    this.camera.cancel();
    this.ctx.music('none');
    if (this.phase !== 'scores') this.scores.fakeRound(winner, 2 * MEDALS[0]);
    if (action === 'round') {
      this.showScores();
      return;
    }
    this.scores.putFirst(winner, MEDALS[0]);
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  dispose() {
    super.dispose();
    this.camera.cancel();
    this.photos = [];
  }

  private scene() {
    return this.phase === 'intro' || this.phase === 'final' ? this.phase : `${this.phase}-${this.round}`;
  }

  tvView(): SceneView<TasksTv> {
    const best = this.revealed ? this.best : [];
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        round: this.round + 1,
        rounds: this.rounds,
        multiplier: this.multiplier,
        task: this.tasks[this.round]?.id ?? '',
        done: this.ctx.players.filter((p) => (this.phase === 'shoot' ? this.photoOf(p) : this.isDone(p))).map((p) => p.id),
        photos: this.phase === 'shoot' ? [] : this.photos.map((p) => ({
          id: p.id,
          author: this.revealed ? p.author.id : undefined,
          gold: this.revealed ? this.count(p, 0) : 0,
          silver: this.revealed ? this.count(p, 1) : 0,
          points: this.revealed ? this.points(p) : 0,
          best: best.includes(p),
        })),
        showing: this.showing,
        late: this.late,
      },
    };
  }

  playerView(player: Player): SceneView<TasksPhone> {
    const mine = this.photoOf(player);
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        task: this.tasks[this.round]?.id ?? '',
        photo: mine?.id,
        finished: this.finished.has(player),
        late: this.late,
        others: this.phase === 'vote' ? this.others(player).map((p) => p.id) : [],
        medals: this.medalsOf(player),
        given: this.votes.get(player),
        points: mine && this.revealed ? this.points(mine) : 0,
      },
    };
  }
}

export const tasks: GameDefinition<Content> = {
  id: 'tasks',
  name: 'Silly Tasks',
  tagline: 'Photograph something ridiculous. Win medals.',
  inspiredBy: 'Taskmaster',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'rivals',
  tags: ['kids', 'draw', 'quick'],
  intro: 'tasksIntro',
  lines: TASKS.map((t) => t.id),
  prepare: () => {
    const content = { any: pickUnused('tasks', TASKS, MAX_ROUNDS), easy: pickUnused('tasks', TASKS.filter((t) => t.easy), MAX_ROUNDS) };
    return { content, lines: content.any.flatMap((t, i) => [t.id, content.easy[i].id]) };
  },
  create: (ctx, content) => new TasksGame(ctx, content),
};
