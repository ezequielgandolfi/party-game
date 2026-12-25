import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { anyMove, bestMove, DAYS, DAYS_IN_ALL, earnings, EMPTY, newOffers, put, realLuck, sleep, TARGETS, total, type Machine } from './machine.ts';
import type { VendingPhone, VendingSeat, VendingStep, VendingTv } from './view.ts';

const CHOOSE_MS = 50_000;
const PAY_MS = 3600;
const RENT_MS = 5000;
/** What a machine must earn in a day before Norbert mentions it, by week. */
const PROUD = [15, 40, 70, 110, 160];

interface Seat {
  machine: Machine;
  earned: number;
  reached: number;
  move?: VendingSeat['move'];
  coins?: number[];
  gone?: number[];
  enough?: boolean;
  taken?: string;
  praised?: number;
}

class VendingGame extends TimedGame implements Game {
  private phase: 'intro' | 'machine' | 'final' = 'intro';
  private stage: VendingStep['stage'] = 'choose';
  private week = 0;
  private day = 0;
  private offers: string[] = [];
  private seats: Map<Player, Seat>;
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.seats = new Map(ctx.players.map((p) => [p, { machine: EMPTY, earned: 0, reached: 0 }]));
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'vending');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('vendingIntro');
    this.step.hold(() => this.nextWeek());
  }

  private get alone() {
    return this.ctx.players.length === 1;
  }

  private nextWeek() {
    this.phase = 'machine';
    this.day = 0;
    this.board.newRound();
    for (const seat of this.seats.values()) Object.assign(seat, { earned: 0, enough: undefined, taken: undefined });
    this.ctx.music('lounge');
    this.ctx.say(this.week === TARGETS.length - 1 ? 'vendingLast' : 'vendingWeek');
    this.nextDay();
  }

  private nextDay() {
    this.stage = 'choose';
    this.offers = newOffers(this.week, this.offers);
    for (const seat of this.seats.values()) Object.assign(seat, { move: undefined, coins: undefined, gone: undefined });
    this.ctx.sfx('whoosh');
    this.collectCalmly(CHOOSE_MS, () => (this.alone && !this.isDone(this.ctx.players[0]) ? this.showFinal() : this.pay()));
  }

  private pay() {
    this.stop();
    this.stage = 'pay';
    let eaten: Player | undefined;
    let proud: Player | undefined;
    for (const [p, seat] of this.seats) {
      const before = seat.machine;
      seat.coins = earnings(before, realLuck);
      const coins = total(seat.coins);
      seat.earned += coins;
      this.board.award(p, coins);
      const night = sleep(before);
      seat.gone = night.gone;
      if (night.gone.some((place) => !night.machine[place])) eaten = p;
      if (coins >= PROUD[this.week] && seat.praised !== this.week) {
        seat.praised = this.week;
        proud = p;
      }
    }
    this.ctx.sfx('till');
    if (proud) this.remark('vendingProud', proud);
    else if (eaten && Math.random() < 0.4) this.remark('vendingEaten', eaten);
    this.step.after(PAY_MS, () => this.closeDay());
    this.ctx.push();
  }

  private remark(line: LineKey, player: Player) {
    if (!this.ctx.talking()) this.ctx.say(line, nameOf(player));
  }

  private closeDay() {
    for (const seat of this.seats.values()) Object.assign(seat, { machine: sleep(seat.machine).machine, coins: undefined, gone: undefined });
    if (++this.day < DAYS) this.nextDay();
    else this.rent();
  }

  private rent() {
    this.stage = 'rent';
    this.day = DAYS - 1;
    const short: Player[] = [];
    for (const [p, seat] of this.seats) {
      seat.enough = seat.earned >= TARGETS[this.week];
      if (seat.enough) seat.reached++;
      else {
        short.push(p);
        if (!this.alone) this.takeBest(seat);
      }
    }
    const closed = this.alone && short.length > 0;
    this.ctx.sfx(short.length ? 'trombone' : 'levelup');
    if (closed) this.ctx.say('vendingClosed');
    else if (!short.length) this.ctx.say('vendingEnough');
    else if (short.length === 1) this.ctx.say('vendingShort', nameOf(short[0]));
    else this.ctx.say('vendingShortAll');
    this.step.after(Math.max(RENT_MS, this.ctx.talking() + 500), () => {
      if (closed || ++this.week >= TARGETS.length) this.showFinal();
      else this.nextWeek();
    });
    this.ctx.push();
  }

  private takeBest(seat: Seat) {
    const worth = Math.max(0, ...seat.machine.map((item) => item?.worth ?? 0));
    const place = seat.machine.findIndex((item) => item && item.worth === worth);
    if (place < 0) return;
    seat.taken = seat.machine[place]!.id;
    seat.machine = seat.machine.map((item, i) => (i === place ? null : item));
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'vendingWinner', loser: 'vendingLoser', record: 'vendingRecord', alone: 'vendingAloneEnd' },
      (p) => `reached ${this.seats.get(p)!.reached} of ${TARGETS.length} targets`);
  }

  protected isDone(player: Player) {
    return this.seats.get(player)?.move !== undefined;
  }

  private get choosing() {
    return this.phase === 'machine' && this.stage === 'choose';
  }

  action(player: Player, action: string, value: unknown) {
    const seat = this.seats.get(player);
    if (!seat || !this.choosing || this.isDone(player)) return;
    if (action === 'nothing') seat.move = null;
    else if (action === 'put') {
      const { offer, place } = (value ?? {}) as { offer: number; place: number };
      const id = this.offers[offer];
      if (!id || !(place in seat.machine)) return;
      seat.move = { place, id };
      seat.machine = put(seat.machine, place, id);
    } else return;
    this.submitted();
  }

  autoplay(player: Player) {
    if (!this.choosing || this.isDone(player) || Math.random() < 0.5) return;
    const { machine } = this.seats.get(player)!;
    const left = DAYS_IN_ALL - this.week * DAYS - this.day;
    const move = Math.random() < 0.2 ? anyMove(machine, this.offers) : bestMove(machine, this.offers, left);
    if (move) this.action(player, 'put', move);
    else this.action(player, 'nothing', undefined);
  }

  devActions(): DevAction[] {
    if (!this.choosing) return [];
    return [
      { id: 'fill', label: 'Fill the machines' },
      { id: 'week', label: 'Last day of the week' },
      { id: 'last', label: 'Last week' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.choosing) return;
    if (action === 'fill') {
      for (const seat of this.seats.values()) {
        seat.machine.forEach((item, place) => {
          if (!item) seat.machine = put(seat.machine, place, pick(newOffers(this.week)));
        });
      }
      this.ctx.push();
    } else if (action === 'week') {
      this.day = DAYS - 1;
      this.ctx.push();
    } else if (action === 'last') {
      this.week = TARGETS.length - 1;
      this.nextWeek();
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private common(): VendingStep {
    return { stage: this.stage, week: this.week, day: this.day, target: TARGETS[this.week], offers: this.offers };
  }

  private seat(player: Player): VendingSeat {
    const { machine, earned, move, coins, gone, enough, taken } = this.seats.get(player)!;
    return { id: player.id, machine, earned, total: this.board.of(player), move, coins, gone, enough, taken };
  }

  tvView(): SceneView<VendingTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return { scene: `week-${this.week}`, timer: this.timer(), data: { ...this.common(), seats: this.ctx.players.map((p) => this.seat(p)) } };
  }

  playerView(player: Player): SceneView<VendingPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return { scene: `week-${this.week}`, timer: this.timer(), data: { ...this.common(), me: this.seat(player), alone: this.alone } };
  }
}

export const vending: GameDefinition<undefined> = {
  id: 'vending',
  name: 'The Vending Machine',
  tagline: 'Put a goose next to a trophy, and get rich.',
  inspiredBy: 'Luck Be a Landlord',
  min: 1,
  max: 4,
  minutes: 12,
  party: 'rivals',
  tags: ['kids', 'money', 'board'],
  intro: 'vendingIntro',
  create: (ctx) => new VendingGame(ctx),
};
