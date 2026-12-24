import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { newPuzzle, reaches, slide, solve, WAYS, type Move } from './ice.ts';
import { FIRST_POINTS, LEVELS, POINTS, SLIDE_MS, type BrakesPhone, type BrakesSeat, type BrakesTv } from './view.ts';

const SOLVE_MS = 120_000;
/** What is left for the others once somebody has the shortest route. */
const LAST_CALL_MS = 30_000;
const LONGEST = 60;

const PLACES = [
  'The dance hall', 'The museum', 'The waxed corridor', 'The hospital', 'The fish market', 'The embassy', 'The ballroom', 'The bank', 'The library', 'The school canteen',
  'The airport', 'The wedding', 'The shoe shop', 'The palace', 'The bowling alley', 'The china shop', 'The laundry', 'The swimming pool', 'The town hall', 'The butter factory',
  'The opera', 'The dentist', 'The submarine', 'The ice rink', 'The furniture shop', 'The lighthouse', 'The post office', 'The bakery', 'The court', 'The penguin house',
];

interface Result {
  route: Move[];
  /** The order in which they were found. */
  turn: number;
}

class BrakesGame extends TimedGame implements Game {
  private phase: 'intro' | 'floor' | 'final' = 'intro';
  private stage: BrakesTv['stage'] = 'solve';
  private round = 0;
  private places = shuffle(PLACES);
  private puzzle!: ReturnType<typeof newPuzzle>;
  private results = new Map<Player, Result>();
  private routes = 0;
  private done = new Set<Player>();
  private gained = new Map<Player, number>();
  private perfect = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'brakes');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.step.after(this.ctx.say('brakesIntro') + 1000, () => this.nextRound());
  }

  private nextRound() {
    this.phase = 'floor';
    this.stage = 'solve';
    const { moves, goose = false } = LEVELS[this.round++];
    this.puzzle = newPuzzle(moves, goose);
    this.results.clear();
    this.done.clear();
    this.gained.clear();
    this.board.newRound();
    this.ctx.music('lounge');
    this.ctx.sfx('whoosh');
    this.ctx.say(goose && this.round === 1 + LEVELS.findIndex((l) => l.goose) ? 'brakesGoose' : 'brakesRound');
    this.collectCalmly(SOLVE_MS, () => this.replay());
  }

  private get shortest() {
    return this.puzzle.shortest.length;
  }

  /** The best route of the round, and whoever found it first. */
  private leader() {
    return [...this.results].sort(([, a], [, b]) => a.route.length - b.route.length || a.turn - b.turn)[0];
  }

  private replay() {
    this.stop();
    this.stage = 'replay';
    const leader = this.leader();
    for (const [p, { route }] of this.results) {
      const extra = Math.max(0, route.length - this.shortest - (p.junior ? 1 : 0));
      const points = POINTS[Math.min(extra, POINTS.length - 1)] + (this.ctx.players.length > 1 && leader[0] === p ? FIRST_POINTS : 0);
      this.gained.set(p, points);
      this.board.award(p, points);
    }
    const spoken = !leader ? this.ctx.say('brakesNobody') : leader[1].route.length > this.shortest ? this.ctx.say('brakesShorter') : this.ctx.talking();
    this.step.after(Math.max(this.shortest * SLIDE_MS + 3200, spoken + 500), () => (this.round >= LEVELS.length ? this.showFinal() : this.nextRound()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'brakesWinner', loser: 'brakesLoser', record: 'brakesRecord', alone: 'brakesAloneEnd' },
      (p) => `found ${this.perfect.get(p) ?? 0} of ${LEVELS.length} shortest routes`);
  }

  protected isDone(player: Player) {
    return this.done.has(player);
  }

  private get solving() {
    return this.phase === 'floor' && this.stage === 'solve';
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.solving || this.done.has(player)) return;
    if (action === 'done') {
      this.done.add(player);
      this.submitted();
    } else if (action === 'route' && isRoute(value, this.puzzle.start.length) && reaches(this.puzzle, value)) this.found(player, value);
  }

  private found(player: Player, route: Move[]) {
    const before = this.results.get(player);
    if (before && before.route.length <= route.length) return;
    this.results.set(player, { route, turn: ++this.routes });
    if (route.length > this.shortest) {
      this.ctx.sfx('good');
      this.ctx.push();
      return;
    }
    const isFirst = this.leader()[0] === player;
    this.done.add(player);
    this.perfect.set(player, (this.perfect.get(player) ?? 0) + 1);
    this.ctx.sfx(isFirst ? 'levelup' : 'good');
    if (isFirst) this.ctx.say('brakesFound', nameOf(player));
    if (isFirst && this.ctx.players.length > 1 && this.step.view().endsIn > LAST_CALL_MS) this.collect(LAST_CALL_MS + this.ctx.talking(), () => this.replay(), false);
    this.ctx.push();
    this.advance();
  }

  autoplay(player: Player) {
    if (!this.solving || this.done.has(player)) return;
    const { puzzle } = this;
    const chance = Math.random();
    if (chance < 0.02) this.found(player, puzzle.shortest);
    else if (chance < 0.07) {
      const detour: Move[] = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => [Math.floor(Math.random() * puzzle.start.length), pick(WAYS)]);
      const rest = solve(puzzle, detour.reduce((pieces, move) => slide(puzzle, pieces, move), puzzle.start));
      if (rest) this.found(player, [...detour, ...rest]);
    } else if (chance > 0.98 && this.results.has(player)) this.action(player, 'done', undefined);
  }

  devActions(): DevAction[] {
    if (!this.solving) return [];
    return [
      { id: 'find', label: 'Finds the shortest', player: true },
      { id: 'over', label: 'End the round' },
      { id: 'last', label: 'Last round' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.solving) return;
    if (action === 'over') this.replay();
    else if (action === 'last') {
      this.round = LEVELS.length - 1;
      this.nextRound();
    } else if (action === 'find' && player && !this.done.has(player)) this.found(player, this.puzzle.shortest);
    else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private get publicPuzzle() {
    const { walls, jam, exit, start } = this.puzzle;
    return { walls, jam, exit, start };
  }

  tvView(): SceneView<BrakesTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    const over = this.stage === 'replay';
    const seats: BrakesSeat[] = this.ctx.players.map((p) => ({
      id: p.id, best: this.results.get(p)?.route.length, done: this.done.has(p), gained: over ? this.gained.get(p) ?? 0 : undefined, score: this.board.of(p),
    }));
    return {
      scene: `floor-${this.round}`, timer: this.timer(),
      data: {
        stage: this.stage, round: this.round, place: this.places[this.round - 1], puzzle: this.publicPuzzle, seats,
        first: this.leader()?.[0].id, shortest: over ? this.puzzle.shortest : undefined,
      },
    };
  }

  playerView(player: Player): SceneView<BrakesPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const best = this.results.get(player)?.route.length;
    const over = this.stage === 'replay';
    return {
      scene: `${over ? 'replay' : 'floor'}-${this.round}`, timer: this.timer(),
      data: {
        stage: this.stage, round: this.round, puzzle: this.publicPuzzle, best, perfect: best === this.shortest, done: this.done.has(player),
        gained: over ? this.gained.get(player) ?? 0 : undefined, shortest: over ? this.shortest : undefined,
      },
    };
  }
}

const isRoute = (value: unknown, pieces: number): value is Move[] =>
  Array.isArray(value) && value.length <= LONGEST && value.every((m) => Array.isArray(m) && Number.isInteger(m[0]) && m[0] >= 0 && m[0] < pieces && WAYS.includes(m[1]));

export const brakes: GameDefinition<undefined> = {
  id: 'brakes',
  name: 'No Brakes',
  tagline: 'Norbert slides until he hits something. Find the shortest way out.',
  min: 1,
  max: 8,
  minutes: 10,
  tags: ['kids', 'quick'],
  intro: 'brakesIntro',
  create: (ctx) => new BrakesGame(ctx),
};
