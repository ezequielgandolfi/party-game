import { type Game, type GameContext, type GameDefinition, type Player, Step } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { DETAILS, GOOD, MOODS, TERRIBLE } from './content.ts';
import {
  LINES, other, type Card, type Detail, type FigureView, type Side, type Task, type TrolleyPhone, type TrolleyStage,
  type TrolleyStream, type TrolleyTv,
} from './view.ts';

const CAST_MS = 50_000;
const DETAIL_MS = 35_000;
const LEVER_MS = 30_000;
const SHOW_MS = 1900;
/** Nobody can end an argument before this. */
const HEARD_MS = 10_000;
/** Beyond this, the lever points at a track. */
const TURNED = 0.35;
const BELL_MS = 3500;
const CLANG_MS = 500;

const SAVED = 1000;
const GUESSED = 200;
const EXPECTED = 800;
const HALF_EXPECTED = 400;

const HAND = 4;
const MOODS_TO_CHOOSE = 3;
const DECK = 100;
/** With up to this many players, one card that nobody wanted also leaves each hand after a round. */
const FRESH_UNTIL = 6;

/** More rounds get shorter speeches, so that a game stays under 20 minutes. */
const TALK_MS: Record<number, number> = { 4: 40_000, 5: 35_000, 6: 28_000 };
const roundsFor = (players: number) => (players === 3 ? 6 : players > 6 ? 4 : players);
/** Cards that each team plays, by the size of the bigger team. */
const PLAN = [
  { good: 2, terrible: 1, detail: 2 },
  { good: 2, terrible: 2, detail: 2 },
  { good: 2, terrible: 2, detail: 3 },
  { good: 3, terrible: 2, detail: 4 },
  { good: 3, terrible: 2, detail: 4 },
];
type Kind = keyof (typeof PLAN)[number];
const KINDS: Kind[] = ['good', 'terrible', 'detail'];

type Mood = { id: string; text: string };
interface Content { good: Card[]; terrible: Card[]; detail: Detail[]; moods: Mood[] }

interface Hands { good: Card[]; terrible: Card[]; detail: Detail[] }

interface Duty {
  side: Side;
  left: Record<Kind, number>;
  cast: number;
}

interface Figure {
  card: Card;
  terrible: boolean;
  side: Side;
  by: Player;
  detail?: { card: Detail; by: Player };
}

class TrolleyGame extends TimedGame implements Game {
  private phase: 'intro' | 'round' | 'scores' | 'final' = 'intro';
  private stage: TrolleyStage = 'cast';
  private rounds: number;
  private current = -1;
  private waiting: Player[];
  private driver!: Player;
  private moods: Mood[] = [];
  private mood?: Mood;
  private teams: [Player[], Player[]] = [[], []];
  private duties = new Map<Player, Duty>();
  private hands = new Map<Player, Hands>();
  private together = new Map<string, number>();
  private timesInSmall = new Map<Player, number>();
  private figures: Figure[] = [];
  /** Figures or details that the TV has shown so far. */
  private shown = 0;
  private pinned = 0;
  private turn = 0;
  private mayStop = false;
  private heard = new Step(this.ctx.clock);
  private enough = false;
  private objections: Player[] = [];
  private guesses = new Map<Player, Side>();
  private lever = 0;
  private confirmed = false;
  private hit?: Side;
  private victim?: Card;
  private gains = new Map<Player, { points: number; why: string }>();
  private lastBell = 0;
  private lastClang = 0;
  private scores: Scoreboard;

  constructor(ctx: GameContext, private content: Content) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    this.rounds = roundsFor(ctx.players.length);
    this.waiting = shuffle(ctx.players);
    if (ctx.players.length === 3) this.waiting.push(...this.waiting);
    for (const p of ctx.players) this.hands.set(p, { good: [], terrible: [], detail: [] });
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('trolleyIntro');
    this.step.hold(() => this.nextRound());
  }

  private get firstSpeaker(): Side {
    return this.current % 2 ? 1 : 0;
  }

  private get speaker(): Side | undefined {
    if (this.stage !== 'talk') return undefined;
    return this.turn ? other(this.firstSpeaker) : this.firstSpeaker;
  }

  private sideOf = (player: Player) => this.duties.get(player)?.side;

  private nextRound() {
    this.stop();
    this.current++;
    if (this.current >= this.rounds) {
      this.showFinal();
      return;
    }
    this.phase = 'round';
    this.stage = 'cast';
    this.figures = [];
    this.shown = this.pinned = this.turn = this.lever = 0;
    this.enough = this.confirmed = false;
    this.hit = this.victim = this.mood = undefined;
    this.objections = [];
    this.guesses.clear();
    this.gains.clear();
    this.scores.newRound();
    const at = Math.max(0, this.waiting.findIndex((p) => p.connected));
    [this.driver] = this.waiting.splice(at, 1);
    this.moods = this.content.moods.splice(0, MOODS_TO_CHOOSE);
    markUsed('trolley-moods', this.moods);
    this.split();
    this.deal();
    this.ctx.music('think');
    this.ctx.sfx('tram');
    this.ctx.say('trolleyDriver', nameOf(this.driver));
    this.collect(CAST_MS + this.ctx.say('trolleyCast'), () => this.showBoard());
  }

  /** Two teams that have played together, or been the smaller one, as little as possible. */
  private split() {
    const others = this.ctx.players.filter((p) => p !== this.driver);
    const half = Math.ceil(others.length / 2);
    const pairs = (team: Player[]) => team.flatMap((a, i) => team.slice(i + 1).map((b) => [a.id, b.id].sort().join()));
    const cost = (order: Player[]) => {
      const [big, small] = [order.slice(0, half), order.slice(half)];
      const again = [...pairs(big), ...pairs(small)].reduce((sum, key) => sum + (this.together.get(key) ?? 0) ** 2, 0);
      return again + (big.length === small.length ? 0 : small.reduce((sum, p) => sum + 2 * (this.timesInSmall.get(p) ?? 0) ** 2, 0));
    };
    const best = Array.from({ length: 60 }, () => shuffle(others)).reduce((a, b) => (cost(b) < cost(a) ? b : a));
    const teams = [best.slice(0, half), best.slice(half)];
    for (const key of teams.flatMap(pairs)) this.together.set(key, (this.together.get(key) ?? 0) + 1);
    if (teams[0].length > teams[1].length) for (const p of teams[1]) this.timesInSmall.set(p, (this.timesInSmall.get(p) ?? 0) + 1);
    this.teams = shuffle(teams) as [Player[], Player[]];
  }

  private get plan() {
    return PLAN[Math.max(...this.teams.map((t) => t.length)) - 1];
  }

  /** Both teams play the same cards, so a smaller team has more per person. */
  private deal() {
    this.duties.clear();
    const { plan } = this;
    this.teams.forEach((team, side) => {
      for (const p of team) this.duties.set(p, { side: side as Side, left: { good: 0, terrible: 0, detail: 0 }, cast: 0 });
      let seat = 0;
      for (const kind of ['good', 'terrible'] as const) {
        for (let i = 0; i < plan[kind]; i++) this.duties.get(team[seat++ % team.length])!.left[kind]++;
      }
      // From the other end, so whoever had fewer characters gets the details first.
      for (let i = 0; i < plan.detail; i++) this.duties.get(team[team.length - 1 - (i % team.length)])!.left.detail++;
    });
    for (const [player, duty] of this.duties) {
      duty.cast = duty.left.good + duty.left.terrible;
      for (const kind of KINDS) if (duty.left[kind]) this.fill(this.hands.get(player)!, kind);
    }
  }

  private fill(hands: Hands, kind: Kind) {
    const hand: { id: string }[] = hands[kind];
    if (hand.length >= HAND && this.ctx.players.length <= FRESH_UNTIL) hand.shift();
    const drawn = (this.content[kind] as { id: string }[]).splice(0, HAND - hand.length);
    markUsed(`trolley-${kind}`, drawn);
    hand.push(...drawn);
  }

  private taskOf(player: Player): Task | undefined {
    if (this.phase !== 'round') return undefined;
    if (player === this.driver) return this.stage === 'cast' && !this.mood ? 'mood' : undefined;
    const left = this.duties.get(player)?.left;
    if (this.stage === 'cast') return left?.good ? 'good' : left?.terrible ? 'terrible' : undefined;
    return this.stage === 'detail' && left?.detail ? 'detail' : undefined;
  }

  private put(player: Player, kind: 'good' | 'terrible', card: Card) {
    const duty = this.duties.get(player)!;
    const hands = this.hands.get(player)!;
    hands[kind] = hands[kind].filter((c) => c !== card);
    duty.left[kind]--;
    const terrible = kind === 'terrible';
    this.figures.push({ card, terrible, side: terrible ? other(duty.side) : duty.side, by: player });
  }

  private pin(player: Player, detail: Detail, figure: Figure) {
    const hands = this.hands.get(player)!;
    hands.detail = hands.detail.filter((d) => d !== detail);
    this.duties.get(player)!.left.detail--;
    figure.detail = { card: detail, by: player };
  }

  /** Nice details go to the own track, and the others to the opposite one. */
  private pinWell(player: Player) {
    const free = this.figures.filter((f) => !f.detail);
    const own = this.sideOf(player);
    const detail = pick(this.hands.get(player)!.detail);
    const fitting = free.filter((f) => (f.side === own) === detail.nice);
    this.pin(player, detail, pick(fitting.length ? fitting : free));
  }

  private finishCast() {
    this.mood ??= this.moods[0];
    for (const [player, { left }] of this.duties) {
      for (const kind of ['good', 'terrible'] as const) while (left[kind]) this.put(player, kind, pick(this.hands.get(player)![kind]));
    }
    // The good ones first, one on each track in turn.
    const order = (f: Figure) => {
      const same = this.figures.filter((o) => o.side === f.side && o.terrible === f.terrible);
      return (f.terrible ? 100 : 0) + same.indexOf(f) * 2 + f.side;
    };
    const orders = new Map(this.figures.map((f) => [f, order(f)]));
    this.figures.sort((a, b) => orders.get(a)! - orders.get(b)!);
  }

  private finishDetails() {
    for (const [player, { left }] of this.duties) while (left.detail) this.pinWell(player);
  }

  private get details() {
    return this.figures.filter((f) => f.detail);
  }

  private showBoard() {
    this.stop();
    this.finishCast();
    this.stage = 'board';
    this.ctx.say('trolleyBoard');
    this.step.after(1200, () => this.showNext());
    this.ctx.push();
  }

  private showNext() {
    if (this.shown === this.figures.length) {
      this.askDetails();
      return;
    }
    this.ctx.sfx(this.figures[this.shown].terrible ? 'stamp' : 'pop');
    this.shown++;
    this.step.after(SHOW_MS + (this.shown === this.figures.length ? 1200 : 0), () => this.showNext());
    this.ctx.push();
  }

  private askDetails() {
    this.stage = 'detail';
    this.collect(DETAIL_MS + this.ctx.say('trolleyDetails'), () => {
      this.finishDetails();
      this.stage = 'pin';
      this.step.after(600, () => this.pinNext());
      this.ctx.push();
    });
  }

  private pinNext() {
    if (this.pinned === this.details.length) {
      this.nextTalk(0);
      return;
    }
    this.ctx.sfx('paper');
    this.pinned++;
    this.step.after(SHOW_MS + (this.pinned === this.details.length ? 1500 : 0), () => this.pinNext());
    this.ctx.push();
  }

  private nextTalk(turn: number) {
    this.stop();
    if (turn > 1) {
      this.openFight();
      return;
    }
    this.turn = turn;
    this.stage = 'talk';
    this.ctx.music('none');
    this.ctx.sfx('ding');
    const team = this.teams[this.speaker!];
    for (const p of team) this.ctx.buzz(p, 300);
    const spoken = this.ctx.say('trolleyTalk', { text: `The ${LINES[this.speaker!]}.` });
    this.collect(TALK_MS[this.rounds] + spoken, () => this.nextTalk(turn + 1), false);
    this.waitToStop(spoken + HEARD_MS);
    if (!team.some((p) => p.connected)) this.step.after(spoken + 1500, () => this.nextTalk(turn + 1));
  }

  private waitToStop(ms: number) {
    this.heard.after(ms, () => {
      this.mayStop = true;
      this.ctx.push();
    });
  }

  /** Everybody argues, and secretly guesses what the driver will do. */
  private openFight() {
    this.stage = 'free';
    this.ctx.music('tense');
    this.collect((this.rounds > 5 ? 14_000 : 20_000) + this.ctx.say('trolleyFree'), () => this.askLever(), false);
  }

  private askLever() {
    this.stop();
    this.stage = 'lever';
    this.ctx.music('tense');
    this.ctx.buzz(this.driver, 400);
    this.collect(LEVER_MS + this.ctx.say('trolleyLever', nameOf(this.driver)), () => this.go());
    if (!this.driver.connected) this.advance();
  }

  private go() {
    this.stop();
    const asleep = Math.abs(this.lever) < TURNED;
    this.hit = asleep ? pick<Side>([0, 1]) : this.lever < 0 ? 0 : 1;
    this.confirmed = !asleep;
    this.lever = this.hit ? 1 : -1;
    this.stage = 'go';
    this.ctx.music('none');
    this.ctx.sfx('tram');
    this.step.after(Math.max(2400, this.ctx.say(asleep ? 'trolleyAsleep' : 'trolleyGo') + 300), () => this.crash());
    this.ctx.push();
  }

  private crash() {
    this.stage = 'crash';
    this.step.after(700, () => {
      this.ctx.sfx('crash');
      this.step.after(2800, () => this.mourn());
    });
    this.ctx.push();
  }

  private mourn() {
    this.victim = pick(this.figures.filter((f) => f.side === this.hit)).card;
    const spoken = this.ctx.say('trolleyGoodbye', { text: `${this.victim.text}.` });
    this.step.after(Math.max(2500, spoken + 900), () => this.showResult());
    this.ctx.push();
  }

  private showResult() {
    this.stage = 'result';
    const saved = other(this.hit!);
    const right = [...this.guesses.values()].filter((side) => side === this.hit).length;
    const share = this.guesses.size ? right / this.guesses.size : 0;
    const bonus = !this.confirmed || share < 0.5 ? 0 : share > 0.5 ? EXPECTED : HALF_EXPECTED;
    for (const [player, { side }] of this.duties) {
      const guessed = this.guesses.get(player) === this.hit;
      const why = [side === saved ? 'Your track is safe' : 'Your track was hit', guessed ? 'and you saw it coming' : ''];
      this.gains.set(player, { points: (side === saved ? SAVED : 0) + (guessed ? GUESSED : 0), why: why.filter(Boolean).join(', ') });
    }
    const crowd = bonus === EXPECTED ? 'Most of them expected it' : bonus ? 'Half of them expected it' : 'Hardly anybody expected it';
    this.gains.set(this.driver, { points: bonus, why: this.confirmed ? crowd : 'You never pulled the lever' });
    for (const [player, { points }] of this.gains) this.scores.award(player, points);
    this.ctx.sfx(bonus ? 'applause' : 'boo');
    this.step.after(Math.max(7000, this.ctx.say(bonus ? 'trolleyExpected' : 'trolleySurprise') + 2500), () => {
      if (this.current + 1 === Math.ceil(this.rounds / 2)) this.showScores();
      else this.nextRound();
    });
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('trolleyScores') + 1500), () => this.nextRound());
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'trolleyWinner', 'trolleyLoser');
  }

  protected stop() {
    super.stop();
    this.heard.cancel();
    this.mayStop = false;
  }

  protected isDone(player: Player) {
    const driving = player === this.driver;
    switch (this.stage) {
      case 'cast':
      case 'detail': return !this.taskOf(player);
      case 'talk': return false;
      case 'free': return driving ? this.enough : this.guesses.has(player);
      case 'lever': return !driving || this.confirmed;
      default: return true;
    }
  }

  presence(player: Player) {
    if (this.phase !== 'round') return;
    if (this.stage !== 'talk') super.presence(player);
    else if (!this.teams[this.speaker!].some((p) => p.connected)) this.nextTalk(this.turn + 1);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'round') return;
    if (player === this.driver) this.drive(player, action, value);
    else this.defend(player, action, value);
  }

  private drive(player: Player, action: string, value: unknown) {
    if (action === 'mood' && this.taskOf(player) === 'mood') {
      const mood = this.moods.find((m) => m.id === value);
      if (!mood) return;
      this.mood = mood;
      this.submitted();
    } else if (action === 'bell' && ['board', 'detail', 'pin'].includes(this.stage)) {
      if (this.ctx.clock.now() - this.lastBell < BELL_MS) return;
      this.lastBell = this.ctx.clock.now();
      this.ctx.sfx('tram');
      this.stream({ bell: true });
    } else if (action === 'finish' && this.stage === 'talk' && this.mayStop) this.nextTalk(this.turn + 1);
    else if (action === 'enough' && this.stage === 'free' && !this.enough) {
      this.enough = true;
      this.submitted();
    } else if (this.stage === 'lever' && !this.confirmed) {
      if (action === 'lever' && typeof value === 'number' && Number.isFinite(value)) this.pull(value);
      if (action === 'confirm' && Math.abs(this.lever) >= TURNED) this.go();
    }
  }

  private pull(value: number) {
    const before = Math.sign(this.lever);
    this.lever = Math.min(1, Math.max(-1, value));
    this.stream({ lever: this.lever });
    if (Math.sign(this.lever) === before || this.ctx.clock.now() - this.lastClang < CLANG_MS) return;
    this.lastClang = this.ctx.clock.now();
    this.ctx.sfx('clang');
  }

  private stream(data: TrolleyStream) {
    this.ctx.stream(data);
  }

  private defend(player: Player, action: string, value: unknown) {
    const side = this.sideOf(player)!;
    const task = this.taskOf(player);
    const hands = this.hands.get(player)!;
    if (action === 'play' && (task === 'good' || task === 'terrible')) {
      const card = hands[task].find((c) => c.id === value);
      if (!card) return;
      this.put(player, task, card);
      this.submitted();
    } else if (action === 'pin' && task === 'detail') {
      const { detail: id, target } = (value ?? {}) as { detail?: unknown; target?: unknown };
      const detail = hands.detail.find((d) => d.id === id);
      const figure = this.figures.find((f) => f.card.id === target);
      if (!detail || !figure) return;
      if (figure.detail) {
        this.ctx.reject(player, 'Somebody was faster. Choose another one.');
        return;
      }
      this.pin(player, detail, figure);
      this.submitted();
    } else if (action === 'finish' && this.speaker === side && this.mayStop) this.nextTalk(this.turn + 1);
    else if (action === 'object' && this.stage === 'talk' && this.speaker !== side && !this.objections.includes(player)) {
      this.objections.push(player);
      this.ctx.sfx('stamp');
      this.ctx.push();
    } else if (action === 'guess' && this.stage === 'free' && (value === 0 || value === 1)) {
      this.guesses.set(player, value);
      this.submitted();
    } else if (action === 'wave' && this.stage === 'lever') this.stream({ wave: side });
  }

  autoplay(player: Player) {
    if (this.phase !== 'round' || Math.random() > 0.3) return;
    const task = this.taskOf(player);
    if (task === 'mood') this.action(player, 'mood', pick(this.moods).id);
    else if (task === 'detail') {
      this.pinWell(player);
      this.submitted();
    } else if (task) this.action(player, 'play', pick(this.hands.get(player)![task]).id);
    else if (this.stage === 'talk') {
      if (Math.random() < 0.15) this.action(player, 'object', undefined);
      else if (Math.random() < 0.2) this.action(player, 'finish', undefined);
    } else if (this.stage === 'free') {
      if (player === this.driver) this.action(player, 'enough', undefined);
      else if (!this.guesses.has(player)) this.action(player, 'guess', pick([0, 1]));
    } else if (this.stage === 'lever') {
      if (player !== this.driver) this.action(player, 'wave', undefined);
      else if (Math.abs(this.lever) >= TURNED && Math.random() < 0.35) this.action(player, 'confirm', undefined);
      else this.action(player, 'lever', pick([-1, -0.6, 0.1, 0.6, 1]));
    } else if (player === this.driver && Math.random() < 0.3) this.action(player, 'bell', undefined);
  }

  private get early() {
    return this.phase === 'round' && !['go', 'crash', 'result'].includes(this.stage);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const talking = this.early && !['talk', 'free', 'lever'].includes(this.stage);
    return [
      ...(talking ? [{ id: 'talk', label: 'Skip to the argument' }] : []),
      ...(this.early && this.stage !== 'lever' ? [{ id: 'lever', label: 'Skip to the lever' }] : []),
      ...(this.early ? [{ id: 'red', label: 'Hit the Red Line' }, { id: 'blue', label: 'Hit the Blue Line' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'game') {
      if (!player || this.phase === 'final') return;
      this.stop();
      this.scores.fakeRound(player, SAVED);
      this.scores.putFirst(player, 100);
      this.showFinal();
      return;
    }
    if (!this.early) return;
    this.stop();
    if (this.stage === 'cast') this.finishCast();
    this.finishDetails();
    this.shown = this.figures.length;
    this.pinned = this.details.length;
    if (action === 'talk') this.nextTalk(0);
    else if (action === 'lever') this.askLever();
    else {
      this.lever = action === 'red' ? -1 : 1;
      this.go();
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private track(side: Side): FigureView[] {
    const pinned = this.stage === 'detail' ? [] : this.details.slice(0, this.pinned);
    return this.figures.slice(0, this.shown).filter((f) => f.side === side).map((f) => ({
      ...f.card, terrible: f.terrible, by: f.by.id,
      detail: pinned.includes(f) ? { text: f.detail!.card.text, by: f.detail!.by.id } : undefined,
    }));
  }

  private get newest() {
    if (this.stage === 'board') return this.figures[this.shown - 1]?.card.id;
    return this.stage === 'pin' ? this.details[this.pinned - 1]?.card.id : undefined;
  }

  tvView(): SceneView<TrolleyTv> {
    if (this.phase !== 'round') return { scene: this.phase, timer: this.timer(), data: this.scores.tv() as TrolleyTv };
    const ids = (players: Player[]) => players.map((p) => p.id);
    const counting = this.timer() && ['cast', 'detail', 'free'].includes(this.stage);
    return {
      scene: `round-${this.current}`,
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        stage: this.stage,
        number: this.current + 1,
        of: this.rounds,
        driver: this.driver.id,
        mood: this.mood?.text,
        teams: [ids(this.teams[0]), ids(this.teams[1])],
        tracks: [this.track(0), this.track(1)],
        places: this.plan.good + this.plan.terrible,
        done: counting ? ids(this.ctx.players.filter((p) => this.isDone(p))) : [],
        newest: this.newest,
        speaker: this.speaker,
        objections: this.stage === 'talk' ? ids(this.objections.filter((p) => this.sideOf(p) !== this.speaker)) : [],
        lever: this.lever,
        hit: this.hit,
        victim: this.victim?.id,
        result: this.stage === 'result' ? {
          guessed: ids(this.ctx.players.filter((p) => this.guesses.has(p) && this.guesses.get(p) === this.hit)),
          guessers: this.guesses.size,
          driverPoints: this.gains.get(this.driver)!.points,
        } : undefined,
      },
    };
  }

  playerView(player: Player): SceneView<TrolleyPhone> {
    const score = this.scores.phone(player);
    if (this.phase !== 'round') return { scene: this.phase, timer: this.timer(), data: score as TrolleyPhone };
    const task = this.taskOf(player);
    const duty = this.duties.get(player);
    const left = !duty ? 0 : this.stage === 'cast' ? duty.left.good + duty.left.terrible : duty.left.detail;
    const hands = this.hands.get(player)!;
    const gain = this.stage === 'result' ? this.gains.get(player) : undefined;
    const doing = this.stage === 'cast' || this.stage === 'detail';
    return {
      scene: `${this.stage}-${this.current}-${doing ? `${left}${task ?? ''}` : this.turn}`,
      timer: this.timer(),
      data: {
        ...score,
        stage: this.stage,
        driver: this.driver.id,
        side: duty?.side,
        mood: this.mood?.text,
        task,
        left,
        tasks: !duty ? 0 : this.stage === 'cast' ? duty.cast : this.stage === 'detail' ? this.detailsOf(player) + left : 0,
        hand: task === 'mood' ? this.moods : task ? hands[task].map(({ id, text, ...c }) => ({ id, text, look: 'look' in c ? c.look : undefined })) : [],
        targets: task === 'detail' ? this.figures.map((f) => ({ ...f.card, side: f.side, taken: !!f.detail })) : [],
        speaker: this.speaker,
        mayStop: this.mayStop && (player === this.driver || (duty && duty.side === this.speaker)) || false,
        enough: this.enough,
        objected: this.objections.includes(player),
        guess: this.guesses.get(player),
        hit: ['crash', 'result'].includes(this.stage) ? this.hit : undefined,
        points: gain?.points,
        why: gain?.why,
      },
    };
  }

  private detailsOf(player: Player) {
    return this.figures.filter((f) => f.detail?.by === player).length;
  }
}

const TEAM_LINES = LINES.map((line) => `The ${line}.`);
const read = (cards: readonly Card[]) => cards.map((c) => `${c.text}.`);

export const trolley: GameDefinition<Content> = {
  id: 'trolley',
  name: 'Wrong Track',
  tagline: 'Somebody has to go. Discuss.',
  inspiredBy: 'Trial by Trolley',
  min: 3,
  max: 10,
  minutes: 20,
  party: 'teams',
  tags: ['dark', 'talk'],
  intro: 'trolleyIntro',
  lines: [...TEAM_LINES, ...read(GOOD), ...read(TERRIBLE)],
  prepare() {
    const content: Content = {
      good: pickUnused('trolley-good', GOOD, DECK),
      terrible: pickUnused('trolley-terrible', TERRIBLE, DECK),
      detail: pickUnused('trolley-detail', DETAILS, DECK),
      moods: pickUnused('trolley-moods', MOODS, 6 * MOODS_TO_CHOOSE),
    };
    const mixed = content.good.flatMap((card, i) => [card, content.terrible[i]]);
    return { content, lines: [...TEAM_LINES, ...read(mixed)] };
  },
  create: (ctx, { good, terrible, detail, moods }) =>
    new TrolleyGame(ctx, { good: [...good], terrible: [...terrible], detail: [...detail], moods: [...moods] }),
};
