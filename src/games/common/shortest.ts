import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { FIRST_POINTS, POINTS, type RouteMine, type RouteSeat } from './shortest-view.ts';

/** What is left for the others once somebody has the shortest route. */
const LAST_CALL_MS = 30_000;

interface Result<Step> {
  route: Step[];
  /** The order in which they were found. */
  turn: number;
}

/** The base of games where everybody looks for the shortest route through the same puzzle. Its lines start with `id`. */
export abstract class ShortestGame<Step> extends TimedGame implements Game {
  protected phase: 'intro' | 'solve' | 'replay' | 'final' = 'intro';
  protected round = 0;
  protected results = new Map<Player, Result<Step>>();
  protected done = new Set<Player>();
  /** A shortest route of this round. */
  protected shortest: Step[] = [];
  private routes = 0;
  private gained = new Map<Player, number>();
  private perfect = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private id: 'brakes' | 'letters', private rounds: number, private solveMs: number) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, id);
  }

  /** Makes the puzzle of `round`, and returns its shortest route and what Norbert says. */
  protected abstract newRound(): { shortest: Step[]; line: LineKey };
  /** The route in what a phone sent, if it really gets there. */
  protected abstract read(value: unknown): Step[] | undefined;
  /** For virtual players: any route that gets there. */
  protected abstract detour(): Step[] | undefined;
  /** How long the TV needs to show the shortest route. */
  protected abstract replayMs(): number;
  protected abstract sceneOf(over: boolean): { tv: string; phone: string };
  protected abstract tvData(over: boolean): object;
  protected abstract phoneData(over: boolean): object;

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.step.after(this.ctx.say(`${this.id}Intro`) + 1000, () => this.nextRound());
  }

  private nextRound() {
    this.phase = 'solve';
    this.round++;
    const { shortest, line } = this.newRound();
    this.shortest = shortest;
    this.results.clear();
    this.done.clear();
    this.gained.clear();
    this.board.newRound();
    this.ctx.music('lounge');
    this.ctx.sfx('whoosh');
    this.ctx.say(line);
    this.collectCalmly(this.solveMs, () => this.replay());
  }

  /** The best route of the round, and whoever found it first. */
  private leader() {
    return [...this.results].sort(([, a], [, b]) => a.route.length - b.route.length || a.turn - b.turn)[0];
  }

  private replay() {
    this.stop();
    this.phase = 'replay';
    const leader = this.leader();
    for (const [p, { route }] of this.results) {
      const extra = Math.max(0, route.length - this.shortest.length - (p.junior ? 1 : 0));
      const points = POINTS[Math.min(extra, POINTS.length - 1)] + (this.ctx.players.length > 1 && leader[0] === p ? FIRST_POINTS : 0);
      this.gained.set(p, points);
      this.board.award(p, points);
    }
    const spoken = !leader ? this.ctx.say(`${this.id}Nobody`) : leader[1].route.length > this.shortest.length ? this.ctx.say(`${this.id}Shorter`) : this.ctx.talking();
    this.step.after(Math.max(this.replayMs(), spoken + 500), () => (this.round >= this.rounds ? this.showFinal() : this.nextRound()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const { id } = this;
    this.ending.start(this.step, { winner: `${id}Winner`, loser: `${id}Loser`, record: `${id}Record`, alone: `${id}AloneEnd` },
      (p) => `found ${this.perfect.get(p) ?? 0} of ${this.rounds} shortest routes`);
  }

  protected isDone(player: Player) {
    return this.done.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'solve' || this.done.has(player)) return;
    if (action === 'done') {
      this.done.add(player);
      this.submitted();
    } else if (action === 'route') {
      const route = this.read(value);
      if (route) this.found(player, route);
    }
  }

  private found(player: Player, route: Step[]) {
    const before = this.results.get(player);
    if (before && before.route.length <= route.length) return;
    this.results.set(player, { route, turn: ++this.routes });
    if (route.length > this.shortest.length) {
      this.ctx.sfx('good');
      this.ctx.push();
      return;
    }
    const isFirst = this.leader()[0] === player;
    this.done.add(player);
    this.perfect.set(player, (this.perfect.get(player) ?? 0) + 1);
    this.ctx.sfx(isFirst ? 'levelup' : 'good');
    if (isFirst) this.ctx.say(`${this.id}Found`, nameOf(player));
    if (isFirst && this.ctx.players.length > 1 && this.step.view().endsIn > LAST_CALL_MS) this.collect(LAST_CALL_MS + this.ctx.talking(), () => this.replay(), false);
    this.ctx.push();
    this.advance();
  }

  autoplay(player: Player) {
    if (this.phase !== 'solve' || this.done.has(player)) return;
    const chance = Math.random();
    if (chance < 0.02) this.found(player, this.shortest);
    else if (chance < 0.07) {
      const route = this.detour();
      if (route) this.found(player, route);
    } else if (chance > 0.98 && this.results.has(player)) this.action(player, 'done', undefined);
  }

  devActions(): DevAction[] {
    if (this.phase !== 'solve') return [];
    return [
      { id: 'find', label: 'Finds the shortest', player: true },
      { id: 'over', label: 'End the round' },
      { id: 'last', label: 'Last round' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'solve') return;
    if (action === 'over') this.replay();
    else if (action === 'last') {
      this.round = this.rounds - 1;
      this.nextRound();
    } else if (action === 'find' && player && !this.done.has(player)) this.found(player, this.shortest);
    else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  tvView(): SceneView<object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    const over = this.phase === 'replay';
    const seats: RouteSeat[] = this.ctx.players.map((p) => ({
      id: p.id, best: this.results.get(p)?.route.length, done: this.done.has(p), gained: over ? this.gained.get(p) ?? 0 : undefined, score: this.board.of(p),
    }));
    return {
      scene: `${this.sceneOf(over).tv}-${this.round}`, timer: this.timer(),
      data: { over, round: this.round, seats, first: this.leader()?.[0].id, shortest: over ? this.shortest : undefined, ...this.tvData(over) },
    };
  }

  playerView(player: Player): SceneView<object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const best = this.results.get(player)?.route.length;
    const over = this.phase === 'replay';
    const mine: RouteMine = {
      best, perfect: best === this.shortest.length, done: this.done.has(player),
      gained: over ? this.gained.get(player) ?? 0 : undefined, shortest: over ? this.shortest.length : undefined,
    };
    return { scene: `${this.sceneOf(over).phone}-${this.round}`, timer: this.timer(), data: { round: this.round, ...mine, ...this.phoneData(over) } };
  }
}
