import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { bestChoice, choicesFor, climb, GROUND, HEIGHTS, shouldStop, type Climb, type Position } from './ladders.ts';
import { LADDER_POINTS, NORBERT, STEP_POINTS, WIN_POINTS, type RollPhone, type RollView } from './view.ts';

const CHOOSE_MS = 30_000;
/** How long the dice tumble on the TV. */
const ROLL_MS = 1300;
const LOOK_MS = 1600;
const WON_MS = 4500;
/** With more players than this, two ladders are enough. */
const LONG_GAME = 3;
const die = () => 1 + Math.floor(Math.random() * 6);

/** A player, or Norbert himself. */
interface Seat {
  id: string;
  player?: Player;
  safe: Climb;
}

class RollGame extends TurnGame implements Game {
  private phase: 'intro' | 'climb' | 'final' = 'intro';
  private stage: RollView['stage'] = 'roll';
  private seats: Seat[];
  private seat: Seat;
  private owners: (Seat | undefined)[] = HEIGHTS.map(() => undefined);
  private goal: number;
  private now = new Map<number, number>();
  private dice = [1, 1, 1, 1];
  private choices: number[][] = [];
  private picked?: number[];
  private rolls = 0;
  private inTurn = 0;
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'roll');
    this.seats = shuffle(ctx.players).map((player) => ({ id: player.id, player, safe: GROUND }));
    if (this.seats.length === 1) this.seats.push({ id: NORBERT, safe: GROUND });
    this.seat = this.seats[0];
    this.goal = this.seats.length > LONG_GAME ? 2 : 3;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('rollIntro');
    this.step.hold(() => {
      this.phase = 'climb';
      this.ctx.music('swing');
      this.beginTurn(this.seat);
    });
  }

  private get position(): Position {
    return { safe: this.seat.safe, now: this.now, closed: new Set(this.owners.flatMap((o, i) => (o ? [i] : []))) };
  }

  private ladders = (seat: Seat) => this.owners.filter((o) => o === seat).length;

  private remark(line: LineKey, own: LineKey, chance = 1) {
    if (this.ctx.talking() || Math.random() > chance) return;
    if (this.seat.player) this.ctx.say(line, nameOf(this.seat.player));
    else this.ctx.say(own);
  }

  private beginTurn(seat: Seat) {
    this.seat = seat;
    this.now = new Map();
    this.inTurn = 0;
    if (!seat.player && !this.ctx.talking()) this.ctx.say('rollMine');
    this.roll();
  }

  private roll() {
    this.stop();
    this.stage = 'roll';
    this.rolls++;
    this.inTurn++;
    this.picked = undefined;
    this.dice = [die(), die(), die(), die()];
    this.choices = choicesFor(this.position, this.dice);
    this.ctx.sfx('dice');
    this.step.after(ROLL_MS, () => this.rolled());
    this.ctx.push();
  }

  private rolled() {
    if (!this.choices.length) {
      this.fall();
      return;
    }
    this.stage = 'choose';
    this.ask(CHOOSE_MS, () => this.pick(bestChoice(this.position, this.choices)));
  }

  /** Waits for the player, or shortly, so that everybody can see what Norbert does. */
  private ask(ms: number, otherwise: () => void) {
    const alone = this.ctx.players.length === 1;
    // Whoever plays alone has many minutes, so without an answer they are gone.
    if (this.seat.player) this.waitFor(this.seat.player, ms, alone ? () => this.showFinal() : otherwise);
    else {
      this.step.after(Math.max(LOOK_MS, this.ctx.talking()), otherwise);
      this.ctx.push();
    }
  }

  private pick(ladders: number[]) {
    this.stop();
    this.now = climb(this.position, ladders).now;
    this.picked = ladders;
    this.stage = 'decide';
    this.ctx.sfx('card');
    if (this.inTurn > 5 && !this.ctx.talking() && this.seat.player && Math.random() < 0.5) this.ctx.say('rollGreedy', nameOf(this.seat.player));
    this.ask(CHOOSE_MS, () => (this.seat.player || shouldStop(this.position) ? this.settle() : this.roll()));
  }

  private fall() {
    this.stop();
    this.stage = 'fall';
    this.ctx.sfx('fall');
    this.remark('rollFall', 'rollMineFall');
    this.endTurn(2200);
  }

  /** Stops, so nobody can take these steps away any more. */
  private settle() {
    this.stop();
    this.stage = 'safe';
    const { seat } = this;
    const steps = [...this.now].reduce((sum, [l, height]) => sum + height - seat.safe[l], 0);
    seat.safe = seat.safe.map((height, l) => this.now.get(l) ?? height);
    const done = [...this.now].filter(([l, height]) => height >= HEIGHTS[l]).map(([l]) => l);
    for (const l of done) {
      this.owners[l] = seat;
      for (const other of this.seats) if (other !== seat) other.safe = other.safe.map((height, i) => (i === l ? 0 : height));
    }
    this.ctx.sfx(done.length ? 'levelup' : 'latch');
    if (this.ladders(seat) >= this.goal) this.win();
    else {
      if (done.length) this.remark('rollLadder', 'rollMineLadder');
      else if (steps <= 3) this.remark('rollSafe', 'rollMineSafe', 0.5);
      this.endTurn(1500);
    }
  }

  private endTurn(ms: number) {
    const next = this.seats[(this.seats.indexOf(this.seat) + 1) % this.seats.length];
    this.step.after(Math.max(ms, this.ctx.talking() + 300), () => this.beginTurn(next));
    this.ctx.push();
  }

  private win() {
    this.stop();
    this.stage = 'won';
    if (this.seat.player) this.board.award(this.seat.player, WIN_POINTS);
    else this.ctx.say('rollNorbert');
    this.step.after(Math.max(WON_MS, this.ctx.talking() + 500), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    for (const seat of this.seats) {
      const steps = seat.safe.reduce((sum, height, l) => sum + (this.owners[l] ? 0 : height), 0);
      if (seat.player) this.board.award(seat.player, this.ladders(seat) * LADDER_POINTS + steps * STEP_POINTS);
    }
    const norbert = this.seats.find((s) => !s.player);
    this.ending.start(this.step, { winner: 'rollWinner', loser: 'rollLoser', record: 'rollRecord', alone: 'rollAloneEnd' }, (p) => {
      const mine = this.ladders(this.seats.find((s) => s.player === p)!);
      return `finished ${mine} ${mine === 1 ? 'ladder' : 'ladders'}${norbert ? `, and Norbert ${this.ladders(norbert)}` : ''}`;
    });
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'climb' || !this.mayAct(player)) return;
    if (this.stage === 'choose' && action === 'pick') {
      const choice = this.choices[value as number];
      if (choice) this.pick(choice);
    } else if (this.stage === 'decide' && action === 'roll') this.roll();
    else if (this.stage === 'decide' && action === 'stop') this.settle();
  }

  autoplay(player: Player) {
    if (this.phase !== 'climb' || !this.mayAct(player) || Math.random() < 0.4) return;
    if (this.stage === 'choose') this.action(player, 'pick', this.choices.indexOf(bestChoice(this.position, this.choices)));
    else this.action(player, shouldStop(this.position) ? 'stop' : 'roll', undefined);
  }

  devActions(): DevAction[] {
    if (this.phase !== 'climb') return [];
    return [
      { id: 'fall', label: 'Fall now' },
      { id: 'near', label: 'Nearly at every top', player: true },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'climb' || this.stage === 'won') return;
    const seat = this.seats.find((s) => s.player === player);
    if (action === 'fall') this.fall();
    else if (action === 'near' && seat) {
      seat.safe = seat.safe.map((height, l) => (this.owners[l] ? height : HEIGHTS[l] - 1));
      this.now.clear();
      this.roll();
    } else if (action === 'game' && seat) {
      this.seat = seat;
      this.now.clear();
      HEIGHTS.forEach((_, l) => l < this.goal && (this.owners[l] = seat));
      this.win();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private view(): RollView {
    return {
      stage: this.stage, rolls: this.rolls, who: this.seat.id, dice: this.dice, choices: this.stage === 'roll' ? [] : this.choices, picked: this.picked,
      now: [...this.now], owners: this.owners.map((o) => o?.id ?? null), goal: this.goal,
      seats: this.seats.map((s) => ({ id: s.id, safe: s.safe, ladders: this.ladders(s) })),
    };
  }

  tvView(): SceneView<RollView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return { scene: 'climb', timer: this.timer(), data: this.view() };
  }

  playerView(player: Player): SceneView<RollPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return { scene: 'climb', timer: this.timer(), data: { ...this.view(), mine: this.seat.player === player } };
  }
}

export const roll: GameDefinition<undefined> = {
  id: 'roll',
  name: 'One More Roll',
  tagline: 'Climb with dice, and stop before you fall. You will not.',
  inspiredBy: 'Can\'t Stop',
  min: 1,
  max: 6,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'dice', 'risk'],
  intro: 'rollIntro',
  create: (ctx) => new RollGame(ctx),
};
