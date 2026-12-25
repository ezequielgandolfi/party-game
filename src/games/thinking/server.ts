import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player, Prepared } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { byName, differ, fits, QUESTION_IDS, THINGS, type Question, type Thing } from './things.ts';
import { FIRST_POINTS, LAST_POINTS, LEAST_POINTS, MISS_COST, QUESTION_COST, type Asked, type ThinkingPhone, type ThinkingSeat, type ThinkingView } from './view.ts';

const ROUNDS = 4;
const MOST_QUESTIONS = 12;
/** Once somebody knows it, the others don't get all of the questions any more. */
const AFTER_FIRST = 4;
const OFFERS = 6;
const OPTIONS = 6;
const ASK_MS = 25_000;
const ANSWER_MS = 3500;
const LAST_MS = 25_000;
const REVEAL_MS = 8000;

/** Questions that still say something, given what is already known. At most one of them has no clear answer. */
export function offersFor(thing: Thing, asked: Asked[]): Question[] {
  const left = THINGS.filter((t) => fits(t, asked));
  const useful = shuffle(QUESTION_IDS.filter((q) => !asked.some((a) => a.q === q))).map((q) => {
    const yes = left.filter((t) => t.answers[q] === 'yes').length;
    const no = left.filter((t) => t.answers[q] === 'no').length;
    return { q, split: Math.min(yes, no) / left.length };
  }).filter((x) => x.split > 0).sort((a, b) => b.split - a.split);
  const clear = useful.filter((x) => thing.answers[x.q] !== 'maybe');
  const vague = useful.filter((x) => thing.answers[x.q] === 'maybe').slice(0, 1);
  // Half good ones and half anything, so that it matters what they choose.
  const best = shuffle(clear.slice(0, 6)).slice(0, OFFERS / 2);
  const rest = shuffle([...vague, ...clear.filter((x) => !best.includes(x)).slice(0, 14)]).slice(0, OFFERS - best.length);
  return shuffle([...best, ...rest]).map((x) => x.q);
}

/** The thing itself, among those that are the most like it. */
export function optionsFor(thing: Thing, asked: Asked[]) {
  const alike = shuffle(THINGS.filter((t) => t !== thing))
    .map((t) => ({ t, distance: differ(t, thing).length + (fits(t, asked) ? 0 : 6) })).sort((a, b) => a.distance - b.distance);
  return shuffle([thing, ...alike.slice(0, OPTIONS - 1).map((a) => a.t)]).map((t) => t.id);
}

interface Seat {
  player: Player;
  /** How many answers there were when they guessed it. */
  solvedAt?: number;
  misses: number;
  missed?: { name: string; at: number };
  choice?: string;
  points?: number;
  found: number;
}

class ThinkingGame extends TurnGame implements Game {
  private phase: 'intro' | 'think' | 'final' = 'intro';
  private stage: ThinkingView['stage'] = 'start';
  private round = 0;
  private asked: Asked[] = [];
  private offers: Question[] = [];
  private options: string[] = [];
  private asker: Player;
  private seats: Seat[];
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private things: Thing[]) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'thinking');
    this.seats = ctx.players.map((player) => ({ player, misses: 0, found: 0 }));
    this.asker = pick(ctx.players);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('thinkingIntro');
    this.step.hold(() => {
      this.phase = 'think';
      this.ctx.music('think');
      this.begin();
    });
  }

  private get thing() {
    return this.things[this.round];
  }

  private get worth() {
    return Math.max(LEAST_POINTS, FIRST_POINTS - this.asked.length * QUESTION_COST);
  }

  private begin() {
    this.stop();
    markUsed('thinking', [this.thing]);
    this.stage = 'start';
    this.asked = [];
    this.board.newRound();
    for (const s of this.seats) Object.assign(s, { solvedAt: undefined, misses: 0, missed: undefined, choice: undefined, points: undefined });
    this.ctx.sfx('whoosh');
    this.step.after(this.ctx.say('thinkingStart') + 300, () => this.ask());
    this.ctx.push();
  }

  private solved = (player: Player) => this.seatOf(player).solvedAt !== undefined;
  private seatOf = (player: Player) => this.seats.find((s) => s.player === player)!;

  private ask() {
    this.stop();
    const first = Math.min(...this.seats.map((s) => s.solvedAt ?? Infinity));
    if (this.seats.every((s) => s.solvedAt !== undefined)) return this.reveal();
    this.offers = offersFor(this.thing, this.asked);
    if (this.asked.length >= Math.min(MOST_QUESTIONS, first + AFTER_FIRST) || !this.offers.length) return this.lastChance();
    this.asker = this.after(this.asker, (p) => !this.solved(p) && p.connected) ?? this.after(this.asker, (p) => !this.solved(p))!;
    this.stage = 'ask';
    this.waitFor(this.asker, ASK_MS, () => (this.ctx.players.length === 1 ? this.showFinal() : this.answer(pick(this.offers))));
  }

  private answer(q: Question) {
    this.stop();
    this.stage = 'answer';
    const answer = this.thing.answers[q];
    this.asked.push({ q, answer, by: this.asker.id });
    this.ctx.sfx(answer === 'yes' ? 'good' : answer === 'no' ? 'latch' : 'boing');
    if (!this.ctx.talking()) this.ctx.say(({ yes: 'thinkingYes', no: 'thinkingNo', maybe: 'thinkingMaybe' } as const)[answer]);
    this.step.after(Math.max(ANSWER_MS, this.ctx.talking() + 300), () => this.ask());
    this.ctx.push();
  }

  private guess(seat: Seat, name: string) {
    const { player } = seat;
    if (!byName.has(name) || seat.solvedAt !== undefined || seat.missed?.at === this.asked.length) return;
    if (name === this.thing.id) {
      seat.solvedAt = this.asked.length;
      seat.points = Math.max(LEAST_POINTS, this.worth - seat.misses * MISS_COST);
      this.ctx.sfx('levelup');
      if (!this.ctx.talking()) this.ctx.say('thinkingSolved', nameOf(player));
      if (this.stage === 'ask' && (this.mayAct(player) || this.seats.every((s) => s.solvedAt !== undefined))) {
        this.stop();
        this.step.after(this.ctx.talking() + 600, () => this.ask());
      }
    } else {
      seat.misses++;
      seat.missed = { name, at: this.asked.length };
      this.ctx.sfx('damage');
      if (!this.ctx.talking()) this.ctx.say('thinkingWrong', nameOf(player));
    }
    this.ctx.push();
  }

  private lastChance() {
    this.stage = 'last';
    this.options = optionsFor(this.thing, this.asked);
    if (!this.ctx.talking()) this.ctx.say('thinkingLast');
    this.collectCalmly(LAST_MS, () => (this.ctx.players.length === 1 && !this.isDone(this.asker) ? this.showFinal() : this.reveal()));
  }

  private reveal() {
    this.stop();
    this.stage = 'reveal';
    for (const s of this.seats) {
      if (s.solvedAt === undefined) s.points = s.choice === this.thing.id ? LAST_POINTS : 0;
      if (s.points) {
        s.found++;
        this.board.award(s.player, s.points);
      }
    }
    this.ctx.sfx(this.seats.some((s) => s.points) ? 'fanfare' : 'trombone');
    this.ctx.say(this.seats.some((s) => s.points) ? 'thinkingReveal' : 'thinkingNobody', { text: `${this.thing.id}.` });
    this.step.after(Math.max(REVEAL_MS, this.ctx.talking() + 2500), () => this.nextThing());
    this.ctx.push();
  }

  private nextThing() {
    if (++this.round < this.things.length) this.begin();
    else this.showFinal();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'thinkingWinner', loser: 'thinkingLoser', record: 'thinkingRecord', alone: 'thinkingAloneEnd' },
      (p) => `read his mind ${this.seatOf(p).found} of ${this.things.length} times`);
  }

  protected isDone(player: Player) {
    if (this.stage !== 'last') return super.isDone(player);
    return this.solved(player) || this.seatOf(player).choice !== undefined;
  }

  action(player: Player, action: string, value: unknown) {
    const seat = this.seatOf(player);
    if (this.phase !== 'think' || !seat) return;
    const open = this.stage === 'ask' || this.stage === 'answer';
    if (action === 'ask' && this.stage === 'ask' && this.mayAct(player) && this.offers.includes(value as Question)) this.answer(value as Question);
    else if (action === 'guess' && open && this.asked.length) this.guess(seat, value as string);
    else if (action === 'choose' && this.stage === 'last' && this.collecting && !this.isDone(player) && this.options.includes(value as string)) {
      seat.choice = value as string;
      this.submitted();
    }
  }

  autoplay(player: Player) {
    if (this.phase !== 'think' || Math.random() < 0.6) return;
    if (this.stage === 'last') this.action(player, 'choose', pick(this.options));
    else if (this.stage === 'ask' && this.mayAct(player)) this.action(player, 'ask', pick(this.offers));
    else if (this.asked.length > 4 && Math.random() < 0.15) this.action(player, 'guess', pick(THINGS.filter((t) => fits(t, this.asked))).id);
  }

  devActions(): DevAction[] {
    if (this.phase !== 'think') return [];
    return [{ id: 'peek', label: `He thinks of: ${this.thing.id}` }, { id: 'solve', label: 'Knows it', player: true }, { id: 'last', label: 'Last chance' }, { id: 'reveal', label: 'Reveal' }, { id: 'end', label: 'Last thing' }];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'think' || this.stage === 'reveal') return;
    if (action === 'solve' && player) this.guess(this.seatOf(player), this.thing.id);
    else if (action === 'last') {
      this.stop();
      this.lastChance();
    } else if (action === 'reveal') this.reveal();
    else if (action === 'end') {
      this.round = this.things.length - 1;
      this.begin();
    }
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'think' && this.stage === 'reveal');
  }

  private seatView = (s: Seat): ThinkingSeat => ({
    id: s.player.id, score: this.board.of(s.player), solved: s.solvedAt !== undefined, chose: s.choice !== undefined, misses: s.misses,
    points: this.stage === 'reveal' ? s.points : undefined,
  });

  private get shown() {
    return { asker: this.stage === 'ask' ? this.asker.id : undefined, thing: this.stage === 'reveal' ? this.thing.id : undefined };
  }

  tvView(): SceneView<ThinkingView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return {
      scene: `think-${this.round}`, timer: this.timer(),
      data: { stage: this.stage, round: this.round, rounds: this.things.length, asked: this.asked, most: MOST_QUESTIONS, seats: this.seats.map(this.seatView), ...this.shown },
    };
  }

  playerView(player: Player): SceneView<ThinkingPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const s = this.seatOf(player);
    const asks = this.stage === 'ask' && this.asker === player && this.mayAct(player);
    return {
      scene: 'think', timer: asks || this.stage === 'last' ? this.timer() : undefined,
      data: {
        stage: this.stage, round: this.round, asked: this.asked, offers: asks ? this.offers : undefined, solved: s.solvedAt !== undefined,
        missed: s.missed?.at === this.asked.length ? s.missed.name : undefined, worth: Math.max(LEAST_POINTS, this.worth - s.misses * MISS_COST),
        options: this.stage === 'last' ? this.options : undefined, choice: s.choice, points: s.points, ...this.shown,
      },
    };
  }
}

export const thinking: GameDefinition<Thing[]> = {
  id: 'thinking',
  name: 'Norbert Is Thinking of Something',
  tagline: 'Ask him yes or no. He would rather say neither.',
  inspiredBy: '20 Questions',
  min: 1,
  max: 10,
  minutes: 12,
  party: 'rivals',
  tags: ['kids', 'quiz', 'words'],
  intro: 'thinkingIntro',
  lines: THINGS.map((t) => `${t.id}.`),
  prepare(): Prepared<Thing[]> {
    const content = pickUnused('thinking', THINGS, ROUNDS);
    return { content, lines: content.map((t) => `${t.id}.`) };
  },
  create: (ctx, content) => new ThinkingGame(ctx, content),
};
