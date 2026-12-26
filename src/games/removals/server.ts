import { Ending } from '../../server/ending.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { drop, findDrop, heightOf, left, mostAside, RATE, ride, type Outcome, type Pose } from './physics.ts';
import { newLoad, type PieceId } from './pieces.ts';
import {
  BROKEN_COST, HIGHEST_BONUS, JUNIOR_EXTRA, PLATFORMS, type Aim, type FallView, type LiftView, type RemovalsPhone, type RemovalsTv,
} from './view.ts';

const STACK_MS = 110_000;
const RESULT_MS = 6500;
/** From when everything is still until the next piece. */
const PAUSE_MS = 150;
/** How hard Norbert starts and stops the lift on each floor. */
const ROUGH = [0.07, 0.09, 0.11];
const TALL = 450;

interface Lift {
  width: number;
  pile: Pose[];
  height: number;
  placed: number;
  broken: number;
  closed: boolean;
  falling: Step;
  outcome?: Outcome;
  fall?: FallView;
  before?: Pose[];
  praised: boolean;
  gained?: number;
}

class RemovalsGame extends TimedGame implements Game {
  private phase: 'intro' | 'floor' | 'final' = 'intro';
  private stage: RemovalsTv['stage'] = 'stack';
  private floor = 0;
  private load: PieceId[] = [];
  private lifts = new Map<Player, Lift>();
  private falls = 0;
  private highest = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private loads: PieceId[][]) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'removals');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('removalsIntro');
    this.step.hold(() => this.nextFloor());
  }

  private nextFloor() {
    this.phase = 'floor';
    this.stage = 'stack';
    this.load = this.loads[this.floor];
    const width = PLATFORMS[this.floor];
    this.floor++;
    for (const p of this.ctx.players) {
      this.lifts.set(p, { width: width + (p.junior ? JUNIOR_EXTRA : 0), pile: [], height: 0, placed: 0, broken: 0, closed: false, falling: new Step(this.ctx.clock), praised: false });
    }
    this.board.newRound();
    this.ctx.music('lounge');
    this.ctx.sfx('lift');
    this.ctx.say(this.floor === PLATFORMS.length ? 'removalsLast' : 'removalsFloor');
    this.collectCalmly(STACK_MS, () => this.startRide());
  }

  /** Gets what `how` makes of the next piece. */
  private place(player: Player, how: (lift: Lift, id: PieceId) => Outcome) {
    const lift = this.lifts.get(player)!;
    if (lift.outcome || this.isDone(player)) return;
    this.move(lift, how(lift, this.load[lift.placed++]), () => this.land(player, lift));
    this.ctx.push();
  }

  private move(lift: Lift, outcome: Outcome, then: () => void) {
    lift.outcome = outcome;
    lift.fall = { n: ++this.falls, ...outcome.path };
    // Where everything starts is the first frame of its path.
    const start = new Map(outcome.path.moves.map((m) => [m.piece, m.at]));
    lift.before = outcome.end.map((pose, i) => {
      const at = start.get(i);
      return at ? { id: pose.id, x: at[0], y: at[1], a: at[2] } : pose;
    });
    lift.falling.after((outcome.path.frames / RATE) * 1000 + PAUSE_MS, then);
  }

  /** The end of a fall. */
  private rest(lift: Lift) {
    const { outcome } = lift;
    if (!outcome) return 0;
    lift.falling.cancel();
    lift.pile = left(outcome);
    lift.height = heightOf(lift.pile);
    lift.broken += outcome.lost.length;
    lift.outcome = lift.fall = lift.before = undefined;
    return outcome.lost.length;
  }

  private land(player: Player, lift: Lift) {
    const lost = this.rest(lift);
    if (lost) this.ctx.sfx('crash');
    if (!this.ctx.talking()) {
      if (lost) this.ctx.say('removalsCrash', nameOf(player));
      else if (!lift.praised && lift.height >= TALL) {
        lift.praised = true;
        this.ctx.say('removalsTall', nameOf(player));
      }
    }
    this.ctx.push();
    this.advance();
  }

  private startRide() {
    this.stop();
    this.stage = 'ride';
    this.ctx.music('tense');
    this.ctx.sfx('door');
    for (const lift of this.lifts.values()) {
      this.rest(lift);
      lift.closed = true;
    }
    this.ctx.push();
    this.step.after(this.ctx.say('removalsRide') + 300, () => {
      this.ctx.sfx('lift');
      let frames = 0;
      for (const lift of this.lifts.values()) {
        const outcome = ride(lift.pile, lift.width, ROUGH[this.floor - 1]);
        this.move(lift, outcome, () => {});
        frames = Math.max(frames, outcome.path.frames);
      }
      this.step.after((frames / RATE) * 1000 + 500, () => this.arrive());
      this.ctx.push();
    });
  }

  private arrive() {
    this.stage = 'result';
    this.ctx.music('none');
    let lost = 0;
    for (const lift of this.lifts.values()) lost += this.rest(lift);
    const top = this.top();
    for (const [p, lift] of this.lifts) {
      const { height } = lift;
      const bonus = this.ctx.players.length > 1 && height === top && top ? HIGHEST_BONUS : 0;
      lift.gained = Math.max(0, height + bonus - BROKEN_COST * lift.broken);
      this.board.award(p, lift.gained);
      this.highest.set(p, Math.max(this.highest.get(p) ?? 0, height));
    }
    this.ctx.sfx(lost ? 'crash' : 'ding');
    const spoken = this.ctx.say(lost ? 'removalsRideBroke' : 'removalsRideFine');
    this.step.after(Math.max(RESULT_MS, spoken + 800), () => (this.floor >= PLATFORMS.length ? this.showFinal() : this.nextFloor()));
    this.ctx.push();
  }

  private top() {
    return Math.max(...[...this.lifts.values()].map((l) => l.height));
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'removalsWinner', loser: 'removalsLoser', record: 'removalsRecord', alone: 'removalsAloneEnd' },
      (p) => `reached ${this.highest.get(p) ?? 0} cm with one pile`);
  }

  protected isDone(player: Player) {
    const lift = this.lifts.get(player);
    return !lift || (!lift.outcome && (lift.closed || lift.placed >= this.load.length));
  }

  private get stacking() {
    return this.phase === 'floor' && this.stage === 'stack' && this.collecting;
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.stacking || this.isDone(player)) return;
    const lift = this.lifts.get(player)!;
    if (action === 'close' && lift.pile.length && !lift.outcome) {
      lift.closed = true;
      this.submitted();
      return;
    }
    if (!Array.isArray(value) || value[2] !== lift.placed) return;
    const [x, turn] = value;
    if (!Number.isFinite(x) || ![0, 1, 2, 3].includes(turn)) return;
    if (action === 'drop') this.place(player, ({ pile, width }, id) => drop(pile, width, id, x, turn));
    else if (action === 'aim') {
      const side = mostAside(lift.width);
      this.ctx.stream([this.ctx.players.indexOf(player), Math.max(-side, Math.min(side, Math.round(x))), turn] satisfies Aim);
    }
  }

  autoplay(player: Player) {
    if (!this.stacking || this.isDone(player) || Math.random() < 0.5) return;
    this.place(player, ({ pile, width }, id) => findDrop(pile, width, id, 2));
  }

  devActions(): DevAction[] {
    if (!this.stacking) return [];
    return [
      { id: 'piece', label: 'Places one piece well', player: true },
      { id: 'ride', label: 'Start the lift' },
      { id: 'last', label: 'Last floor' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.stacking) return;
    if (action === 'piece' && player && !this.isDone(player)) {
      this.rest(this.lifts.get(player)!);
      this.place(player, ({ pile, width }, id) => findDrop(pile, width, id, 30));
    } else if (action === 'ride') this.startRide();
    else if (action === 'last') {
      this.stopFalls();
      this.floor = PLATFORMS.length - 1;
      this.nextFloor();
    } else if (action === 'game' && player) {
      this.stopFalls();
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  private stopFalls() {
    for (const { falling } of this.lifts.values()) falling.cancel();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  dispose() {
    super.dispose();
    this.stopFalls();
  }

  private liftOf(player: Player): LiftView {
    const { width, pile, height, before, fall, placed, broken, closed, gained } = this.lifts.get(player)!;
    return {
      width, pile: before ?? pile, fall, load: closed ? [] : this.load.slice(placed), height, broken,
      done: this.stage === 'stack' && this.isDone(player), gained,
    };
  }

  tvView(): SceneView<RemovalsTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    const top = this.top();
    return {
      scene: `floor-${this.floor}`, timer: this.timer(),
      data: {
        stage: this.stage, floor: this.floor,
        lifts: this.ctx.players.map((p) => {
          const lift = this.liftOf(p);
          return { id: p.id, score: this.board.of(p), best: top > 0 && lift.height === top, ...lift };
        }),
      },
    };
  }

  playerView(player: Player): SceneView<RemovalsPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return { scene: `floor-${this.floor}`, timer: this.timer(), data: { stage: this.stage, floor: this.floor, lift: this.liftOf(player) } };
  }
}

function newLoads() {
  const loads: PieceId[][] = [];
  for (const _ of PLATFORMS) loads.push(newLoad(loads.flat()));
  return loads;
}

export const removals: GameDefinition<PieceId[][]> = {
  id: 'removals',
  name: 'Wobbly Removals',
  tagline: 'Stack the furniture. Hope that nobody breathes.',
  inspiredBy: 'Tricky Towers',
  min: 1,
  max: 8,
  minutes: 8,
  party: 'rivals',
  tags: ['kids', 'risk'],
  intro: 'removalsIntro',
  prepare: () => ({ content: newLoads(), lines: [] }),
  create: (ctx, loads) => new RemovalsGame(ctx, loads),
};
