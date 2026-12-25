import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { GOAL_POINTS, GOALS, type Goal } from './goals.ts';
import { build, EMPTY, newPairs, waysToBuild, worth, type Pair, type Town, type Turn } from './plan.ts';
import { TURNS, type GoalView, type TownPhone, type TownSeat, type TownTv } from './view.ts';

const TURN_MS = 45_000;
/** The first turns, when everybody still has to understand it. */
const SLOW_MS = 75_000;
const PAUSE_MS = 1400;
const SHOW_MS = 9000;

const NAMES = [
  'Lower Drizzle', 'Upper Drizzle', 'Mudford', 'Great Puddle', 'Little Regret', 'Port Nothing', 'Saint Elsewhere', 'Grimly on Sea', 'Bumpton', 'Dull Regis', 'Nether Sock', 'Old Newtown', 'Much Moaning',
  'Wetherby Not', 'Soggy Bottom', 'East West', 'Pigeon Bay', 'Mould Hill', 'Lost Wallet', 'Turnip Cross', 'Flatley', 'No Exit', 'Damp Heath', 'Beige Park', 'Queue Gardens', 'Biscuit Falls', 'Fogham', 'Sadlers End',
  'Kettle Creek', 'Moss Vegas', 'Gravel Springs', 'New Oldham', 'Goose Landing', 'Tepid Wells', 'Crumb Valley', 'Slightly', 'Roundabout', 'Potholm', 'Left Turn', 'Humblewick',
];

interface Content {
  goals: Goal[];
}

interface Place {
  name: string;
  town: Town;
  fresh: number[];
}

class TownGame extends TimedGame implements Game {
  private phase: 'intro' | 'town' | 'final' = 'intro';
  private stage: TownTv['stage'] = 'build';
  private turn = 0;
  private pairs = newPairs();
  private places = new Map<Player, Place>();
  private built = new Set<Player>();
  private wins: Map<Player, number>[];
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private content: Content) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'town');
    this.wins = content.goals.map(() => new Map());
    const names = shuffle(NAMES);
    ctx.players.forEach((p, i) => this.places.set(p, { name: names[i], town: EMPTY, fresh: [] }));
  }

  private get offers(): Pair[] {
    return this.pairs.slice((this.turn - 1) * 2, this.turn * 2);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('townIntro');
    this.step.hold(() => {
      this.phase = 'town';
      markUsed('town-goals', this.content.goals);
      this.ctx.music('studio');
      this.nextTurn();
    });
  }

  private nextTurn() {
    this.turn++;
    this.built.clear();
    this.ctx.sfx('card');
    if (this.turn === TURNS) this.ctx.say('townLast');
    else if (this.turn % 3 === 0 && !this.ctx.talking()) this.ctx.say('townTurn');
    this.collectCalmly(this.turn <= 2 ? SLOW_MS : TURN_MS, () => this.closeTurn());
  }

  private closeTurn() {
    this.stop();
    for (const p of this.ctx.players) if (!this.built.has(p)) this.buildAnything(p);
    this.ctx.players.forEach((p) => this.built.add(p));
    const spoken = this.checkGoals();
    this.step.after(Math.max(PAUSE_MS, spoken + 300), () => (this.turn >= TURNS ? this.show() : this.nextTurn()));
    this.ctx.push();
  }

  /** For somebody who was too slow: any place, but not the worst. */
  private buildAnything(player: Player) {
    const place = this.places.get(player)!;
    const ways = shuffle(this.offers.flatMap((pair) => waysToBuild(place.town, pair))).slice(0, 4).sort((a, b) => worth(b.town) - worth(a.town));
    if (ways.length) this.change(place, ways[0].town);
  }

  private change(place: Place, town: Town) {
    place.fresh = [...town].flatMap((tile, i) => (tile === place.town[i] ? [] : [i]));
    place.town = town;
  }

  /** Whoever reaches a goal in the same turn shares the honour. */
  private checkGoals() {
    let spoken = 0;
    this.content.goals.forEach((goal, i) => {
      const wins = this.wins[i];
      const [first, later] = GOAL_POINTS[goal.level];
      const isFirst = !wins.size;
      const reached = this.ctx.players.filter((p) => !wins.has(p) && goal.met(this.places.get(p)!.town));
      for (const p of reached) wins.set(p, isFirst ? first : later);
      if (!reached.length) return;
      this.ctx.sfx('truth');
      if (isFirst) spoken = this.ctx.say('townGoal', ...reached.slice(0, 3).map(nameOf));
    });
    return spoken;
  }

  private goalPoints(player: Player) {
    return this.wins.reduce((sum, wins) => sum + (wins.get(player) ?? 0), 0);
  }

  private show() {
    this.stop();
    this.stage = 'show';
    for (const [p, { town }] of this.places) this.board.award(p, worth(town) + this.goalPoints(p));
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(SHOW_MS, this.ctx.say('townShow') + 1500), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'townWinner', loser: 'townLoser', record: 'townRecord', alone: 'townAloneEnd' },
      (p) => `built ${this.places.get(p)!.name}, and reached ${this.wins.filter((w) => w.has(p)).length} of ${this.wins.length} goals`);
  }

  protected isDone(player: Player) {
    return this.built.has(player);
  }

  private get building() {
    return this.phase === 'town' && this.stage === 'build';
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.building || action !== 'build' || this.built.has(player)) return;
    const { offer, cell, turn, round } = (value ?? {}) as { offer?: number; cell?: number; turn?: Turn; round?: number };
    // A slow tap could arrive when the next pair is already there.
    if (round !== this.turn || !Number.isInteger(cell) || ![0, 1, 2, 3].includes(turn!)) return;
    const pair = this.offers[offer!];
    const place = this.places.get(player)!;
    const town = pair && build(place.town, pair, cell!, turn!);
    if (!town) return;
    this.change(place, town);
    this.built.add(player);
    this.ctx.sfx('build');
    this.ctx.push();
    this.advance();
  }

  autoplay(player: Player) {
    if (!this.building || this.built.has(player) || Math.random() < 0.7) return;
    const { town } = this.places.get(player)!;
    const ways = this.offers.flatMap((pair, offer) => waysToBuild(town, pair).map((w) => ({ ...w, offer, points: worth(w.town) + Math.random() * 3 })));
    const best = ways.sort((a, b) => b.points - a.points)[0];
    if (best) this.action(player, 'build', { ...best, round: this.turn });
    else this.built.add(player);
  }

  devActions(): DevAction[] {
    if (this.phase !== 'town' || this.stage !== 'build') return [];
    return [
      { id: 'turn', label: 'Next turn' },
      { id: 'goal', label: 'Reaches a goal', player: true },
      { id: 'end', label: 'Finish the towns' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'town' || this.stage !== 'build') return;
    if (action === 'turn' && this.building) this.closeTurn();
    else if (action === 'goal' && player) {
      const next = this.wins.find((w) => !w.has(player));
      next?.set(player, next.size ? 5 : 10);
      this.ctx.push();
    } else if (action === 'end') {
      for (; this.turn <= TURNS; this.turn++) for (const p of this.ctx.players) if (!this.built.delete(p)) this.buildAnything(p);
      this.turn = TURNS;
      this.checkGoals();
      this.show();
    } else if (action === 'game' && player) {
      this.show();
      this.board.putFirst(player, 5);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private seat(player: Player): TownSeat {
    const { name, town, fresh } = this.places.get(player)!;
    return { id: player.id, name, town, fresh, worth: worth(town), goals: this.goalPoints(player), done: this.built.has(player) };
  }

  private goals(): GoalView[] {
    return this.content.goals.map(({ who, text, level }, i) => ({
      who, text, points: GOAL_POINTS[level], by: [...this.wins[i]].map(([p, points]) => ({ id: p.id, points })),
    }));
  }

  tvView(): SceneView<TownTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return {
      scene: this.stage === 'show' ? 'show' : 'build', timer: this.timer(),
      data: { stage: this.stage, turn: this.turn, offers: this.offers, goals: this.goals(), seats: this.ctx.players.map((p) => this.seat(p)) },
    };
  }

  playerView(player: Player): SceneView<TownPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const goals = this.goals().map((g) => ({ ...g, mine: g.by.find((b) => b.id === player.id)?.points }));
    return {
      scene: this.stage === 'show' ? 'show' : `build-${this.turn}`, timer: this.timer(),
      data: { stage: this.stage, turn: this.turn, offers: this.offers, goals, me: this.seat(player) },
    };
  }
}

export const town: GameDefinition<Content> = {
  id: 'town',
  name: 'Terrible Town Planning',
  tagline: 'The same bricks for everybody. The same excuses too.',
  inspiredBy: 'Welcome To... and Railroad Ink',
  min: 1,
  max: 10,
  minutes: 7,
  party: 'rivals',
  tags: ['kids', 'board'],
  intro: 'townIntro',
  prepare() {
    const goals = ([1, 2, 3] as const).flatMap((level) => pickUnused('town-goals', GOALS.filter((g) => g.level === level), 1));
    return { content: { goals }, lines: [] };
  },
  create: (ctx, content) => new TownGame(ctx, content),
};
