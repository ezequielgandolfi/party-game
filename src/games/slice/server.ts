import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player, Prepared } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { bake, NAMES, pickToppings, pointsOf, sharesOf } from './cakes.ts';
import { areaOf, centreOf, cut, HEIGHT, WIDTH, type Point } from './cut.ts';
import { GUESS_POINTS, TOPPINGS, VALUES, type Cake, type CakeView, type GuessPhone, type GuessView, type SlicePhone, type SliceView, type Stage } from './view.ts';

const CUT_MS = 50_000;
const CHOOSE_MS = 25_000;
/** With this many players, everybody cuts once. */
const MAX = 8;
const EAT_MS = 8000;
const GUESS_MS = 30_000;
const TASTES_MS = 9000;

const spoken = (name: string) => `The cake says: ${name}.`;

interface Content {
  names: string[];
  toppings: string[];
}

interface Seat {
  player: Player;
  taste: number[];
  piece?: number;
  gained: number;
  best: number;
  guess?: number;
}

/** Halves the biggest piece, for somebody who doesn't cut. */
export function cutAnyhow(pieces: Point[][]): Point[][] {
  const biggest = pieces.reduce((a, b) => (areaOf(b) > areaOf(a) ? b : a));
  const [x, y] = centreOf(biggest);
  const angle = Math.random() * Math.PI;
  const [dx, dy] = [40 * Math.cos(angle), 40 * Math.sin(angle)];
  return cut(pieces, [x - dx, y - dy], [x + dx, y + dy])!;
}

class SliceGame extends TurnGame implements Game {
  private phase: 'intro' | 'cake' | 'guess' | 'tastes' | 'final' = 'intro';
  private stage: Stage = 'cut';
  private round = 0;
  private rounds: number;
  private cake!: Cake;
  /** The pieces after each cut, so the last one can be undone. */
  private cuts: Point[][][] = [];
  private shares: number[][] = [];
  private seats: Seat[];
  /** Who chooses, the cutter last. */
  private order: Seat[] = [];
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private content: Content) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'slice');
    this.rounds = roundsFor(ctx.players.length);
    const tastes = new Set<string>();
    this.seats = ctx.players.map((player) => {
      let taste = shuffle(VALUES);
      while (tastes.has(String(taste))) taste = shuffle(VALUES);
      tastes.add(String(taste));
      return { player, taste, gained: 0, best: 0 };
    });
    this.newCake();
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('sliceIntro');
    this.step.hold(() => {
      this.phase = 'cake';
      this.serve();
    });
  }

  private get pieces() {
    return this.cuts[this.cuts.length - 1];
  }

  private weigh() {
    this.shares = sharesOf(this.cake, this.pieces);
  }

  private get cutter() {
    return this.order[this.order.length - 1];
  }

  private seatOf = (player: Player) => this.seats.find((s) => s.player === player)!;

  private newCake() {
    const { seats } = this;
    this.stage = 'cut';
    this.cake = bake(this.content.names[this.round], seats.length > 4 ? 5 : 4);
    this.cuts = [[this.cake.shape]];
    this.weigh();
    for (const s of seats) Object.assign(s, { piece: undefined, gained: 0 });
    // Every second time around the table it goes the other way, so nobody is always the first to choose.
    const at = this.round % seats.length;
    const others = [...seats.slice(at + 1), ...seats.slice(0, at)];
    if (Math.floor(this.round / seats.length) % 2) others.reverse();
    this.order = [...others, seats[at]];
  }

  private serve() {
    this.stop();
    this.board.newRound();
    markUsed('slice-name', [{ id: this.cake.name }]);
    this.ctx.music('lounge');
    this.ctx.sfx('ding');
    this.ctx.say({ text: spoken(this.cake.name) });
    this.ctx.say('sliceCut', nameOf(this.cutter.player));
    this.waitFor(this.cutter.player, CUT_MS, () => this.serveCut());
  }

  private serveCut() {
    this.stop();
    while (this.pieces.length < this.seats.length) this.cuts.push(cutAnyhow(this.pieces));
    this.weigh();
    this.stage = 'choose';
    this.ctx.sfx('good');
    this.ctx.say('sliceServe');
    this.chooseNext();
  }

  private free = () => this.pieces.map((_, i) => i).filter((i) => this.seats.every((s) => s.piece !== i));

  private chooseNext() {
    this.stop();
    const seat = this.order.find((s) => s.piece === undefined)!;
    if (seat === this.cutter) {
      seat.piece = this.free()[0];
      this.eat();
    } else this.waitFor(seat.player, CHOOSE_MS, () => this.take(seat, pick(this.free())));
  }

  private take(seat: Seat, piece: number) {
    this.stop();
    seat.piece = piece;
    this.ctx.sfx('chomp');
    if (!this.ctx.talking() && this.free().length > 1) this.ctx.say('sliceTaken', nameOf(seat.player));
    this.chooseNext();
  }

  private eat() {
    this.stop();
    this.ctx.push();
    this.step.after(Math.max(1600, this.ctx.talking()), () => {
      this.stage = 'eat';
      for (const s of this.seats) {
        s.gained = pointsOf(this.cake, this.shares[s.piece!], s.taste);
        s.best = Math.max(s.best, s.gained);
        this.board.award(s.player, s.gained);
      }
      this.ctx.sfx('till');
      this.comment();
      this.step.after(Math.max(EAT_MS, this.ctx.talking() + 800), () => this.goOn());
      this.ctx.push();
    });
  }

  private comment() {
    const { cutter } = this;
    const others = this.seats.filter((s) => s !== cutter).map((s) => s.gained);
    const say = (line: LineKey, s: Seat) => void this.ctx.say(line, nameOf(s.player));
    const worst = this.seats.reduce((a, b) => (b.gained < a.gained ? b : a));
    if (worst.gained < 0) say('sliceBad', worst);
    else if (cutter.gained > Math.max(...others)) say('sliceClever', cutter);
    else if (cutter.gained < Math.min(...others)) say('sliceCrumbs', cutter);
    else this.ctx.say('sliceEaten');
  }

  private goOn() {
    if (++this.round < this.rounds) {
      this.newCake();
      this.serve();
    } else this.guess();
  }

  private guess() {
    this.stop();
    this.phase = 'guess';
    this.board.newRound();
    this.ctx.music('think');
    this.ctx.say('sliceGuess');
    this.collect(GUESS_MS, () => this.showTastes());
  }

  /** Everybody guesses the favourite topping of whoever sits next to them. */
  private targetOf = (seat: Seat) => this.seats[(this.seats.indexOf(seat) + 1) % this.seats.length];

  private favourite = (seat: Seat) => seat.taste.indexOf(VALUES[0]);

  private showTastes() {
    this.stop();
    this.phase = 'tastes';
    const right = this.seats.filter((s) => s.guess === this.favourite(this.targetOf(s)));
    for (const s of right) this.board.award(s.player, GUESS_POINTS);
    this.ctx.music('none');
    this.ctx.sfx(right.length ? 'truth' : 'trombone');
    this.ctx.say('sliceTastes');
    this.step.after(Math.max(TASTES_MS, this.ctx.talking() + 800), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'sliceWinner', loser: 'sliceLoser', record: 'sliceWinner', alone: 'sliceLoser' },
      (p) => `ate one slice worth ${this.seatOf(p).best} points`);
  }

  protected isDone(player: Player) {
    return this.phase === 'guess' ? this.seatOf(player).guess !== undefined : super.isDone(player);
  }

  action(player: Player, action: string, value: unknown) {
    const seat = this.seatOf(player);
    if (!seat) return;
    if (this.phase === 'guess') {
      if (action !== 'guess' || !this.collecting || seat.guess !== undefined || !Number.isInteger(value) || !this.content.toppings[value as number]) return;
      seat.guess = value as number;
      this.submitted();
      return;
    }
    if (this.phase !== 'cake' || !this.mayAct(player)) return;
    if (this.stage === 'choose') {
      if (action === 'take' && this.free().includes(value as number)) this.take(seat, value as number);
      return;
    }
    if (action === 'cut') this.cutWith(value);
    else if (action === 'undo' && this.cuts.length > 1) {
      this.cuts.pop();
      this.weigh();
      this.ctx.sfx('whoosh');
      this.ctx.push();
    } else if (action === 'serve' && this.pieces.length === this.seats.length) this.serveCut();
  }

  private cutWith(line: unknown) {
    if (this.pieces.length >= this.seats.length || !Array.isArray(line) || line.length !== 4 || !line.every((n) => Number.isFinite(n) && Math.abs(n) < 2000)) return;
    const [ax, ay, bx, by] = line as number[];
    const pieces = cut(this.pieces, [ax, ay], [bx, by]);
    if (!pieces) return;
    this.cuts.push(pieces);
    this.weigh();
    this.ctx.sfx('chop');
    this.ctx.push();
  }

  autoplay(player: Player) {
    if (this.phase === 'guess') {
      if (Math.random() < 0.4) this.action(player, 'guess', pick([0, 1, 2, 3, 4]));
    } else if (this.phase !== 'cake' || !this.mayAct(player) || Math.random() < 0.4) return;
    else if (this.stage === 'choose') this.take(this.seatOf(player), pick(this.free()));
    else if (this.pieces.length === this.seats.length) this.action(player, 'serve', undefined);
    else {
      const [x, y] = [WIDTH / 2 + Math.random() * 200 - 100, HEIGHT / 2 + Math.random() * 200 - 100];
      const angle = Math.random() * Math.PI;
      this.action(player, 'cut', [x - 50 * Math.cos(angle), y - 50 * Math.sin(angle), x + 50 * Math.cos(angle), y + 50 * Math.sin(angle)]);
    }
  }

  devActions(): DevAction[] {
    if (this.phase !== 'cake') return [];
    return [{ id: 'serve', label: 'Cut it' }, { id: 'eat', label: 'All choose' }, { id: 'again', label: 'Another cake' }, { id: 'guess', label: 'To the guessing' }];
  }

  dev(action: string) {
    if (this.phase !== 'cake' || this.stage === 'eat') return;
    if (action === 'serve' && this.stage === 'cut') this.serveCut();
    else if (action === 'eat' && this.collecting) {
      if (this.stage === 'cut') this.serveCut();
      while (this.free().length) this.take(this.order.find((s) => s.piece === undefined)!, pick(this.free()));
    } else if (action === 'again') {
      this.newCake();
      this.serve();
    } else if (action === 'guess') this.guess();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'tastes' || (this.phase === 'cake' && this.stage === 'eat');
  }

  private view(): CakeView {
    return {
      stage: this.stage, round: Math.min(this.round + 1, this.rounds), rounds: this.rounds, cake: this.cake, toppings: this.content.toppings, cutter: this.cutter.player.id, slices: this.seats.length,
      active: this.collecting ? this.active?.id : undefined,
      pieces: this.pieces.map((shape, i) => ({
        shape: shape.map(([x, y]): Point => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]),
        spots: this.cake.spots.map((_, s) => s).filter((s) => this.shares[i][s] > 0), owner: this.seats.find((s) => s.piece === i)?.player.id,
      })),
    };
  }

  tvView(): SceneView<SliceView | GuessView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    if (this.phase === 'cake') {
      return {
        scene: `cake-${this.round}`, timer: this.timer(),
        data: { ...this.view(), seats: this.seats.map((s) => ({ id: s.player.id, score: this.board.of(s.player), turn: this.order.indexOf(s) + 1, gained: this.stage === 'eat' ? s.gained : undefined })) },
      };
    }
    const known = this.phase === 'tastes';
    return {
      scene: this.phase, timer: this.timer(),
      data: {
        toppings: this.content.toppings,
        seats: this.seats.map((s) => {
          const guesser = this.seats.find((g) => this.targetOf(g) === s)!;
          return { id: s.player.id, guesser: guesser.player.id, done: s.guess !== undefined, taste: known ? s.taste : undefined, guess: known ? guesser.guess : undefined };
        }),
      },
    };
  }

  playerView(player: Player): SceneView<SlicePhone | GuessPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const seat = this.seatOf(player);
    if (this.phase === 'cake') {
      return {
        scene: `cake-${this.round}`, timer: this.collecting && this.active === player ? this.timer() : undefined,
        data: {
          ...this.view(), taste: seat.taste, mine: this.mayAct(player), gained: this.stage === 'eat' ? seat.gained : undefined,
          worth: player.junior && this.stage === 'choose' ? this.shares.map((s) => pointsOf(this.cake, s, seat.taste)) : undefined,
        },
      };
    }
    const target = this.targetOf(seat);
    return {
      scene: 'guess', timer: this.timer(),
      data: { toppings: this.content.toppings, target: target.player.id, guess: seat.guess, right: this.phase === 'tastes' ? this.favourite(target) : undefined },
    };
  }
}

/** Everybody cuts equally often. */
const roundsFor = (players: number) => (players < 4 ? 6 : players);

export const slice: GameDefinition<Content> = {
  id: 'slice',
  name: 'The Last Slice',
  tagline: 'One cuts the awful cake, the others choose first. Whoever holds the knife gets the rest.',
  inspiredBy: 'I cut, you choose',
  min: 2,
  max: MAX,
  minutes: 8,
  party: 'rivals',
  tags: ['kids', 'risk', 'quick'],
  intro: 'sliceIntro',
  lines: NAMES.map((n) => spoken(n.id)),
  prepare(): Prepared<Content> {
    const names = pickUnused('slice-name', NAMES, MAX).map((n) => n.id);
    const all = Object.keys(TOPPINGS).map((id) => ({ id }));
    const toppings = pickToppings(shuffle(all));
    return { content: { names, toppings }, lines: names.map(spoken) };
  },
  create: (ctx, content) => new SliceGame(ctx, content),
};
