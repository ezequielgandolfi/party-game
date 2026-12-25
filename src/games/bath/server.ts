import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { bigSplash, guessSquare, randomLayout, readLayout, squaresOf } from './tub.ts';
import { FLOAT_POINTS, HIT_POINTS, SINK_POINTS, SQUARES, TOYS, type HidePhone, type HideView, type Layout, type SeaPhone, type SeaView, type Shot, type Stage, type TubView } from './view.ts';

const HIDE_MS = 75_000;
const AIM_MS = 30_000;
const SHOT_MS = 1300;
const AFTER_MS = 2600;
/** With more players, more shots land in every tub anyway. */
const shotsFor = (players: number) => (players === 2 ? 3 : players === 3 ? 2 : 1);

interface Seat {
  player: Player;
  layout: Layout;
  ready: boolean;
  aims: number[];
  big: boolean;
  bigLeft: boolean;
  /** Every square that somebody has shot at, in this tub. */
  known: Set<number>;
  hits: number;
}

const everySquare = Array.from({ length: SQUARES }, (_, i) => i);

class BathGame extends TimedGame implements Game {
  private phase: 'intro' | 'hide' | 'sea' | 'final' = 'intro';
  private stage: Stage = 'aim';
  private round = 0;
  private seats: Seat[];
  private shots: number;
  private shot?: Shot;
  private news: { hits: number; sunk: Seat[]; out: Seat[] } = { hits: 0, sunk: [], out: [] };
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'bath');
    this.shots = shotsFor(ctx.players.length);
    this.seats = ctx.players.map((player) => ({ player, layout: randomLayout(), ready: false, aims: [], big: false, bigLeft: true, known: new Set(), hits: 0 }));
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('bathIntro');
    this.step.hold(() => {
      this.phase = 'hide';
      this.ctx.music('sneak');
      this.ctx.say('bathHide');
      this.collect(HIDE_MS, () => this.setSail());
    });
  }

  private setSail() {
    this.phase = 'sea';
    this.ctx.music('tense');
    this.aim();
  }

  private seatOf = (player: Player) => this.seats.find((s) => s.player === player)!;

  private isSunk = (seat: Seat, toy: number) => squaresOf(toy, seat.layout[toy]).every((s) => seat.known.has(s));
  private floating = (seat: Seat) => TOYS.filter((_, toy) => !this.isSunk(seat, toy)).length;
  private toyAt = (seat: Seat, square: number) => seat.layout.findIndex((place, toy) => squaresOf(toy, place).includes(square));

  private targets = (seat: Seat) => this.seats.filter((s) => s !== seat && this.floating(s));

  /** The squares that could still hit something new. */
  private free(seat: Seat) {
    const tubs = this.targets(seat);
    return everySquare.filter((s) => tubs.some((t) => !t.known.has(s)));
  }

  private shotsOf = (seat: Seat) => Math.min(this.shots, this.free(seat).length);

  private aim() {
    this.stop();
    this.stage = 'aim';
    this.round++;
    this.board.newRound();
    this.news = { hits: 0, sunk: [], out: [] };
    for (const s of this.seats) Object.assign(s, { aims: [], big: false });
    if (this.round === 1) this.ctx.say('bathFirst');
    this.collect(AIM_MS, () => this.fire());
  }

  private guess(seat: Seat): number[] {
    const aims: number[] = [];
    const hits = this.targets(seat).flatMap((t) => [...t.known].filter((s) => this.toyAt(t, s) >= 0 && !this.isSunk(t, this.toyAt(t, s))));
    while (aims.length < this.shotsOf(seat)) aims.push(guessSquare(this.free(seat).filter((s) => !aims.includes(s)), hits));
    return aims;
  }

  private fire() {
    this.stop();
    this.stage = 'fire';
    for (const s of this.seats) if (!s.aims.length) s.aims = this.guess(s);
    // Two shots at the same square only count for the first one, so somebody else starts every round.
    const from = this.round % this.seats.length;
    const order = [...this.seats.slice(from), ...this.seats.slice(0, from)];
    const queue = Array.from({ length: this.shots }, (_, i) => order.filter((s) => s.aims[i] !== undefined).map((seat) => ({ seat, i }))).flat();
    this.ctx.push();
    this.step.after(500, () => this.shoot(queue));
  }

  private shoot([next, ...rest]: { seat: Seat; i: number }[]) {
    if (!next) {
      this.after();
      return;
    }
    const { seat, i } = next;
    const big = seat.big && !i;
    const squares = big ? bigSplash(seat.aims[i]) : [seat.aims[i]];
    this.shot = { n: (this.shot?.n ?? 0) + 1, by: seat.player.id, squares, big };
    const before = { ...this.news, sunk: this.news.sunk.length };
    for (const target of this.targets(seat)) for (const square of squares) this.land(seat, target, square);
    this.ctx.sfx(this.news.sunk.length > before.sunk ? 'leak' : this.news.hits > before.hits ? 'boom' : 'splash');
    this.ctx.push();
    this.step.after(SHOT_MS, () => this.shoot(rest));
  }

  private land(seat: Seat, target: Seat, square: number) {
    if (target.known.has(square)) return;
    target.known.add(square);
    const toy = this.toyAt(target, square);
    if (toy < 0) return;
    seat.hits++;
    this.news.hits++;
    this.board.award(seat.player, HIT_POINTS);
    if (!this.isSunk(target, toy)) return;
    this.board.award(seat.player, SINK_POINTS);
    this.news.sunk.push(target);
    if (!this.floating(target)) this.news.out.push(target);
  }

  private after() {
    this.stage = 'after';
    const { hits, sunk, out } = this.news;
    const over = this.seats.filter(this.floating).length < 2;
    const say = (line: LineKey, seat: Seat) => void this.ctx.say(line, nameOf(seat.player));
    if (!over && !this.ctx.talking()) {
      if (out.length) say('bathOut', pick(out));
      else if (sunk.length) say('bathSunk', pick(sunk));
      else if (!hits) this.ctx.say('bathMissed');
      else if (Math.random() < 0.4) this.ctx.say('bathHit');
    }
    this.ctx.push();
    this.step.after(Math.max(AFTER_MS, this.ctx.talking() + 300), () => (over ? this.showFinal() : this.aim()));
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    for (const s of this.seats) this.board.award(s.player, FLOAT_POINTS * this.floating(s));
    this.ending.start(this.step, { winner: 'bathWinner', loser: 'bathLoser', record: 'bathWinner', alone: 'bathLoser' }, (p) => {
      const { hits } = this.seatOf(p);
      return `hit ${hits} ${hits === 1 ? 'square' : 'squares'}`;
    });
  }

  protected isDone(player: Player) {
    const s = this.seatOf(player);
    return this.phase === 'hide' ? s.ready : s.aims.length > 0;
  }

  action(player: Player, action: string, value: unknown) {
    const seat = this.seatOf(player);
    if (!seat || !this.collecting || this.isDone(player)) return;
    if (this.phase === 'hide') {
      if (action === 'place') {
        seat.layout = readLayout(value) ?? seat.layout;
        this.ctx.push();
      } else if (action === 'ready') {
        seat.ready = true;
        this.submitted();
      }
      return;
    }
    if (action !== 'fire') return;
    const { squares, big } = (value ?? {}) as { squares?: unknown; big?: unknown };
    const free = this.free(seat);
    if (!Array.isArray(squares) || squares.length !== this.shotsOf(seat) || new Set(squares).size !== squares.length || !squares.every((s) => free.includes(s))) return;
    seat.aims = squares;
    seat.big = big === true && seat.bigLeft;
    if (seat.big) seat.bigLeft = false;
    this.submitted();
  }

  autoplay(player: Player) {
    if (!this.collecting || Math.random() < 0.6) return;
    if (this.phase === 'hide') this.action(player, 'ready', undefined);
    else this.action(player, 'fire', { squares: this.guess(this.seatOf(player)), big: Math.random() < 0.15 });
  }

  devActions(): DevAction[] {
    return this.phase === 'sea' ? [{ id: 'fire', label: 'Everybody fires' }, { id: 'sink', label: 'Almost sink this tub', player: true }] : [];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'sea' || this.stage !== 'aim') return;
    if (action === 'fire') this.fire();
    else if (action === 'sink' && player) {
      const seat = this.seatOf(player);
      seat.layout.flatMap((place, toy) => squaresOf(toy, place)).slice(1).forEach((s) => seat.known.add(s));
      this.ctx.push();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private tub(seat: Seat): TubView {
    return {
      id: seat.player.id, score: this.board.of(seat.player),
      squares: everySquare.map((s) => (!seat.known.has(s) ? '.' : this.toyAt(seat, s) < 0 ? 'o' : 'x')).join(''),
      sunk: seat.layout.map((place, toy) => ({ toy, place })).filter(({ toy }) => this.isSunk(seat, toy)),
    };
  }

  tvView(): SceneView<HideView | SeaView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    const done = this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id);
    if (this.phase === 'hide') return { scene: 'hide', timer: this.timer(), data: { done } };
    return { scene: 'sea', timer: this.timer(), data: { stage: this.stage, round: this.round, tubs: this.seats.map((s) => this.tub(s)), done, shot: this.shot } };
  }

  playerView(player: Player): SceneView<HidePhone | SeaPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const seat = this.seatOf(player);
    if (this.phase === 'hide') return { scene: 'hide', timer: this.timer(), data: { layout: seat.layout, ready: seat.ready } };
    return {
      scene: 'sea', timer: this.timer(),
      data: {
        stage: this.stage, round: this.round, mine: this.tub(seat), layout: seat.layout, others: this.seats.filter((s) => s !== seat).map((s) => this.tub(s)),
        shots: this.shotsOf(seat), bigLeft: seat.bigLeft, aims: seat.aims, done: seat.aims.length > 0, gained: this.board.phone(player).gained,
      },
    };
  }
}

export const bath: GameDefinition<undefined> = {
  id: 'bath',
  name: 'War in the Bathtub',
  tagline: 'Hide your toys under the foam. Then sink everybody else\'s.',
  inspiredBy: 'Battleship',
  min: 2,
  max: 6,
  minutes: 9,
  party: 'rivals',
  tags: ['kids', 'board', 'hide'],
  intro: 'bathIntro',
  create: (ctx) => new BathGame(ctx),
};
