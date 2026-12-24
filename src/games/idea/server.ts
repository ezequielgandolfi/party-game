import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { saveRecord } from '../../server/records.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { LineKey } from '../../narration/lines.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { chooseNext, minigame, SHOUTS, type MinigameId } from './minigames.ts';
import {
  DOUBLE_FROM, LEVELS, POINTS, ROUNDS, ROUNDS_PER_LEVEL,
  type Best, type IdeaFinalPhone, type IdeaFinalTv, type IdeaPhone, type IdeaStage, type IdeaTv, type Result, type Turn,
} from './view.ts';

const FASTER_BY = 0.88;
/** Results travel over the network, so they may arrive a bit late. */
const DELAY_MS = 500;
/** A slow phone loses nothing. The round ends earlier when everybody has answered. */
const GRACE_MS = 1300;
const JUNIOR_TIME = 1.4;
const READY_MS = 1500;
/** The first time that a gesture comes up, there is more time to see how it works. */
const NEW_GESTURE_MS = 2400;
const RESULT_MS = 2600;
/** Accidents closer together than this share one sound. */
const SFX_GAP_MS = 350;
const ENDINGS = 3;

class IdeaGame extends TimedGame implements Game {
  private phase: 'intro' | 'arena' | 'final' = 'intro';
  private stage: IdeaStage = 'ready';
  private round = 0;
  private turn!: Turn;
  private played: MinigameId[] = [];
  private gestures = new Set<string>();
  private results = new Map<Player, Result>();
  private gained = new Map<Player, number>();
  private endings = new Map<Player, number>();
  private saved = new Map<Player, number>();
  private playingSince = 0;
  private lastSfx = 0;
  private board: Scoreboard;
  private bests: Best[] = [];

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
  }

  private get alone() {
    return this.ctx.players.length === 1;
  }

  private get level() {
    return Math.min(LEVELS - 1, Math.floor((this.round - 1) / ROUNDS_PER_LEVEL));
  }

  private get double() {
    return this.round >= DOUBLE_FROM;
  }

  private get faster() {
    return this.round > 1 && (this.round - 1) % ROUNDS_PER_LEVEL === 0;
  }

  private timeFor(player?: Player) {
    return Math.round(minigame(this.turn.kind).ms * FASTER_BY ** this.level * (player?.junior ? JUNIOR_TIME : 1));
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.step.after(this.ctx.say('ideaIntro') + 1000, () => this.begin());
  }

  private begin() {
    this.phase = 'arena';
    this.ctx.music('mayhem');
    this.nextRound();
  }

  private nextRound() {
    this.stop();
    this.round++;
    this.stage = 'ready';
    this.results.clear();
    this.gained.clear();
    this.board.newRound();
    const kind = chooseNext(this.played);
    this.played.push(kind);
    const { gesture, shouts, n } = minigame(kind);
    const { level } = this;
    this.turn = { kind, gesture, level, n: n?.(level) ?? 1, shout: shouts[Math.floor(Math.random() * shouts.length)], seed: Math.random() };
    for (const p of this.ctx.players) this.endings.set(p, Math.floor(Math.random() * ENDINGS));
    if (this.faster) {
      this.ctx.sfx('levelup');
      this.ctx.say(this.round === DOUBLE_FROM ? 'ideaDouble' : 'ideaFaster');
    } else this.ctx.sfx('whoosh');
    const known = this.gestures.has(gesture);
    this.gestures.add(gesture);
    this.step.after(Math.max(known ? READY_MS : NEW_GESTURE_MS, this.ctx.say({ text: this.turn.shout }) + 100), () => this.play());
    this.ctx.push();
  }

  private play() {
    this.stage = 'play';
    this.playingSince = Date.now();
    this.ctx.sfx('beep');
    this.collect(Math.max(...this.ctx.players.map((p) => this.timeFor(p))) + GRACE_MS, () => this.judge(), false);
  }

  private judge() {
    this.stop();
    this.stage = 'result';
    for (const p of this.ctx.players) if (!this.results.has(p)) this.settle(p, 'fail', 0);
    this.step.after(Math.max(RESULT_MS, this.comment() + 300), () => (this.round >= ROUNDS ? this.showFinal() : this.nextRound()));
    this.ctx.push();
  }

  /** `left` is the part of the player's own time that was left. */
  private settle(player: Player, result: Result, left: number) {
    this.results.set(player, result);
    if (result === 'win') this.saved.set(player, (this.saved.get(player) ?? 0) + 1);
    const bonus = minigame(this.turn.kind).steady ? POINTS.steady : Math.round((POINTS.speed * left) / 5) * 5;
    const points = (result === 'win' ? POINTS.saved + bonus : result === 'wrong' ? POINTS.wrong : 0) * (this.double ? 2 : 1);
    const gained = Math.max(points, -this.board.of(player));
    this.gained.set(player, gained);
    this.board.award(player, gained);
    if (result === 'win') this.ctx.sfx('good');
    else if (Date.now() - this.lastSfx > SFX_GAP_MS) {
      this.lastSfx = Date.now();
      this.ctx.sfx(minigame(this.turn.kind).sfx);
    }
  }

  private comment() {
    const { players } = this.ctx;
    const wrong = players.filter((p) => this.results.get(p) === 'wrong');
    if (this.round >= ROUNDS) return 0;
    if (wrong.length) return this.ctx.say('ideaTouched', nameOf(wrong[Math.floor(Math.random() * wrong.length)]));
    if (this.round % 3) return 0;
    const saved = players.filter((p) => this.results.get(p) === 'win').length;
    if (this.alone) return this.ctx.say(saved ? 'ideaAloneSaved' : 'ideaAloneFailed');
    const kind: LineKey = saved === players.length ? 'ideaAllSaved' : saved ? 'ideaSomeFailed' : 'ideaAllFailed';
    return this.ctx.say(kind);
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.board.newRound();
    this.bests = this.ctx.players.map((p) => {
      const score = this.board.of(p);
      const record = p.virtual ? { best: score, beaten: false } : saveRecord('idea', p.name, score);
      return { id: p.id, saved: this.saved.get(p) ?? 0, ...record };
    });
    if (!this.alone) {
      this.board.finale(this.ctx, this.step, 'ideaWinner', 'ideaLoser');
      return;
    }
    this.ctx.music('none');
    this.ctx.sfx('fanfare');
    this.ctx.say(this.bests[0].beaten ? 'ideaRecord' : 'ideaAloneEnd');
    this.ctx.push();
  }

  protected isDone(player: Player) {
    return this.results.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'arena' || this.stage !== 'play' || action !== 'result' || this.isDone(player)) return;
    const { result, left } = (value ?? {}) as { result?: unknown; left?: unknown };
    if (result !== 'win' && result !== 'fail' && result !== 'wrong') return;
    // A phone can't have more time left than there is.
    const most = 1 - (Date.now() - this.playingSince - DELAY_MS) / this.timeFor(player);
    this.settle(player, result, Math.max(0, Math.min(1, most, typeof left === 'number' && left > 0 ? left : 0)));
    this.ctx.push();
    this.advance();
  }

  autoplay(player: Player) {
    if (this.phase !== 'arena' || this.stage !== 'play' || this.isDone(player)) return;
    const { steady, gesture } = minigame(this.turn.kind);
    if (Math.random() > (steady ? 0.3 : 0.5)) return;
    const win = Math.random() < 0.85 - this.level * 0.06;
    this.action(player, 'result', { result: win ? 'win' : gesture === 'nothing' ? 'wrong' : 'fail', left: Math.random() * 0.7 });
  }

  devActions(): DevAction[] {
    if (this.phase !== 'arena') return [];
    return [
      { id: 'allsaved', label: 'Everybody is saved' },
      { id: 'allfail', label: 'Everybody fails' },
      { id: 'faster', label: 'Next speed' },
      { id: 'end', label: 'Last round' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'arena') return;
    if (action === 'faster' || action === 'end') {
      this.round = action === 'end' ? ROUNDS - 1 : Math.min(ROUNDS - 1, (this.level + 1) * ROUNDS_PER_LEVEL);
      this.nextRound();
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 100);
      this.showFinal();
    } else if (this.stage !== 'result' && (action === 'allsaved' || action === 'allfail')) {
      for (const p of this.ctx.players) if (!this.results.has(p)) this.settle(p, action === 'allsaved' ? 'win' : 'fail', 0.5);
      this.judge();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  tvView(): SceneView<IdeaTv | IdeaFinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: { ...this.board.tv(), bests: this.bests } };
    const { kind, shout, gesture, level } = this.turn;
    return {
      scene: 'arena',
      timer: this.timer(),
      data: {
        stage: this.stage, round: this.round, kind, shout, gesture, level, faster: this.faster, double: this.double,
        seats: this.ctx.players.map((p) => ({
          id: p.id, score: this.board.of(p), result: this.results.get(p), gained: this.gained.get(p), ending: this.endings.get(p)!,
        })),
      },
    };
  }

  playerView(player: Player): SceneView<IdeaPhone | IdeaFinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') {
      return { scene: 'final', data: { ...this.board.phone(player), best: this.bests.find((b) => b.id === player.id)!, alone: this.alone } };
    }
    return {
      scene: `${this.stage === 'ready' ? 'ready' : 'play'}-${this.round}`,
      data: {
        ...this.turn, stage: this.stage, round: this.round, ms: this.timeFor(player), double: this.double,
        score: this.board.of(player), result: this.results.get(player), gained: this.gained.get(player), ending: this.endings.get(player)!,
      },
    };
  }
}

export const idea: GameDefinition<undefined> = {
  id: 'idea',
  name: 'It Seemed Like a Good Idea',
  tagline: 'Tiny disasters. Save yourself, quickly.',
  min: 1,
  max: 10,
  minutes: 5,
  tags: ['kids', 'quick'],
  intro: 'ideaIntro',
  lines: SHOUTS,
  prepare: () => ({ content: undefined, lines: SHOUTS }),
  create: (ctx) => new IdeaGame(ctx),
};
