import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { shuffle } from '../../server/random.ts';
import { TimedGame } from '../../server/timed.ts';
import type { LineKey } from '../../narration/lines.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { isHard, KIND_IDS, makeChallenge, SHOUTS } from './challenges.ts';
import { LIVES, STREAK, type Challenge, type FiveFinalPhone, type FiveFinalTv, type FivePhone, type FiveStage, type FiveTv, type Result } from './view.ts';

const SLOWEST_MS = 5000;
const FASTEST_MS = 2300;
const FASTER_BY = 0.88;
const ROUNDS_PER_SPEED = 4;
/** Results travel over the network, so they may arrive a bit late. */
const GRACE_MS = 500;
const JUNIOR_TIME = 1.4;
const READY_MS = 1500;
const RESULT_MS = 1700;
const EASY_ROUNDS = 6;
const MOST_ROUNDS = 45;

class FiveGame extends TimedGame implements Game {
  private phase: 'intro' | 'arena' | 'final' = 'intro';
  private stage: FiveStage = 'ready';
  private round = 0;
  private challenge: Challenge = makeChallenge('target', 0);
  private deck: string[] = [];
  private lives = new Map<Player, number>();
  /** The round in which each player lost the last life. */
  private outIn = new Map<Player, number>();
  private streaks = new Map<Player, number>();
  private returned = new Set<Player>();
  private back = new Set<Player>();
  private results = new Map<Player, Result>();
  private wins = new Map<Player, number>();
  private podium?: Podium;

  constructor(ctx: GameContext) {
    super(ctx);
    for (const p of ctx.players) this.lives.set(p, LIVES);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('fiveIntro');
    this.step.hold(() => this.begin());
  }

  private begin() {
    this.phase = 'arena';
    this.ctx.music('tense');
    this.nextRound();
  }

  private get speed() {
    return Math.floor(Math.max(0, this.round - 1) / ROUNDS_PER_SPEED);
  }

  private timeFor(player?: Player) {
    const base = Math.max(FASTEST_MS, SLOWEST_MS * FASTER_BY ** this.speed) * this.challenge.pace;
    return Math.round(base * (player?.junior ? JUNIOR_TIME : 1));
  }

  private get alive() {
    return this.ctx.players.filter((p) => this.lives.get(p)! > 0);
  }

  private get faster() {
    return this.round > 1 && (this.round - 1) % ROUNDS_PER_SPEED === 0;
  }

  /** All kinds come up before any of them repeats. */
  private draw() {
    if (!this.deck.length) this.deck = shuffle(KIND_IDS);
    const at = this.round <= EASY_ROUNDS ? this.deck.findIndex((id) => !isHard(id)) : 0;
    return this.deck.splice(Math.max(0, at), 1)[0];
  }

  private nextRound() {
    this.stop();
    this.round++;
    this.stage = 'ready';
    this.results.clear();
    this.back.clear();
    this.challenge = makeChallenge(this.draw(), this.speed);
    if (this.faster) {
      this.ctx.sfx('levelup');
      this.ctx.say('fiveFaster');
    } else this.ctx.sfx('whoosh');
    this.step.after(Math.max(READY_MS, this.ctx.say({ text: this.challenge.text }) + 100), () => this.play());
    this.ctx.push();
  }

  private play() {
    this.stage = 'play';
    this.ctx.sfx('beep');
    const longest = Math.max(...this.ctx.players.map((p) => this.timeFor(p)));
    this.collect(longest + GRACE_MS, () => this.judge(), false);
  }

  private judge() {
    this.stop();
    this.stage = 'result';
    const { alive } = this;
    for (const p of this.ctx.players) if (!this.results.has(p)) this.results.set(p, 'fail');
    for (const p of this.ctx.players) if (this.results.get(p) === 'win') this.wins.set(p, (this.wins.get(p) ?? 0) + 1);
    const failed = alive.filter((p) => this.results.get(p) === 'fail');
    // A round that would leave nobody costs nothing.
    const spared = failed.length === alive.length && failed.every((p) => this.lives.get(p) === 1);
    if (!spared) for (const p of failed) this.lives.set(p, this.lives.get(p)! - 1);
    const out = spared ? [] : failed.filter((p) => !this.lives.get(p));
    for (const p of out) {
      this.outIn.set(p, this.round);
      this.streaks.set(p, 0);
    }
    this.countStreaks(out);
    const over = this.alive.length <= 1 || this.round >= MOST_ROUNDS;
    this.ctx.sfx(out.length ? 'damage' : failed.length ? 'timeup' : 'good');
    const spoken = this.comment(failed, out, alive.length, over);
    this.step.after(Math.max(RESULT_MS, spoken + 300), () => (over ? this.showFinal() : this.nextRound()));
    this.ctx.push();
  }

  /** Players who are out keep playing, and can win one life back. */
  private countStreaks(justOut: Player[]) {
    if (this.alive.length < 2) return;
    for (const p of this.ctx.players) {
      if (this.lives.get(p) || justOut.includes(p) || this.returned.has(p)) continue;
      const streak = this.results.get(p) === 'win' ? (this.streaks.get(p) ?? 0) + 1 : 0;
      this.streaks.set(p, streak);
      if (streak < STREAK) continue;
      this.lives.set(p, 1);
      this.outIn.delete(p);
      this.returned.add(p);
      this.back.add(p);
    }
  }

  private comment(failed: Player[], out: Player[], playing: number, over: boolean) {
    if (over) return 0;
    if (out.length) return this.ctx.say('fiveOut', ...out.slice(0, 3).map(nameOf));
    if (this.back.size) return this.ctx.say('fiveBack', ...[...this.back].slice(0, 2).map(nameOf));
    if (this.round % 3) return 0;
    const kind: LineKey = failed.length === playing ? 'fiveAllFailed' : failed.length ? 'fiveSomeFailed' : 'fiveAllGood';
    return this.ctx.say(kind);
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const rank = (p: Player) => (this.outIn.get(p) ?? MOST_ROUNDS + 1) + this.lives.get(p)! / 10;
    const ranking = [...this.ctx.players].sort((a, b) => rank(b) - rank(a));
    const places = ranking.map((player) => ({
      player,
      place: ranking.filter((p) => rank(p) > rank(player)).length + 1,
      note: `${this.wins.get(player) ?? 0} of ${this.round}`,
    }));
    this.podium = new Podium(places, `It lasted ${this.round} rounds`);
    this.podium.start(this.ctx, this.step, 'fiveWinner', 'fiveLoser');
  }

  protected isDone(player: Player) {
    return this.results.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'arena' || this.stage !== 'play' || action !== 'result' || this.isDone(player)) return;
    if (value !== 'win' && value !== 'fail') return;
    this.results.set(player, value);
    this.ctx.sfx(value === 'win' ? 'pop' : 'tock');
    this.ctx.push();
    this.advance();
  }

  autoplay(player: Player) {
    if (Math.random() < 0.45) this.action(player, 'result', Math.random() < 0.88 - this.speed * 0.05 ? 'win' : 'fail');
  }

  devActions(): DevAction[] {
    if (this.phase !== 'arena') return [];
    return [
      { id: 'allfail', label: 'Everybody fails' },
      { id: 'faster', label: 'Next speed' },
      { id: 'fail', label: 'Fails', player: true },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'arena') return;
    if (action === 'faster') {
      this.round = (this.speed + 1) * ROUNDS_PER_SPEED;
      this.nextRound();
      return;
    }
    if (action === 'game' && player) {
      for (const p of this.ctx.players) {
        if (p === player || !this.lives.get(p)) continue;
        this.lives.set(p, 0);
        this.outIn.set(p, this.round - Math.floor(Math.random() * 3));
      }
      this.lives.set(player, Math.max(1, this.lives.get(player)!));
      this.outIn.delete(player);
      this.showFinal();
      return;
    }
    if (this.stage === 'result') return;
    for (const p of this.ctx.players) this.results.set(p, action === 'allfail' || p === player ? 'fail' : 'win');
    this.judge();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  tvView(): SceneView<FiveTv | FiveFinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    const ended = this.stage === 'result';
    return {
      scene: 'arena',
      timer: this.timer(),
      data: {
        stage: this.stage,
        round: this.round,
        speed: this.speed,
        text: this.challenge.text,
        way: this.challenge.way,
        faster: this.faster,
        seats: this.ctx.players.map((p) => ({
          id: p.id,
          lives: this.lives.get(p)!,
          result: this.results.get(p),
          streak: this.canReturn(p) ? this.streaks.get(p) : undefined,
          back: ended && this.back.has(p),
        })),
      },
    };
  }

  private canReturn(player: Player) {
    return !this.lives.get(player) && !this.returned.has(player);
  }

  playerView(player: Player): SceneView<FivePhone | FiveFinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    return {
      scene: `${this.stage}-${this.round}`,
      data: {
        stage: this.stage,
        challenge: this.challenge,
        ms: this.timeFor(player),
        lives: this.lives.get(player)!,
        result: this.results.get(player),
        streak: this.streaks.get(player),
        canReturn: this.canReturn(player),
      },
    };
  }
}

export const five: GameDefinition<undefined> = {
  id: 'five',
  name: 'Five Seconds',
  tagline: 'Tiny challenges. Less and less time.',
  inspiredBy: 'WarioWare',
  min: 2,
  max: 10,
  minutes: 5,
  party: 'rivals',
  tags: ['kids', 'quick'],
  intro: 'fiveIntro',
  lines: SHOUTS,
  prepare: () => ({ content: undefined, lines: SHOUTS }),
  create: (ctx) => new FiveGame(ctx),
};
