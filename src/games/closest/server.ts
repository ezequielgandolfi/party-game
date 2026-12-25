import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { QUESTIONS, type NumberQuestion } from './questions.ts';
import { CHIPS, MOST_DIGITS, withUnit, type ClosestPhone, type ClosestStage, type ClosestTv } from './view.ts';

const ROUNDS = 7;
const SCORES_AFTER = 4;
const GUESS_MS = 40_000;
const BET_MS = 35_000;
const CLOSEST = 1000;
const EXACT = 1000;
/** Chips pay more the further a guess is from the middle one. */
const CHIP = 400;
const CHIP_STEP = 200;

const answerLine = (q: NumberQuestion) => `The answer is ${withUnit(q.answer, q.unit)}.`;

class ClosestGame extends TimedGame implements Game {
  private phase: 'intro' | 'round' | 'scores' | 'final' = 'intro';
  private stage: ClosestStage = 'guess';
  private current = -1;
  private guesses = new Map<Player, number>();
  private bets = new Map<Player, number[]>();
  private scores: Scoreboard;

  constructor(ctx: GameContext, private questions: NumberQuestion[]) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('closestIntro');
    this.step.hold(() => this.nextQuestion());
  }

  private get question() {
    return this.questions[this.current];
  }

  private nextQuestion() {
    this.stop();
    this.current++;
    if (!this.question) {
      this.phase = 'final';
      this.scores.finale(this.ctx, this.step, 'closestWinner', 'closestLoser');
      return;
    }
    markUsed('closest', [this.question]);
    this.phase = 'round';
    this.stage = 'guess';
    this.guesses.clear();
    this.bets.clear();
    this.scores.newRound();
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.ctx.say('closestQuestion');
    this.collect(GUESS_MS + this.ctx.say({ text: this.question.text }), () => this.askBets());
  }

  /** The different guesses, from low to high. */
  private get values() {
    return [...new Set(this.guesses.values())].sort((a, b) => a - b);
  }

  private pays(value: number) {
    const { values } = this;
    return CHIP + CHIP_STEP * Math.floor(Math.abs(values.indexOf(value) - (values.length - 1) / 2));
  }

  private get closest() {
    const miss = (v: number) => Math.abs(v - this.question.answer);
    const best = Math.min(...this.values.map(miss));
    return this.values.filter((v) => miss(v) === best);
  }

  private askBets() {
    if (this.values.length < 2) {
      this.reveal();
      return;
    }
    this.stage = 'bet';
    this.ctx.sfx('card');
    this.collect(BET_MS + this.ctx.say('closestBet'), () => this.reveal());
  }

  private reveal() {
    this.stage = 'drumroll';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(2300, this.ctx.say('closestReveal') + 300), () => this.showAnswer());
    this.ctx.push();
  }

  private pointsOf(player: Player) {
    const { closest } = this;
    const guess = this.guesses.get(player);
    let points = 0;
    if (guess !== undefined && closest.includes(guess)) points += CLOSEST + (guess === this.question.answer ? EXACT : 0);
    for (const bet of this.bets.get(player) ?? []) if (closest.includes(bet)) points += this.pays(bet);
    return points;
  }

  private showAnswer() {
    this.stage = 'answer';
    for (const p of this.ctx.players) this.scores.award(p, this.pointsOf(p));
    this.ctx.sfx(this.guesses.size ? 'truth' : 'timeup');
    this.ctx.say({ text: answerLine(this.question) });
    this.step.after(Math.max(6000, this.comment() + 1500), () => {
      if (this.current + 1 === SCORES_AFTER) this.showScores();
      else this.nextQuestion();
    });
    this.ctx.push();
  }

  private comment() {
    if (!this.guesses.size) return this.ctx.say('closestNobody');
    const { answer } = this.question;
    const best = [...this.guesses].filter(([, v]) => this.closest.includes(v)).map(([p]) => nameOf(p));
    if (this.closest[0] === answer) return this.ctx.say('closestExact', ...best.slice(0, 3));
    if (Math.abs(this.closest[0] - answer) > answer / 2) return this.ctx.say('closestAwful', ...best.slice(0, 3));
    return this.ctx.say('closestNear', ...best.slice(0, 3));
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('closestScores') + 1500), () => this.nextQuestion());
    this.ctx.push();
  }

  protected isDone(player: Player) {
    return this.stage === 'guess' ? this.guesses.has(player) : this.bets.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'round' || this.isDone(player)) return;
    if (this.stage === 'guess' && action === 'guess') {
      if (!Number.isInteger(value) || (value as number) < 0 || (value as number) >= 10 ** MOST_DIGITS) return;
      this.guesses.set(player, value as number);
      this.submitted();
    }
    if (this.stage === 'bet' && action === 'bet') {
      const bets = Array.isArray(value) ? value.filter((v) => this.values.includes(v)) : [];
      if (bets.length !== CHIPS) return;
      this.bets.set(player, bets);
      this.submitted();
    }
  }

  autoplay(player: Player) {
    if (Math.random() > 0.25 || this.phase !== 'round' || this.isDone(player)) return;
    const { values, question } = this;
    const any = () => values[Math.floor(Math.random() * values.length)];
    if (this.stage === 'guess') {
      const spread = question.unit === 'year' ? 0.98 + Math.random() * 0.03 : 0.4 + Math.random() * 1.4;
      this.action(player, 'guess', Math.min(10 ** MOST_DIGITS - 1, Math.round(question.answer * spread)));
    } else if (this.stage === 'bet') this.action(player, 'bet', [any(), any()]);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const asking = this.phase === 'round' && this.stage !== 'answer';
    return [
      ...(asking ? [{ id: 'exact', label: 'Knows the answer', player: true }, { id: 'awful', label: 'All far away' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    this.stop();
    if (action === 'game' && winner) {
      this.scores.fakeRound(winner, 1000);
      this.scores.putFirst(winner, 100);
      this.current = this.questions.length;
      this.nextQuestion();
      return;
    }
    const { answer } = this.question;
    this.ctx.players.forEach((p, i) => this.guesses.set(p, p === winner ? answer : (answer + 3) * (i + 2)));
    const target = this.values[0];
    for (const p of this.ctx.players) this.bets.set(p, [target, this.values[this.values.length - 1]]);
    this.reveal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private board() {
    return this.values.map((value) => ({
      value,
      by: [...this.guesses].filter(([, v]) => v === value).map(([p]) => p.id),
      pays: this.pays(value),
    }));
  }

  tvView(): SceneView<ClosestTv> {
    const { question } = this;
    const answered = this.phase === 'round' && this.stage === 'answer';
    const shown = answered || this.stage === 'drumroll';
    return {
      scene: this.phase === 'round' ? `round-${this.current}` : this.phase,
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        done: this.timer() ? this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id) : [],
        stage: this.stage,
        number: this.current + 1,
        of: this.questions.length,
        text: question?.text ?? '',
        unit: question?.unit,
        board: this.phase !== 'round' || this.stage === 'guess' ? [] : this.board().map((g) => ({
          ...g,
          chips: shown ? [...this.bets].flatMap(([p, bets]) => bets.filter((b) => b === g.value).map(() => p.id)) : undefined,
          closest: answered ? this.closest.includes(g.value) : undefined,
        })),
        answer: answered ? question?.answer : undefined,
        won: answered ? this.ctx.players.map((p) => ({ id: p.id, points: this.pointsOf(p) })).filter((w) => w.points) : undefined,
      },
    };
  }

  playerView(player: Player): SceneView<ClosestPhone> {
    const { question } = this;
    const stage = this.stage === 'drumroll' || this.stage === 'answer' ? 'reveal' : this.stage;
    const answered = this.phase === 'round' && this.stage === 'answer';
    return {
      scene: this.phase === 'round' ? `${stage}-${this.current}` : this.phase,
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        text: question?.text ?? '',
        unit: question?.unit,
        guess: this.guesses.get(player),
        board: this.stage === 'bet' ? this.board() : [],
        bets: this.bets.get(player),
        answer: answered ? question.answer : undefined,
        points: answered ? this.pointsOf(player) : undefined,
      },
    };
  }
}

export const closest: GameDefinition<NumberQuestion[]> = {
  id: 'closest',
  name: 'Closest Wins',
  tagline: 'Guess a number. Then bet on a better guess.',
  inspiredBy: 'Wits & Wagers',
  min: 3,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['quiz', 'risk'],
  intro: 'closestIntro',
  lines: QUESTIONS.flatMap((q) => [q.text, answerLine(q)]),
  prepare() {
    const content = pickUnused('closest', QUESTIONS, ROUNDS);
    return { content, lines: content.flatMap((q) => [q.text, answerLine(q)]) };
  },
  create: (ctx, questions) => new ClosestGame(ctx, questions),
};
