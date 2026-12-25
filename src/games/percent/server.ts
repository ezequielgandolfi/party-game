import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { ROOM, type RoomQuestion } from './room.ts';
import {
  ALL_PICKS_BONUS, betsFor, CLIMB_MS, EXPERT_POINTS, PICK_POINTS, PICKS, pointsForBet, RANKED, ROOM_POINTS,
  type Bet, type PercentPhone, type PercentTv, type Question, type Stage, type Statement,
} from './view.ts';
import { WORLD, type Fact } from './world.ts';

const ANSWER_MS = 14_000;
const GUESS_MS = 45_000;
const BET_MS = 25_000;
const RANK_MS = 75_000;
const OPEN_MS = 900;
const OPEN_TOP_MS = 1900;

/** How often each player is the expert. */
export const turnsEach = (players: number) => [5, 4, 3, 2, 2][players - 2] ?? 1;
/** Two people would know each other's answers, so they only get questions about the world. */
export const roomRounds = (players: number) => {
  if (players < 3) return 0;
  return Math.min(5, Math.round(players * turnsEach(players) * (players < 5 ? 0.33 : 0.45)));
};
const MOST_ROUNDS = 12;
const MOST_ROOM = 5;

export interface Content {
  world: Fact[];
  room: RoomQuestion[];
  ranked: Fact[];
}

interface Round {
  expert: Player;
  fact: Fact;
  room?: RoomQuestion;
}

type Phase = 'intro' | 'answers' | 'guess' | 'bet' | 'reveal' | 'scores' | 'rank' | 'open' | 'final';

/** Nine statements with a clear top three. */
export function pickRanked(facts: Fact[]) {
  for (let i = 0; i < 300; i++) {
    const nine = shuffle(facts).slice(0, RANKED);
    const sorted = nine.map((f) => f.percent).sort((a, b) => b - a);
    if (sorted.every((p, at) => at === 0 || sorted[at - 1] > p) && sorted[PICKS - 1] - sorted[PICKS] >= 5) return nine;
  }
  throw new Error('No nine statements with different percentages');
}

function prepare() {
  const topics = new Set<string>();
  const fresh = pickUnused('percent', WORLD, WORLD.length >> 1).filter((f) => !topics.has(f.topic) && topics.add(f.topic));
  const ranked = pickRanked(fresh.filter((f) => f.short).slice(0, 24));
  const world = fresh.filter((f) => !ranked.includes(f)).slice(0, MOST_ROUNDS);
  const room = pickUnused('percent-room', ROOM, MOST_ROOM);
  return { content: { world, room, ranked }, lines: [...world, ...room].map((q) => q.text) };
}

/** Which rounds are about the room: spread over the game and over the experts. */
function roomTurns(experts: Player[], count: number) {
  const chosen: number[] = [];
  for (let i = 0; i < count; i++) {
    const [from, to] = [i, i + 1].map((n) => Math.floor((n * experts.length) / count));
    const had = (at: number) => chosen.filter((c) => experts[c] === experts[at]).length;
    const options = shuffle(experts.map((_, at) => at).slice(Math.max(1, from), to));
    chosen.push(options.sort((a, b) => had(a) - had(b))[0]);
  }
  return chosen;
}

class PercentGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private rounds: Round[];
  private current = -1;
  /** What each player said about the room, in the order of `asked`. */
  private asked: RoomQuestion[];
  private answers = new Map<Player, boolean[]>();
  private guess?: number;
  private machine = false;
  private locked = false;
  private bets = new Map<Player, Bet>();
  private stage: Stage = 'sides';
  private ranked: Fact[];
  private picks = new Map<Player, number[]>();
  private opened = 0;
  private scores: Scoreboard;

  constructor(ctx: GameContext, content: Content) {
    super(ctx);
    const { players } = ctx;
    this.scores = new Scoreboard(players);
    this.ranked = content.ranked;
    const order = shuffle(players);
    const experts = Array.from({ length: turnsEach(players.length) }, () => order).flat();
    const world = [...content.world];
    const take = (expert: Player) => world.splice(Math.max(0, world.findIndex((f) => !expert.junior || !f.hard)), 1)[0];
    this.asked = content.room.slice(0, roomRounds(players.length));
    this.rounds = experts.map((expert) => ({ expert, fact: take(expert) }));
    roomTurns(experts, this.asked.length).forEach((at, i) => (this.rounds[at].room = this.asked[i]));
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('percentIntro');
    this.step.hold(() => (this.asked.length ? this.startAnswers() : this.nextRound()));
  }

  private startAnswers() {
    this.phase = 'answers';
    markUsed('percent-room', this.asked);
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.collect(ANSWER_MS * this.asked.length + this.ctx.say('percentAnswers'), () => this.nextRound());
  }

  private get round() {
    return this.rounds[this.current];
  }

  private said(question: RoomQuestion) {
    const at = this.asked.indexOf(question);
    return [...this.answers.values()].map((a) => a[at]).filter((a) => a !== undefined);
  }

  private get kind() {
    return this.round.room ? 'room' as const : 'world' as const;
  }

  private get steps() {
    if (!this.round.room) return undefined;
    const count = this.said(this.round.room).length;
    return Array.from({ length: count + 1 }, (_, i) => Math.round((i / count) * 100));
  }

  private get truth() {
    const { room, fact } = this.round;
    if (!room) return fact.percent;
    const said = this.said(room);
    return Math.round((said.filter(Boolean).length / said.length) * 100);
  }

  private nextRound() {
    this.current++;
    if (!this.round) {
      this.showScores(() => this.startRank());
      return;
    }
    // One answer would show what that person said.
    if (this.round.room && this.said(this.round.room).length < 2) this.round.room = undefined;
    const { expert, room, fact } = this.round;
    if (!room) markUsed('percent', [fact]);
    this.phase = 'guess';
    this.guess = undefined;
    this.machine = false;
    this.locked = false;
    this.bets.clear();
    this.stage = 'sides';
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.ctx.buzz(expert, 200);
    this.ctx.say(room ? 'percentRoomTurn' : 'percentTurn', nameOf(expert));
    this.collect(GUESS_MS + this.ctx.say({ text: (room ?? fact).text }), () => this.startBets());
  }

  private startBets() {
    this.phase = 'bet';
    if (this.guess === undefined) {
      const { steps } = this;
      this.machine = true;
      this.guess = steps ? steps[steps.length >> 1] : 50;
    }
    this.ctx.music('tense');
    this.ctx.sfx('ding');
    const comment = this.machine ? 'percentNoGuess' : this.guess <= 25 ? 'percentLow' : this.guess >= 75 ? 'percentHigh' : 'percentMiddle';
    this.collect(BET_MS + this.ctx.say(comment), () => this.startReveal());
  }

  private startReveal() {
    this.phase = 'reveal';
    this.stage = 'sides';
    this.ctx.music('none');
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(2600, this.ctx.say('percentReveal') + 300), () => this.climb());
    this.ctx.push();
  }

  private climb() {
    this.stage = 'climb';
    this.ctx.sfx('drumroll');
    this.step.after(CLIMB_MS, () => this.showAnswer());
    this.ctx.push();
  }

  private get expertPoints() {
    if (this.machine) return 0;
    const { steps, truth } = this;
    if (steps) return ROOM_POINTS[Math.abs(steps.indexOf(truth) - steps.indexOf(this.guess!))] ?? 0;
    return EXPERT_POINTS.find((b) => Math.abs(truth - this.guess!) <= b.within)?.points ?? 0;
  }

  private pointsOf = (player: Player) => {
    const bet = this.bets.get(player);
    return bet ? pointsForBet(bet, this.guess!, this.truth) : 0;
  };

  private showAnswer() {
    this.stage = 'answer';
    this.scores.award(this.round.expert, this.expertPoints);
    for (const p of this.bets.keys()) this.scores.award(p, this.pointsOf(p));
    this.ctx.sfx(this.expertPoints >= 1000 ? 'truth' : 'pop');
    this.step.after(Math.max(6000, this.comment() + 1500), () => {
      const half = this.current + 1 === Math.ceil(this.rounds.length / 2);
      if (half) this.showScores(() => this.nextRound());
      else this.nextRound();
    });
    this.ctx.push();
  }

  private comment() {
    const { expert } = this.round;
    const bettors = [...this.bets.keys()];
    const right = bettors.filter((p) => this.pointsOf(p)).length;
    if (this.expertPoints >= 1000) return this.ctx.say('percentClose', nameOf(expert));
    if (bettors.length > 1 && right === bettors.length) return this.ctx.say('percentAllRight');
    if (bettors.length > 1 && !right) return this.ctx.say('percentAllWrong');
    if (!this.machine && Math.abs(this.guess! - this.truth) >= 25) return this.ctx.say('percentFar', nameOf(expert));
    return this.ctx.say('percentMixed');
  }

  private showScores(next: () => void) {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('percentScores') + 1500), () => {
      this.scores.newRound();
      next();
    });
    this.ctx.push();
  }

  private startRank() {
    this.phase = 'rank';
    this.current = this.rounds.length;
    markUsed('percent', this.ranked);
    this.ctx.music('tense');
    this.ctx.sfx('alarm');
    this.collect(RANK_MS + this.ctx.say('percentRank'), () => this.startOpening());
  }

  /** The indexes of the statements, highest first. */
  private get places() {
    return this.ranked.map((_, i) => i).sort((a, b) => this.ranked[b].percent - this.ranked[a].percent);
  }

  private hits(player: Player) {
    const top = this.places.slice(0, PICKS);
    return (this.picks.get(player) ?? []).filter((i) => top.includes(i)).length;
  }

  private startOpening() {
    this.phase = 'open';
    this.opened = 0;
    this.ctx.music('none');
    this.ctx.sfx('whoosh');
    this.step.after(this.ctx.say('percentOpen') + 300, () => this.openNext());
    this.ctx.push();
  }

  private openNext() {
    this.opened++;
    const top = this.opened > RANKED - PICKS;
    this.ctx.sfx(this.opened === RANKED ? 'truth' : top ? 'ding' : 'pop');
    if (this.opened < RANKED) {
      this.step.after(this.opened >= RANKED - PICKS ? OPEN_TOP_MS : OPEN_MS, () => this.openNext());
      this.ctx.push();
      return;
    }
    const { players } = this.ctx;
    for (const p of players) {
      const hits = this.hits(p);
      this.scores.award(p, hits * PICK_POINTS + (hits === PICKS ? ALL_PICKS_BONUS : 0));
    }
    const perfect = players.filter((p) => this.hits(p) === PICKS);
    const spoken = perfect.length ? this.ctx.say('percentPerfect', ...perfect.map(nameOf)) : this.ctx.say('percentRanked');
    this.step.after(Math.max(8000, spoken + 2500), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'percentWinner', 'percentLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'answers') return this.answered(player) === this.asked.length;
    // While the expert is away, the others don't end the turn.
    if (this.phase === 'guess') return player === this.round.expert ? this.locked : this.round.expert.connected;
    if (this.phase === 'bet') return player === this.round.expert || this.bets.has(player);
    return this.picks.has(player);
  }

  private answered(player: Player) {
    return this.answers.get(player)?.length ?? 0;
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'answers' && action === 'answer') this.answer(player, value);
    if (this.phase === 'guess' && player === this.round.expert && !this.locked) this.setGuess(action, value);
    if (this.phase === 'bet' && action === 'bet' && !this.isDone(player)) {
      const bet = betsFor(this.kind, this.guess!).find((b) => b === value);
      if (!bet) return;
      this.bets.set(player, bet);
      this.submitted();
    }
    if (this.phase === 'rank' && action === 'rank' && !this.isDone(player)) this.rank(player, value);
  }

  private answer(player: Player, value: unknown) {
    const { at, yes } = (value ?? {}) as { at?: unknown; yes?: unknown };
    if (at !== this.answered(player) || at >= this.asked.length || typeof yes !== 'boolean') return;
    this.answers.set(player, [...(this.answers.get(player) ?? []), yes]);
    if (this.isDone(player)) this.submitted();
    else this.ctx.push();
  }

  private setGuess(action: string, value: unknown) {
    if (action === 'lock' && this.guess !== undefined) {
      this.locked = true;
      this.submitted();
    }
    if (action !== 'set' || !Number.isInteger(value) || (value as number) < 0 || (value as number) > 100) return;
    const { steps } = this;
    if (steps && !steps.includes(value as number)) return;
    this.guess = value as number;
    this.ctx.stream({ at: this.guess });
  }

  private rank(player: Player, value: unknown) {
    if (!Array.isArray(value) || value.length !== PICKS || new Set(value).size !== PICKS) return;
    if (!value.every((i) => Number.isInteger(i) && i >= 0 && i < RANKED)) return;
    this.picks.set(player, value);
    this.submitted();
  }

  autoplay(player: Player) {
    if (this.phase === 'guess') {
      if (player !== this.round.expert || this.locked) return;
      // Wanders for a while, so that the TV has something to show.
      const near = this.truth + Math.round((Math.random() - 0.5) * 70);
      const { steps } = this;
      if (this.guess === undefined || Math.random() < 0.6) this.setGuess('set', steps ? pick(steps) : Math.max(1, Math.min(99, near)));
      else this.setGuess('lock', undefined);
      return;
    }
    if (Math.random() > 0.35) return;
    if (this.phase === 'answers') this.answer(player, { at: this.answered(player), yes: Math.random() < 0.5 });
    else if (this.phase === 'bet') this.action(player, 'bet', pick(betsFor(this.kind, this.guess!)));
    else if (this.phase === 'rank') this.action(player, 'rank', this.somePicks());
  }

  /** Better than chance, so that a perfect three happens. */
  private somePicks() {
    return shuffle(this.places.slice(0, PICKS + 2)).slice(0, PICKS);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'answers' ? [{ id: 'answers', label: 'Answer everything' }] : []),
      ...(this.phase === 'guess' ? [{ id: 'guess', label: 'Set the guess' }, { id: 'exact', label: 'Guess exactly right' }] : []),
      ...(this.phase === 'bet' ? [{ id: 'bets', label: 'Place all bets' }] : []),
      ...(this.phase === 'rank' ? [{ id: 'ranks', label: 'Pick for everybody' }] : []),
      ...(this.phase !== 'rank' && this.phase !== 'open' ? [{ id: 'last', label: 'Go to the last round' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    const { players } = this.ctx;
    if (action === 'answers' && this.phase === 'answers') {
      this.stop();
      for (const p of players) this.answers.set(p, this.asked.map((_, i) => this.answers.get(p)?.[i] ?? Math.random() < 0.5));
      this.nextRound();
    } else if ((action === 'guess' || action === 'exact') && this.phase === 'guess') {
      this.stop();
      this.guess = action === 'exact' ? this.truth : pick(this.steps ?? [12, 30, 44, 58, 71, 90]);
      this.startBets();
    } else if (action === 'bets' && this.phase === 'bet') {
      this.stop();
      for (const p of players) if (!this.isDone(p)) this.bets.set(p, pick(betsFor(this.kind, this.guess!)));
      this.startReveal();
    } else if (action === 'ranks' && this.phase === 'rank') {
      this.stop();
      for (const p of players) if (!this.picks.has(p)) this.picks.set(p, this.somePicks());
      this.startOpening();
    } else if (action === 'last') {
      this.stop();
      this.startRank();
    } else if (action === 'game' && winner) {
      this.stop();
      this.scores.fakeRound(winner, 1000);
      this.scores.putFirst(winner, 100);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private get playing() {
    return this.phase === 'guess' || this.phase === 'bet' || this.phase === 'reveal';
  }

  private get known() {
    return this.phase === 'reveal' && this.stage === 'answer';
  }

  private question(): Question | undefined {
    if (!this.playing) return undefined;
    const { room, fact, expert } = this.round;
    return { text: (room ?? fact).text, expert: expert.id, number: this.current + 1, of: this.rounds.length, steps: this.steps };
  }

  private statements(): Statement[] {
    if (this.phase !== 'rank' && this.phase !== 'open') return [];
    const { places } = this;
    return this.ranked.map((f, i) => {
      const place = places.indexOf(i) + 1;
      const open = this.phase === 'open' && place > RANKED - this.opened;
      const pickers = open ? this.ctx.players.filter((p) => this.picks.get(p)?.includes(i)).map((p) => p.id) : [];
      return { text: f.short!, pickers, ...(open && { percent: f.percent, source: f.source, place }) };
    });
  }

  private scene() {
    return this.playing ? `${this.phase}-${this.current}` : this.phase;
  }

  tvView(): SceneView<PercentTv> {
    const { players } = this.ctx;
    const reveal = this.phase === 'reveal';
    const { expert } = this.round ?? {};
    const ready = players.filter((p) => (this.phase !== 'bet' || p !== expert) && this.isDone(p));
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        kind: this.playing ? this.kind : undefined,
        question: this.question(),
        guess: this.playing ? this.guess : undefined,
        machine: this.playing && this.machine,
        ready: this.timer() && this.phase !== 'guess' ? ready.map((p) => p.id) : [],
        stage: reveal ? this.stage : undefined,
        bets: reveal
          ? players.filter((p) => p !== expert).map((p) => ({ id: p.id, bet: this.bets.get(p), points: this.known ? this.pointsOf(p) : 0 }))
          : [],
        truth: reveal && this.stage !== 'sides' ? this.truth : undefined,
        source: this.known ? (this.round.room ? 'You, a moment ago' : this.round.fact.source) : undefined,
        expertPoints: this.known ? this.expertPoints : 0,
        statements: this.statements(),
      },
    };
  }

  playerView(player: Player): SceneView<PercentPhone> {
    const number = this.answered(player);
    const answering = this.phase === 'answers' && number < this.asked.length;
    const expert = this.round?.expert === player;
    const over = this.phase === 'open' && this.opened === RANKED;
    return {
      scene: this.phase === 'answers' ? (answering ? `answers-${number}` : 'answered') : this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        role: this.playing ? (expert ? 'expert' : 'crowd') : undefined,
        kind: this.playing ? this.kind : undefined,
        question: this.question(),
        guess: this.playing && (expert || this.phase !== 'guess') ? this.guess : undefined,
        secret: answering ? { text: this.asked[number].text, number: number + 1, of: this.asked.length } : undefined,
        bet: this.playing ? this.bets.get(player) : undefined,
        points: this.known ? (expert ? this.expertPoints : this.pointsOf(player)) : undefined,
        statements: this.phase === 'rank' ? this.ranked.map((f) => f.short!) : [],
        picks: this.picks.get(player),
        hits: over ? this.hits(player) : undefined,
      },
    };
  }
}

export const percent: GameDefinition<Content> = {
  id: 'percent',
  name: 'Percent Panic',
  tagline: 'Most people are wrong about most people.',
  inspiredBy: 'Guesspionage',
  min: 2,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['quiz', 'people'],
  intro: 'percentIntro',
  lines: [...WORLD, ...ROOM].map((q) => q.text),
  prepare,
  create: (ctx, content) => new PercentGame(ctx, content),
};
