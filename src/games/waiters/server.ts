import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { LineKey } from '../../narration/lines.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import { dealHand, fairStart, pilot, roadsOf } from './pilot.ts';
import type { HandCard, WaitersPhone, WaitersTv } from './view.ts';
import {
  at, cellsOf, MOP, PLACES, playStep, PORTIONS, startsOf, STEPS, TICK_MS,
  type Beat, type Bot, type CardKind, type Cell, type Move, type Place,
} from './world.ts';

const STUDY_MS = 90_000;
const PLAN_MS = 60_000;
/** With many robots, more soup ends on the floor. */
const goalFor = (players: number) => (players > 4 ? 10 : 15);
const roundsFor = (players: number) => (players > 4 ? 16 : 18);
/** With this many players or fewer, the restaurant is quiet, so a cleaning robot gets in the way. */
const MOP_UNTIL = 3;
const MOST_PUDDLES = 24;

class WaitersGame extends TimedGame implements Game {
  private phase: 'intro' | 'plan' | 'run' | 'final' = 'intro';
  private round = 0;
  private current = -1;
  private bots: Bot[];
  private roads: number[][][];
  private hands = new Map<Player, HandCard[]>();
  private drafts = new Map<Player, string[]>();
  private plans = new Map<Player, string[]>();
  private queue: Beat[] = [];
  private beat?: WaitersTv['beat'];
  private count = 0;
  private news = new Map<string, WaitersPhone['news']>();
  private puddles: Cell[] = [];
  /** The round in which each table ordered. */
  private ordered: (number | undefined)[] = [];
  /** Spaces that each robot had to go for its orders, so that nobody always gets the far ones. */
  private travelled = new Map<string, number[]>();
  private scores: Scoreboard;
  private close = false;
  private goal: number;
  private rounds: number;

  constructor(ctx: GameContext, private place: Place) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    this.goal = goalFor(ctx.players.length);
    this.rounds = roundsFor(ctx.players.length);
    this.roads = roadsOf(place);
    const { starts, tables } = fairStart(place, ctx.players.length);
    this.bots = ctx.players.map(({ id }, i) => {
      const [x, y] = starts[i];
      return { id, x, y, dir: place.face, soup: PORTIONS, table: tables[i] };
    });
    for (const t of tables) this.ordered[t] = 1;
    const [x, y, dir] = place.mop;
    if (ctx.players.length <= MOP_UNTIL) this.bots.push({ id: MOP, x, y, dir, soup: 0 });
  }

  private bot = (player: Player) => this.bots.find((b) => b.id === player.id)!;
  private player = (id: string) => this.ctx.players.find((p) => p.id === id)!;

  start() {
    markUsed('waiters', [this.place]);
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('waitersIntro');
    this.step.hold(() => this.nextRound());
  }

  /** The first one moves first, and goes to the end of the line in the next round. */
  private get order() {
    const { players } = this.ctx;
    const first = Math.max(0, this.round - 1) % players.length;
    return [...players.slice(first), ...players.slice(0, first)];
  }

  private nextRound() {
    this.stop();
    if (this.round >= this.rounds || this.ctx.players.some((p) => this.scores.of(p) >= this.goal)) {
      this.showFinal();
      return;
    }
    this.round++;
    this.phase = 'plan';
    this.current = -1;
    this.beat = undefined;
    this.news.clear();
    this.drafts.clear();
    this.plans.clear();
    this.scores.newRound();
    for (const b of this.bots) if (b.down) this.comeBack(b);
    for (const p of this.ctx.players) this.hands.set(p, dealHand(this.round));
    this.ctx.music('calm');
    this.ctx.sfx('card');
    this.announce();
    this.collect((this.round === 1 ? STUDY_MS : PLAN_MS) + this.ctx.talking(), () => this.run());
  }

  private announce() {
    const near = this.ctx.players.filter((p) => this.goal - this.scores.of(p) <= PORTIONS);
    const angry = this.ordered.some((since) => since !== undefined && this.round - since >= 5);
    if (this.round === this.rounds) this.ctx.say('waitersLast');
    else if (near.length === 1 && !this.close) {
      this.close = true;
      this.ctx.say('waitersClose', nameOf(near[0]));
    } else if (angry && Math.random() < 0.4) this.ctx.say('waitersAngry');
    else if (!this.ctx.talking()) this.ctx.say('waitersPlan');
  }

  private comeBack(bot: Bot) {
    const busy = (x: number, y: number) => this.bots.some((b) => b !== bot && !b.down && b.x === x && b.y === y);
    const [mx, my, turn] = this.place.mop;
    const isMop = bot.id === MOP;
    const home: Cell[] = isMop ? [[mx, my]] : startsOf(this.place);
    const [x, y] = [...home, ...cellsOf(this.place, '.')].find((c) => !busy(...c))!;
    Object.assign(bot, { x, y, down: false, dir: isMop ? turn : this.place.face, soup: isMop ? 0 : PORTIONS });
  }

  private run() {
    this.stop();
    this.phase = 'run';
    const late = this.ctx.players.filter((p) => p.connected && !this.plans.has(p));
    for (const p of late) this.plans.set(p, this.drafts.get(p) ?? []);
    this.ctx.music('race');
    if (late.length === 1 && !this.ctx.talking()) this.ctx.say('waitersLate', nameOf(late[0]));
    else if (!this.ctx.talking()) this.ctx.say('waitersGo');
    this.nextStep();
  }

  private cardOf(player: Player, step: number): CardKind | '' {
    const id = this.plans.get(player)?.[step];
    return this.hands.get(player)?.find((c) => c.id === id)?.kind ?? '';
  }

  private nextStep() {
    this.current++;
    this.beat = undefined;
    this.news.clear();
    if (this.current >= STEPS) {
      this.step.after(Math.max(700, this.ctx.talking() + 300), () => this.nextRound());
      return;
    }
    this.ctx.sfx('card');
    this.step.after(this.current ? 800 : 1500, () => this.playCards());
    this.ctx.push();
  }

  private playCards() {
    const cards = new Map(this.order.flatMap((p): [string, CardKind][] => {
      const card = this.cardOf(p, this.current);
      return card ? [[p.id, card]] : [];
    }));
    const line = [...this.order.map(this.bot), ...this.bots.filter((b) => b.id === MOP)];
    this.queue = playStep(this.place, line.map((b) => ({ ...b })), cards, (bot, bots) => this.nextTable(bot, bots));
    this.nextBeat();
  }

  private nextBeat() {
    const beat = this.queue.shift();
    if (!beat) {
      this.nextStep();
      return;
    }
    const { kind, moves } = beat;
    this.bots = beat.bots;
    this.beat = { kind, moves, n: ++this.count };
    for (const m of moves) this.record(m);
    this.puddles = this.puddles.slice(-MOST_PUDDLES);
    this.ctx.sfx(this.soundOf(kind, moves));
    if (!this.ctx.talking()) this.comment(moves);
    const ticks = Math.max(0, ...moves.map((m) => (m.path?.length ?? 1) - 1));
    const drama = moves.some((m) => m.spill || m.bump || m.fell) ? 600 : 0;
    const ms = {
      move: Math.max(900, 450 + ticks * TICK_MS) + drama,
      floor: 800 + drama,
      serve: moves.some((m) => m.served) ? 1900 : 800,
    }[kind];
    this.step.after(ms, () => this.nextBeat());
    this.ctx.push();
  }

  private record(m: Move) {
    const path = m.path ?? [];
    if (m.id === MOP) {
      this.puddles = this.puddles.filter(([x, y]) => !path.some((c) => c[0] === x && c[1] === y));
      return;
    }
    if (m.spill) {
      const { x, y } = this.bots.find((b) => b.id === m.id)!;
      const spot: Cell = m.bump || !path.length ? [x, y] : path[0];
      // Never on top of a belt or a door, which must stay clear to read.
      if ('.s'.includes(at(this.place, ...spot))) this.puddles.push(spot);
    }
    if (m.served) {
      const { table, points } = m.served;
      this.scores.award(this.player(m.id), points);
      if (!this.bots.some((b) => b.table === table)) this.ordered[table] = undefined;
      this.ordered[this.bots.find((b) => b.id === m.id)!.table!] ??= this.round;
    }
    const mine: WaitersPhone['news'] = [];
    if (m.fell) mine.push('fell');
    if (m.served) mine.push('served');
    if (m.by) mine.push('pushed');
    if (m.bump) mine.push('bump');
    if (m.filled) mine.push('filled');
    this.news.set(m.id, [...(this.news.get(m.id) ?? []), ...mine]);
    if (m.fell || m.spill) this.ctx.buzz(this.player(m.id), 300);
  }

  private soundOf(kind: Beat['kind'], moves: Move[]): Sfx {
    if (moves.some((m) => m.fell)) return 'trombone';
    if (moves.some((m) => m.bump)) return 'clang';
    if (moves.some((m) => m.spill)) return 'splash';
    if (moves.some((m) => m.served)) return 'ding';
    if (moves.some((m) => m.card === 'horn')) return 'tram';
    if (kind === 'serve') return 'pop';
    return kind === 'floor' ? 'rattle' : 'robot';
  }

  private comment(moves: Move[]) {
    const say = (key: LineKey, m?: Move) => m && this.ctx.say(key, nameOf(this.player(m.id)));
    const people = moves.filter((m) => m.id !== MOP);
    const fell = people.find((m) => m.fell);
    const served = people.find((m) => m.served);
    const swept = people.find((m) => m.by === MOP);
    const pushed = people.find((m) => m.by && m.spill);
    const empty = people.find((m) => m.spill && !this.bots.find((b) => b.id === m.id)!.soup);
    const bump = people.find((m) => m.bump && m.spill);
    const show = people.find((m) => m.card === 'horn' || m.card === 'dance');
    if (fell) say('waitersFell', fell);
    else if (served) say(served.served!.points === PORTIONS ? 'waitersFull' : 'waitersServed', served);
    else if (swept) say('waitersMop', swept);
    else if (empty) say('waitersEmpty', empty);
    else if (Math.random() < 0.6) say('waitersPushed', pushed) || say('waitersBump', bump) || say('waitersShow', show);
  }

  /** Another table, free if possible. Whoever had to go far so far gets a closer one. */
  private nextTable(bot: Bot, bots: Bot[]) {
    const far = (t: number) => Math.min(...cellsOf(this.place, 'm').map(([x, y]) => this.roads[t - 1][y][x]));
    const all = [1, 2, 3, 4, 5, 6];
    const mean = all.reduce((sum, t) => sum + far(t), 0) / all.length;
    const others = all.filter((t) => t !== bot.table);
    const free = others.filter((t) => !bots.some((b) => b.table === t));
    const trips = this.travelled.get(bot.id) ?? [];
    const debt = trips.reduce((sum, d) => sum + d - mean, 0);
    const unfair = (t: number) => Math.abs(debt + far(t) - mean);
    const fairest = shuffle(free.length > 1 ? free : others).sort((a, b) => unfair(a) - unfair(b));
    const table = pick(fairest.slice(0, 3));
    this.travelled.set(bot.id, [...trips, far(table)]);
    return table;
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'waitersWinner', 'waitersLoser');
  }

  protected isDone(player: Player) {
    return this.phase !== 'plan' || this.plans.has(player);
  }

  private isPlan(player: Player, value: unknown): value is string[] {
    const hand = this.hands.get(player);
    if (!Array.isArray(value) || value.length > STEPS || new Set(value).size < value.length) return false;
    return value.every((id) => hand?.some((c) => c.id === id));
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'plan' || !this.timer() || this.plans.has(player) || !this.isPlan(player, value)) return;
    if (action === 'draft') this.drafts.set(player, value);
    if (action === 'plan' && value.length === STEPS) {
      this.plans.set(player, value);
      this.submitted();
    }
  }

  autoplay(player: Player) {
    if (this.phase !== 'plan' || this.plans.has(player) || Math.random() > 0.15) return;
    const others = this.bots.filter((b) => b.id !== player.id && b.id !== MOP);
    const hand = this.hands.get(player)!;
    this.action(player, 'plan', pilot(this.place, this.roads, this.bot(player), others, hand, pick([20, 60, 200])));
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'plan' ? [
        { id: 'deliver', label: 'Delivers a full bowl', player: true },
        { id: 'fall', label: 'Falls into the cellar', player: true },
        { id: 'last', label: 'Last round' },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    if (action === 'last' && this.phase === 'plan') {
      this.round = this.rounds - 1;
      this.nextRound();
    }
    if (!player) return;
    if (action === 'game') {
      this.scores.putFirst(player, 1);
      this.showFinal();
    } else if (this.phase === 'plan' && (action === 'deliver' || action === 'fall')) {
      const bot = this.bot(player);
      const target = action === 'fall' ? 'O' : String(bot.table);
      const [[tx, ty]] = cellsOf(this.place, target);
      const ways = [[0, 1], [-1, 0], [0, -1], [1, 0]];
      const free = (x: number, y: number) => '.ms'.includes(at(this.place, x, y)) && !this.bots.some((b) => b.x === x && b.y === y);
      const dir = ways.findIndex(([dx, dy]) => free(tx + dx, ty + dy));
      if (dir < 0) return;
      Object.assign(bot, { x: tx + ways[dir][0], y: ty + ways[dir][1], dir, soup: PORTIONS });
      this.hands.set(player, [{ id: 'dev', kind: action === 'fall' ? 'f1' : 'dance' }]);
      this.plans.set(player, ['dev']);
      this.run();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private botViews() {
    return this.bots.map((b) => ({ ...b, seat: this.ctx.players.findIndex((p) => p.id === b.id) }));
  }

  tvView(): SceneView<WaitersTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.scores.tv() };
    return {
      scene: 'floor',
      timer: this.timer(),
      data: {
        phase: this.phase,
        place: this.place.id,
        round: this.round,
        rounds: this.rounds,
        goal: this.goal,
        step: this.current,
        rows: this.order.map((p) => ({
          id: p.id,
          points: this.scores.of(p),
          ready: this.plans.has(p),
          cards: Array.from({ length: Math.min(STEPS, this.current + 1) }, (_, i) => this.cardOf(p, i)),
        })),
        bots: this.botViews(),
        puddles: this.puddles,
        waits: [1, 2, 3, 4, 5, 6].map((t) => (this.ordered[t] === undefined ? -1 : this.round - this.ordered[t]!)),
        beat: this.beat,
      } satisfies WaitersTv,
    };
  }

  playerView(player: Player): SceneView<WaitersPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.scores.phone(player) };
    return {
      scene: 'floor',
      timer: this.timer(),
      data: {
        phase: this.phase,
        place: this.place.id,
        points: this.scores.of(player),
        goal: this.goal,
        bots: this.botViews(),
        hand: this.hands.get(player)!,
        sent: this.plans.get(player),
        step: this.current,
        news: this.news.get(player.id) ?? [],
      } satisfies WaitersPhone,
    };
  }
}

export const waiters: GameDefinition<Place> = {
  id: 'waiters',
  name: 'Robot Waiters',
  tagline: 'Your soup is on its way. And on the floor.',
  inspiredBy: 'Robo Rally',
  min: 2,
  max: 6,
  minutes: 20,
  party: 'rivals',
  tags: ['kids', 'board'],
  intro: 'waitersIntro',
  prepare: () => ({ content: pickUnused('waiters', PLACES, 1)[0], lines: [] }),
  create: (ctx, place) => new WaitersGame(ctx, place),
};
