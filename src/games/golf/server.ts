import { Ending } from '../../server/ending.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { flip, HOLES, type Hole } from './holes.ts';
import { findAll, findShot, RATE, shoot, type Shot } from './physics.ts';
import {
  ACE_POINTS, HOLES_PLAYED, LEAST_POINTS, MOST_STROKES, OVER_POINTS, PAR_POINTS, UNDER_POINTS, type BallView, type GolfPhone, type GolfTv,
} from './view.ts';

const HOLE_MS = 80_000;
const RESULT_MS = 4500;
/** From the end of a shot until the next one. */
const SETTLE_MS = 150;

interface Ball extends BallView {
  rolling: Step;
  result?: Shot;
}

class GolfGame extends TimedGame implements Game {
  private phase: 'intro' | 'hole' | 'final' = 'intro';
  private stage: GolfTv['stage'] = 'play';
  private number = 0;
  private map: string[] = [];
  private balls = new Map<Player, Ball>();
  private shots = 0;
  private strokes = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private holes: Hole[]) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'golf');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('golfIntro');
    this.step.hold(() => this.nextHole());
  }

  private get hole() {
    return this.holes[this.number - 1];
  }

  private nextHole() {
    this.phase = 'hole';
    this.stage = 'play';
    this.number++;
    markUsed('golf-holes', [this.hole]);
    this.map = flip(this.hole.map, Math.random() < 0.5, Math.random() < 0.5);
    const [at] = findAll(this.map, 'T');
    for (const p of this.ctx.players) this.balls.set(p, { at, strokes: 0, done: false, holed: false, rolling: new Step(this.ctx.clock) });
    this.board.newRound();
    this.ctx.music('island');
    this.ctx.sfx('whoosh');
    this.ctx.say(this.number === HOLES_PLAYED ? 'golfLast' : 'golfHole');
    this.collectCalmly(HOLE_MS, () => this.closeHole());
  }

  private play(player: Player, angle: number, power: number) {
    const ball = this.balls.get(player)!;
    if (ball.done || ball.result) return;
    const shot = shoot(this.map, ball.at, angle, power);
    ball.strokes++;
    ball.result = shot;
    ball.shot = { n: ++this.shots, path: shot.path, knocks: shot.knocks };
    ball.rolling.after((shot.path.length / 2 / RATE) * 1000 + SETTLE_MS, () => this.land(player, ball));
    this.ctx.push();
  }

  private land(player: Player, ball: Ball, quietly = false) {
    const { result, end } = ball.result!;
    ball.result = ball.shot = undefined;
    ball.at = end;
    if (result === 'cup') ball.done = ball.holed = true;
    else if (result === 'splash') ball.strokes++;
    if (ball.strokes >= MOST_STROKES) ball.done = true;
    if (quietly) return;
    if (!this.ctx.talking()) {
      if (ball.holed && ball.strokes === 1) this.ctx.say('golfAce', nameOf(player));
      else if (result === 'splash') this.ctx.say('golfSplash', nameOf(player));
      else if (ball.done && !ball.holed) this.ctx.say('golfEnough', nameOf(player));
    }
    this.ctx.push();
    this.advance();
  }

  private pointsOf(player: Player, { holed, strokes }: Ball) {
    if (!holed) return 0;
    const over = Math.max(strokes - (player.junior ? 1 : 0), 1) - this.hole.par;
    const points = PAR_POINTS - over * (over < 0 ? UNDER_POINTS : OVER_POINTS);
    return Math.max(LEAST_POINTS, points) + (strokes === 1 ? ACE_POINTS : 0);
  }

  private closeHole() {
    this.stop();
    this.stage = 'result';
    for (const [p, ball] of this.balls) {
      ball.rolling.cancel();
      if (ball.result) this.land(p, ball, true);
      ball.done = true;
      ball.gained = this.pointsOf(p, ball);
      this.board.award(p, ball.gained);
      this.strokes.set(p, (this.strokes.get(p) ?? 0) + (ball.holed ? ball.strokes : MOST_STROKES));
    }
    const nobody = ![...this.balls.values()].some((b) => b.holed);
    const spoken = nobody ? this.ctx.say('golfNobody') : this.ctx.talking();
    this.step.after(Math.max(RESULT_MS, spoken + 500), () => (this.number >= HOLES_PLAYED ? this.showFinal() : this.nextHole()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'golfWinner', loser: 'golfLoser', record: 'golfRecord', alone: 'golfAloneEnd' },
      (p) => `needed ${this.strokes.get(p) ?? 0} strokes for ${this.number} holes`);
  }

  protected isDone(player: Player) {
    return !!this.balls.get(player)?.done;
  }

  private get playing() {
    return this.phase === 'hole' && this.stage === 'play';
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.playing || action !== 'shoot' || !Array.isArray(value)) return;
    const [angle, power] = value;
    if (Number.isFinite(angle) && Number.isFinite(power)) this.play(player, angle, power);
  }

  autoplay(player: Player) {
    if (!this.playing || this.isDone(player) || this.balls.get(player)!.result || Math.random() < 0.6) return;
    const { angle, power } = findShot(this.map, this.balls.get(player)!.at, 12);
    this.play(player, angle, power);
  }

  devActions(): DevAction[] {
    if (!this.playing) return [];
    return [
      { id: 'sink', label: 'Finishes the hole', player: true },
      { id: 'over', label: 'End the hole' },
      { id: 'last', label: 'Last hole' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.playing) return;
    if (action === 'over') this.closeHole();
    else if (action === 'last') {
      this.stopBalls();
      this.number = HOLES_PLAYED - 1;
      this.nextHole();
    } else if (action === 'sink' && player && !this.isDone(player)) {
      const ball = this.balls.get(player)!;
      ball.rolling.cancel();
      ball.strokes ||= 1;
      ball.result = { path: [], knocks: [], end: findAll(this.map, 'O')[0], result: 'cup' };
      this.land(player, ball);
    } else if (action === 'game' && player) {
      this.stopBalls();
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  private stopBalls() {
    for (const { rolling } of this.balls.values()) rolling.cancel();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  dispose() {
    super.dispose();
    this.stopBalls();
  }

  private common() {
    const { name, par } = this.hole;
    return { stage: this.stage, number: this.number, name, par, map: this.map };
  }

  private ballOf(player: Player): BallView {
    const { at, strokes, shot, done, holed, gained } = this.balls.get(player)!;
    return { at, strokes, shot, done, holed, gained };
  }

  tvView(): SceneView<GolfTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return {
      scene: `hole-${this.number}`, timer: this.timer(),
      data: { ...this.common(), balls: this.ctx.players.map((p) => ({ id: p.id, score: this.board.of(p), ...this.ballOf(p) })) },
    };
  }

  playerView(player: Player): SceneView<GolfPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return {
      scene: `hole-${this.number}`, timer: this.timer(),
      data: { ...this.common(), ball: this.ballOf(player), color: this.ctx.players.indexOf(player) },
    };
  }
}

export const golf: GameDefinition<Hole[]> = {
  id: 'golf',
  name: 'Crazy Golf',
  tagline: 'Nine tiny holes. Everybody plays at once.',
  inspiredBy: 'mini golf',
  min: 1,
  max: 6,
  minutes: 12,
  party: 'rivals',
  tags: ['kids'],
  intro: 'golfIntro',
  prepare: () => ({ content: pickUnused('golf-holes', HOLES, HOLES_PLAYED).sort((a, b) => a.par - b.par), lines: [] }),
  create: (ctx, holes) => new GolfGame(ctx, holes),
};
