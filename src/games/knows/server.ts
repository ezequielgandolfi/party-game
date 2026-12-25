import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { QUESTIONS, type Question } from './questions.ts';
import type { AskView, KnowsPhone, KnowsTv } from './view.ts';

const ANSWER_MS = 30_000;
const GUESS_MS = 30_000;
const RIGHT = 1000;
const SURE_RIGHT = 2000;
const SURE_WRONG = -500;
/** With more questions than this, the scores also show halfway. */
const LONG_GAME = 5;
const MOST_QUESTIONS = 10;

const questionsEach = (players: number) => (players <= 3 ? 3 : players <= 5 ? 2 : 1);

type Phase = 'intro' | 'answer' | 'guess' | 'reveal' | 'scores' | 'final';

interface Card {
  star: Player;
  question: Question;
  answer?: number;
}

class KnowsGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private cards: Card[];
  /** The cards that were answered, in the order they're shown. */
  private shown: Card[] = [];
  private current = -1;
  private picks = new Map<Player, { option: number; sure: boolean }>();
  private usedSure = new Set<Player>();
  private revealed = false;
  private scores: Scoreboard;

  constructor(ctx: GameContext, questions: Question[]) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    const players = shuffle(ctx.players);
    const count = players.length * questionsEach(players.length);
    this.cards = questions.slice(0, count).map((question, i) => ({ star: players[i % players.length], question }));
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('knowsIntro');
    this.step.hold(() => this.startAnswering());
  }

  private startAnswering() {
    this.phase = 'answer';
    markUsed('knows', this.cards.map((c) => c.question));
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.collect(ANSWER_MS * questionsEach(this.ctx.players.length) + this.ctx.say('knowsAnswer'), () => this.startGuessing());
  }

  private startGuessing() {
    this.shown = this.cards.filter((c) => c.answer !== undefined);
    if (this.shown.length) this.nextCard();
    else {
      this.phase = 'scores';
      this.step.after(this.ctx.say('knowsNothing') + 1000, () => this.showFinal());
      this.ctx.push();
    }
  }

  private get card() {
    return this.shown[this.current];
  }

  private nextCard() {
    this.current++;
    if (!this.card) {
      this.showFinal();
      return;
    }
    this.phase = 'guess';
    this.picks.clear();
    this.revealed = false;
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.ctx.say('knowsTurn', nameOf(this.card.star));
    this.collect(GUESS_MS + this.ctx.say({ text: this.card.question.text }), () => this.startReveal());
  }

  private pointsOf(player: Player) {
    const pick = this.picks.get(player);
    if (!pick) return 0;
    if (pick.option === this.card.answer) return pick.sure ? SURE_RIGHT : RIGHT;
    return pick.sure ? SURE_WRONG : 0;
  }

  private get right() {
    return [...this.picks].filter(([, pick]) => pick.option === this.card.answer).map(([player]) => player);
  }

  /** Being predictable pays: the share of the others who got it right. */
  private get starPoints() {
    return Math.round((RIGHT * this.right.length) / (this.ctx.players.length - 1) / 50) * 50;
  }

  private startReveal() {
    this.phase = 'reveal';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(2200, this.ctx.say('knowsReveal') + 300), () => this.showAnswer());
    this.ctx.push();
  }

  private showAnswer() {
    this.revealed = true;
    for (const p of this.picks.keys()) this.scores.award(p, this.pointsOf(p));
    this.scores.award(this.card.star, this.starPoints);
    this.ctx.sfx(this.right.length ? 'truth' : 'timeup');
    this.step.after(Math.max(5000, this.comment() + 1500), () => {
      const half = Math.ceil(this.shown.length / 2);
      if (this.shown.length > LONG_GAME && this.current + 1 === half) this.showScores();
      else this.nextCard();
    });
    this.ctx.push();
  }

  private comment() {
    const { right } = this;
    const guessers = this.ctx.players.length - 1;
    const burnt = [...this.picks].find(([p, pick]) => pick.sure && !right.includes(p));
    if (right.length === guessers) return this.ctx.say('knowsAll', nameOf(this.card.star));
    if (burnt) return this.ctx.say('knowsBurnt', nameOf(burnt[0]));
    return right.length ? this.ctx.say('knowsSome', ...right.slice(0, 3).map(nameOf)) : this.ctx.say('knowsNone', nameOf(this.card.star));
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('knowsScores') + 1500), () => {
      this.scores.newRound();
      this.nextCard();
    });
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'knowsWinner', 'knowsLoser');
  }

  /** The next question that the player has to answer about themself. */
  private own(player: Player) {
    const cards = this.cards.filter((c) => c.star === player);
    const next = cards.findIndex((c) => c.answer === undefined);
    const number = next < 0 ? cards.length - 1 : next;
    return { card: cards[number], number, of: cards.length };
  }

  protected isDone(player: Player) {
    if (this.phase === 'answer') return this.own(player).card.answer !== undefined;
    return this.card?.star === player || this.picks.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.isDone(player)) return;
    if (this.phase === 'answer' && action === 'answer') {
      const { card } = this.own(player);
      if (!card.question.options[value as number]) return;
      card.answer = value as number;
      this.submitted();
    }
    if (this.phase === 'guess' && action === 'pick') {
      const { option, sure } = (value ?? {}) as { option?: number; sure?: boolean };
      if (!this.card.question.options[option!]) return;
      const doubles = sure === true && !this.usedSure.has(player);
      if (doubles) this.usedSure.add(player);
      this.picks.set(player, { option: option!, sure: doubles });
      this.submitted();
    }
  }

  autoplay(player: Player) {
    if (Math.random() > 0.3 || this.isDone(player)) return;
    const option = Math.floor(Math.random() * 4);
    if (this.phase === 'answer') this.action(player, 'answer', option);
    else if (this.phase === 'guess') this.action(player, 'pick', { option, sure: Math.random() < 0.15 });
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'answer' ? [{ id: 'answers', label: 'Answer everything' }] : []),
      ...(this.phase === 'guess' ? [{ id: 'right', label: 'All guess right' }, { id: 'wrong', label: 'All are sure and wrong' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    this.stop();
    if (action === 'answers') {
      for (const c of this.cards) c.answer ??= Math.floor(Math.random() * c.question.options.length);
      this.startGuessing();
    } else if (action === 'right' || action === 'wrong') {
      const { answer, star } = this.card;
      const option = action === 'right' ? answer! : (answer! + 1) % 4;
      for (const p of this.ctx.players) if (p !== star) this.picks.set(p, { option, sure: action === 'wrong' });
      this.startReveal();
    } else if (winner) {
      this.scores.fakeRound(winner, 1000);
      this.scores.putFirst(winner, 100);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private scene() {
    return this.phase === 'guess' || this.phase === 'reveal' ? `guess-${this.current}` : this.phase;
  }

  private ask(): AskView | undefined {
    if (this.phase !== 'guess' && this.phase !== 'reveal') return undefined;
    const { question, star } = this.card;
    return { star: star.id, text: question.text, options: question.options, number: this.current + 1, of: this.shown.length };
  }

  tvView(): SceneView<KnowsTv> {
    const revealing = this.phase === 'reveal';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        done: this.timer() ? this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id) : [],
        ask: this.ask(),
        picks: revealing ? [...this.picks].map(([p, pick]) => ({ id: p.id, ...pick, points: this.revealed ? this.pointsOf(p) : 0 })) : undefined,
        answer: revealing && this.revealed ? this.card.answer : undefined,
        starPoints: revealing && this.revealed ? this.starPoints : 0,
      },
    };
  }

  playerView(player: Player): SceneView<KnowsPhone> {
    const answering = this.phase === 'answer';
    const { card, number, of } = this.own(player);
    const mine = this.card?.star === player;
    return {
      scene: answering ? `answer-${number}` : this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        own: answering ? { text: card.question.text, options: card.question.options, number: number + 1, of, answered: card.answer } : undefined,
        ask: this.ask(),
        mine,
        truth: mine ? this.card.answer : undefined,
        picked: this.picks.get(player)?.option,
        sure: this.picks.get(player)?.sure ?? false,
        canBeSure: !this.usedSure.has(player),
        points: this.phase === 'reveal' && this.revealed ? (mine ? this.starPoints : this.pointsOf(player)) : undefined,
      },
    };
  }
}

export const knows: GameDefinition<Question[]> = {
  id: 'knows',
  name: 'How Well Do You Know Us?',
  tagline: 'Guess what the others said about themselves.',
  inspiredBy: 'The Newlywed Game',
  min: 3,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'people'],
  intro: 'knowsIntro',
  lines: QUESTIONS.map((q) => q.text),
  prepare() {
    const content = pickUnused('knows', QUESTIONS, MOST_QUESTIONS);
    return { content, lines: content.map((q) => q.text) };
  },
  create: (ctx, questions) => new KnowsGame(ctx, questions),
};
