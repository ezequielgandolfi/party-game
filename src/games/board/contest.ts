import type { Player } from '../../server/game.ts';
import type { PausableClock } from '../../shared/pausable.ts';
import { shuffle } from '../../server/random.ts';
import { isHard, KIND_IDS, makeChallenge } from '../five/challenges.ts';
import type { Challenge, Result, Way } from '../five/view.ts';
import { formatOf, RACE_GOAL, type FormatId } from './content.ts';
import type { ContestPhone, ContestSeat, ContestTv, Duel, Stage } from './view.ts';

export const BETS = [0, 2, 5, 8];
export const RACE_MS = 45_000;
const PRIZES = [8, 5, 4, 3, 2, 2, 2, 2];
const LAST_PRIZE = 2;
const FAST = [3, 2, 1];
const ONE_WINS = 9;
const MANY_WIN = 4;
const TEAM_WINS = 6;
const BET_WINS = 2;
const NORMAL_MS = 5000;
const RACE_EACH_MS = 6500;
const FASTER_BY = 0.86;
const JUNIOR_TIME = 1.4;
/** These always take their whole time, so nobody could win a race with them. */
const SLOW: Way[] = ['dodge', 'wait', 'catch', 'steer'];

interface Score {
  wins: number;
  /** The ms that the wins took. */
  took: number;
  result?: Result;
  time?: number;
  /** The challenge where this player went out. */
  outAt?: number;
  bet?: number;
  /** Done challenges of the race. */
  at: number;
  finishedAt?: number;
}

interface Setup {
  clock: PausableClock;
  players: Player[];
  format: FormatId;
  leader: Player;
  /** From 0, how hard the challenges are. */
  level: number;
  double: boolean;
  duels: { by: Player; rival: Player; stake: number }[];
  coinsOf(player: Player): number;
}

/** One challenge for everybody: who won what, and how many coins that is. The game decides when each step begins. */
export class Contest {
  stage: Stage = 'title';
  game = 0;
  challenge?: Challenge;
  verdict = '';
  gains = new Map<Player, number>();
  readonly race: Challenge[] = [];
  readonly duels: Duel[];
  private scores = new Map<Player, Score>();
  private sides = new Map<Player, 'a' | 'b'>();
  private deck: string[] = [];
  private winningSide?: 'a' | 'b';
  private startedAt = 0;

  constructor(private setup: Setup) {
    const { players, format, leader, duels } = setup;
    for (const p of players) this.scores.set(p, { wins: 0, took: 0, at: 0 });
    this.duels = duels.map((d) => ({ by: d.by.id, rival: d.rival.id, stake: d.stake }));
    if (format === 'one') for (const p of players) this.sides.set(p, p === leader ? 'a' : 'b');
    if (format === 'teams') shuffle(players).forEach((p, i) => this.sides.set(p, i % 2 ? 'b' : 'a'));
    if (format === 'race') while (this.race.length < formatOf('race').games) this.race.push(this.draw((c) => !SLOW.includes(c.way)));
  }

  get format() {
    return this.setup.format;
  }

  private draw(fits: (c: Challenge) => boolean = () => true): Challenge {
    for (;;) {
      if (!this.deck.length) this.deck = shuffle(KIND_IDS).filter((id) => this.setup.level > 0 || !isHard(id));
      const challenge = makeChallenge(this.deck.pop()!, this.setup.level);
      if (fits(challenge)) return challenge;
    }
  }

  private of(p: Player) {
    return this.scores.get(p)!;
  }

  private get playing() {
    return this.setup.players.filter((p) => this.of(p).outAt === undefined);
  }

  private goal(p: Player) {
    return p.junior ? RACE_GOAL - 1 : RACE_GOAL;
  }

  timeFor(p: Player) {
    const speed = this.format === 'survive' ? FASTER_BY ** (this.game - 1) : FASTER_BY ** (this.setup.level / 2);
    const base = this.format === 'race' ? RACE_EACH_MS : NORMAL_MS * speed * (this.challenge?.pace ?? 1);
    return Math.round(base * (p.junior ? JUNIOR_TIME : 1));
  }

  get longest() {
    return Math.max(...this.setup.players.map((p) => this.timeFor(p)));
  }

  next() {
    this.game++;
    this.stage = 'ready';
    this.challenge = this.draw();
    for (const s of this.scores.values()) s.result = s.time = undefined;
  }

  begin(stage: 'play' | 'race') {
    this.stage = stage;
    this.startedAt = this.setup.clock.now();
  }

  bet(p: Player, value: unknown) {
    const s = this.of(p);
    if (this.stage !== 'bet' || s.bet !== undefined || !this.betsOf(p).includes(value as number)) return false;
    s.bet = value as number;
    return true;
  }

  betsOf(p: Player) {
    return BETS.filter((n) => n <= this.setup.coinsOf(p));
  }

  isDone(p: Player) {
    const s = this.of(p);
    if (this.stage === 'bet') return s.bet !== undefined;
    if (this.stage === 'race') return s.wins >= this.goal(p) || s.at >= this.race.length;
    return s.result !== undefined;
  }

  /** `value` is a result, and in the race also which challenge it belongs to. */
  finish(p: Player, value: unknown) {
    const s = this.of(p);
    if (this.isDone(p)) return false;
    const time = (this.setup.clock.now() - this.startedAt) / (p.junior ? JUNIOR_TIME : 1);
    if (this.stage === 'race') {
      const { at, result } = (value ?? {}) as { at?: number; result?: Result };
      if (at !== s.at || (result !== 'win' && result !== 'fail')) return false;
      s.at++;
      s.result = result;
      if (result === 'win') s.wins++;
      if (s.wins >= this.goal(p)) s.finishedAt = this.setup.clock.now() - this.startedAt;
      return true;
    }
    if (this.stage !== 'play' || (value !== 'win' && value !== 'fail')) return false;
    s.result = value;
    s.time = time;
    return true;
  }

  /** After each challenge. Returns whether it was the last. */
  judge() {
    this.stage = 'result';
    const { playing } = this;
    for (const p of this.setup.players) {
      const s = this.of(p);
      s.result ??= 'fail';
      if (s.result === 'fail') s.time = undefined;
      else {
        s.wins++;
        s.took += s.time!;
      }
    }
    if (this.format === 'survive') {
      const failed = playing.filter((p) => this.of(p).result === 'fail');
      // A challenge that nobody survives does not count.
      if (failed.length < playing.length) for (const p of failed) this.of(p).outAt = this.game;
    }
    if (this.format === 'fastest') {
      this.fastest().forEach((p, i) => this.gains.set(p, (this.gains.get(p) ?? 0) + (FAST[i] ?? 1)));
    }
    return this.game >= formatOf(this.format).games || (this.format === 'survive' && this.playing.length <= 1);
  }

  private fastest() {
    return this.setup.players.filter((p) => this.of(p).result === 'win').sort((a, b) => this.of(a).time! - this.of(b).time!);
  }

  /** The higher the better. Decides places, duels, and who was the best. */
  private skill(p: Player) {
    const s = this.of(p);
    if (this.format === 'race') return s.finishedAt !== undefined ? 1e9 - s.finishedAt : s.wins * 1000;
    if (this.format === 'survive') return (s.outAt ?? 99) * 1e6 + s.wins * 1e4;
    return s.wins * 1e6 - s.took;
  }

  placeOf(p: Player) {
    return this.setup.players.filter((x) => this.skill(x) > this.skill(p)).length + 1;
  }

  /** The ones who did best, without anybody who never won. */
  get best() {
    return this.setup.players.filter((p) => this.placeOf(p) === 1 && this.of(p).wins > 0);
  }

  private average(side: 'a' | 'b') {
    const members = this.setup.players.filter((p) => this.sides.get(p) === side);
    return members.reduce((sum, p) => sum + this.of(p).wins, 0) / members.length;
  }

  private get averages() {
    return { a: this.average('a'), b: this.average('b') };
  }

  /** Works out the coins and the duels. Returns which side won, in the formats with sides. */
  settle(): 'a' | 'b' | undefined {
    this.stage = 'done';
    const { players, double } = this.setup;
    let side: 'a' | 'b' | undefined;
    const give = (p: Player, n: number) => this.gains.set(p, n);
    if (this.sides.size) {
      const { a, b } = this.averages;
      const one = this.format === 'one';
      side = a > b || (one && a === b) ? 'a' : b > a ? 'b' : undefined;
      this.winningSide = side;
      for (const p of players) {
        const won = this.sides.get(p) === side;
        give(p, won ? (!one ? TEAM_WINS : side === 'a' ? ONE_WINS : MANY_WIN) : Math.min(LAST_PRIZE, this.of(p).wins));
      }
    } else if (this.format === 'bet') {
      for (const p of players) {
        const { wins, bet = 0 } = this.of(p);
        this.gains.set(p, wins + (wins >= BET_WINS ? bet : -bet));
      }
    } else if (this.format !== 'fastest') {
      for (const p of players) {
        const place = this.placeOf(p);
        give(p, !this.of(p).wins ? 0 : place > 1 && place === players.length ? LAST_PRIZE : PRIZES[place - 1]);
      }
    }
    for (const [p, n] of this.gains) if (double && n > 0) this.gains.set(p, n * 2);
    this.setup.duels.forEach(({ by, rival }, i) => {
      const [a, b] = [this.skill(by), this.skill(rival)];
      if (a !== b) this.duels[i].winner = a > b ? by.id : rival.id;
    });
    return side;
  }

  private seat(p: Player, hidden: boolean): ContestSeat {
    const s = this.of(p);
    const done = this.stage === 'done';
    return {
      id: p.id,
      wins: s.wins,
      result: this.stage === 'ready' ? undefined : s.result,
      time: this.stage === 'result' && s.time ? Math.round(s.time / 100) / 10 : undefined,
      out: s.outAt !== undefined,
      side: this.sides.get(p),
      bet: hidden && this.stage === 'bet' ? undefined : s.bet,
      ready: this.stage === 'bet' && s.bet !== undefined,
      place: done || (this.stage === 'race' && s.finishedAt !== undefined) ? this.placeOf(p) : undefined,
      won: done && (this.sides.size ? !!this.winningSide && this.sides.get(p) === this.winningSide : this.best.includes(p)),
      progress: Math.min(1, s.wins / this.goal(p)),
      gained: done ? this.gains.get(p) ?? 0 : undefined,
    };
  }

  tv(): ContestTv {
    const { players, double } = this.setup;
    return {
      kind: this.format,
      stage: this.stage,
      game: this.game,
      games: this.format === 'race' ? RACE_GOAL : formatOf(this.format).games,
      text: this.challenge?.text ?? '',
      double,
      seats: players.map((p) => this.seat(p, true)),
      duels: this.duels,
      averages: this.sides.size ? this.averages : undefined,
      verdict: this.verdict || undefined,
    };
  }

  phone(p: Player): ContestPhone {
    return {
      format: this.format,
      mode: this.isDone(p) ? 'wait' : 'act',
      stage: this.stage,
      challenge: this.challenge,
      ms: this.timeFor(p),
      race: this.stage === 'race' ? { list: this.race, at: this.of(p).at, goal: this.goal(p) } : undefined,
      me: this.seat(p, false),
      bets: this.stage === 'bet' ? this.betsOf(p) : undefined,
      coins: this.setup.coinsOf(p),
    };
  }
}
