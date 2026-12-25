import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { CRIMES, PLACES, QUESTIONS } from './content.ts';
import type { AlibiPhone, AlibiStage, AlibiTv, AskedView } from './view.ts';

const PLOT_MS = 75_000;
const ASK_MS = 40_000;
const COMPARE_MS = 20_000;
const MATCH = 300;
const INNOCENT = 600;
const CAUGHT = 400;
const GUILTY = 300;
const MOST_ROUNDS = 7;
const NOTHING = '(no answer)';
const BOT_ANSWERS = ['A pizza', 'A pizza', 'Bob', 'Yes', 'Eleven', 'Blue', 'A goose', 'I forgot'];

type Item = { id: string; text: string };
interface Content { crimes: Item[]; places: Item[]; questions: Item[] }

interface Asked {
  question: Item;
  by: Player;
  answers: Map<Player, string>;
  votes: Map<Player, boolean>;
  same?: boolean;
}

const plain = (text: string) => text.toLowerCase().replace(/^(the|an?|my|our) /, '').replace(/[^\p{L}\p{N}]/gu, '');

/** How many questions each detective asks, and how many they choose from. */
function share(detectives: number) {
  if (detectives === 1) return { picks: 4, options: 6 };
  if (detectives === 2) return { picks: 2, options: 5 };
  return { picks: 1, options: 4 };
}

/** Everybody is a suspect equally often. */
function pairs(players: Player[]) {
  const order = shuffle(players);
  const { length } = order;
  if (length > 4 && length % 2 === 0) return Array.from({ length: length / 2 }, (_, i) => [order[i * 2], order[i * 2 + 1]]);
  return order.map((p, i) => [p, order[(i + 1) % length]]);
}

class AlibiGame extends TimedGame implements Game {
  private phase: 'intro' | 'round' | 'scores' | 'final' = 'intro';
  private stage: AlibiStage = 'plot';
  private rounds: Player[][];
  private current = -1;
  private options = new Map<Player, Item[]>();
  private chosen = new Map<Player, Item[]>();
  private asked: Asked[] = [];
  private asking = -1;
  private scores: Scoreboard;

  constructor(ctx: GameContext, private content: Content) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    this.rounds = pairs(ctx.players);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('alibiIntro');
    this.step.hold(() => this.nextRound());
  }

  private get suspects() {
    return this.rounds[this.current] ?? [];
  }

  private get detectives() {
    return this.ctx.players.filter((p) => !this.suspects.includes(p));
  }

  private get question(): Asked | undefined {
    return this.asked[this.asking];
  }

  private nextRound() {
    this.stop();
    this.current++;
    if (!this.rounds[this.current]) {
      this.showFinal();
      return;
    }
    this.phase = 'round';
    this.stage = 'plot';
    this.asked = [];
    this.asking = -1;
    this.options.clear();
    this.chosen.clear();
    this.scores.newRound();
    const { crimes, places, questions } = this.content;
    const { options } = share(this.detectives.length);
    for (const p of this.detectives) this.options.set(p, questions.splice(0, options));
    markUsed('alibi', [crimes[this.current]]);
    markUsed('alibi-places', [places[this.current]]);
    this.ctx.music('spooky');
    this.ctx.sfx('alarm');
    for (const p of this.suspects) this.ctx.buzz(p, 400);
    this.ctx.say('alibiCrime', { text: crimes[this.current].text });
    this.ctx.say('alibiSuspect', nameOf(this.suspects[0]));
    // The suspects need the whole time to talk, so the others don't end it early.
    this.collect(PLOT_MS + this.ctx.say('alibiSecond', nameOf(this.suspects[1])), () => this.startQuestions(), false);
  }

  private startQuestions() {
    const { picks } = share(this.detectives.length);
    const all = this.detectives.map((by) => ({ by, questions: this.chosen.get(by) ?? this.options.get(by)!.slice(0, picks) }));
    for (let i = 0; i < picks; i++) {
      for (const { by, questions } of all) this.asked.push({ question: questions[i], by, answers: new Map(), votes: new Map() });
    }
    markUsed('alibi-questions', this.asked.map((a) => a.question));
    this.nextQuestion();
  }

  private nextQuestion() {
    this.stop();
    this.asking++;
    const { question } = this;
    if (!question) {
      this.showVerdict();
      return;
    }
    this.stage = 'ask';
    this.ctx.music('tense');
    this.ctx.sfx('whoosh');
    if (!this.asking) this.ctx.say('alibiSeparate');
    this.collect(ASK_MS + this.ctx.say('alibiAsk', { text: question.question.text }), () => this.compare());
  }

  private compare() {
    this.stage = 'compare';
    const { answers, votes } = this.question!;
    const [a, b] = this.suspects.map((p) => answers.get(p));
    this.ctx.music('none');
    this.ctx.sfx('door');
    if (!a || !b || plain(a) === plain(b)) {
      const same = !!a && !!b;
      this.ctx.push();
      this.step.after(1800, () => this.settle(same));
      return;
    }
    this.collect(COMPARE_MS, () => {
      const yes = [...votes.values()].filter(Boolean).length;
      this.settle(yes * 2 >= votes.size);
    });
  }

  private settle(same: boolean) {
    this.stage = 'answer';
    const question = this.question!;
    question.same = same;
    for (const p of this.suspects) if (same) this.scores.award(p, MATCH);
    if (!same) this.scores.award(question.by, CAUGHT);
    this.ctx.sfx(same ? 'truth' : 'damage');
    this.step.after(Math.max(2800, this.ctx.say(same ? 'alibiSame' : 'alibiDifferent') + 700), () => this.nextQuestion());
    this.ctx.push();
  }

  private get innocent() {
    return this.asked.filter((a) => a.same).length * 2 > this.asked.length;
  }

  private showVerdict() {
    this.stage = 'verdict';
    const { innocent } = this;
    for (const p of innocent ? this.suspects : this.detectives) this.scores.award(p, innocent ? INNOCENT : GUILTY);
    this.ctx.sfx('stamp');
    this.step.after(Math.max(5000, this.ctx.say(innocent ? 'alibiInnocent' : 'alibiGuilty') + 1500), () => {
      if (this.current + 1 === this.rounds.length) this.nextRound();
      else this.showScores();
    });
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('alibiScores') + 1500), () => this.nextRound());
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'alibiWinner', 'alibiLoser');
  }

  protected isDone(player: Player) {
    const isSuspect = this.suspects.includes(player);
    if (this.stage === 'plot') return !isSuspect && this.chosen.has(player);
    if (this.stage === 'ask') return !isSuspect || this.question!.answers.has(player);
    return isSuspect || this.question!.votes.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'round' || !this.timer()) return;
    if (this.stage === 'plot' && action === 'ready' && this.suspects.includes(player)) {
      this.startQuestions();
      return;
    }
    if (this.isDone(player)) return;
    if (this.stage === 'plot' && action === 'questions' && Array.isArray(value)) {
      const chosen = (this.options.get(player) ?? []).filter((q) => value.includes(q.id));
      if (chosen.length !== share(this.detectives.length).picks) return;
      this.chosen.set(player, chosen);
      this.submitted();
    }
    if (this.stage === 'ask' && action === 'answer' && typeof value === 'string') {
      const answer = value.trim().replace(/\s+/g, ' ').slice(0, 40);
      if (!answer) return;
      this.question!.answers.set(player, answer);
      this.submitted();
    }
    if (this.stage === 'compare' && action === 'same' && typeof value === 'boolean') {
      this.question!.votes.set(player, value);
      this.submitted();
    }
  }

  autoplay(player: Player) {
    if (Math.random() > 0.25 || this.phase !== 'round' || !this.timer() || this.isDone(player)) return;
    if (this.stage === 'plot') this.action(player, 'questions', shuffle(this.options.get(player) ?? []).slice(0, share(this.detectives.length).picks).map((q) => q.id));
    else if (this.stage === 'ask') this.action(player, 'answer', shuffle(BOT_ANSWERS)[0]);
    else this.action(player, 'same', Math.random() < 0.4);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const questioning = this.phase === 'round' && this.stage !== 'verdict';
    return [
      ...(questioning && this.stage === 'plot' ? [{ id: 'ask', label: 'Start the questions' }] : []),
      ...(questioning && this.stage === 'ask' ? [{ id: 'same', label: 'Same answers' }, { id: 'long', label: 'Long answers' }] : []),
      ...(questioning ? [{ id: 'innocent', label: 'Innocent' }, { id: 'guilty', label: 'Guilty' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    this.stop();
    if (action === 'game') {
      if (!player) return;
      this.scores.fakeRound(player, 1000);
      this.scores.putFirst(player, 100);
      this.showFinal();
    } else if (action === 'ask') this.startQuestions();
    else if (action === 'same' || action === 'long') {
      this.suspects.forEach((p, i) => this.question!.answers.set(p, action === 'same' ? 'Pancakes' : `${'Seventeen purple elephants on a bus'} ${i}`));
      this.compare();
    } else {
      if (!this.asked.length) this.startQuestions();
      this.stop();
      for (const a of this.asked) a.same = action === 'innocent';
      this.asking = this.asked.length;
      this.showVerdict();
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private answersOf(asked: Asked): [string, string] {
    const [a, b] = this.suspects.map((p) => asked.answers.get(p) ?? NOTHING);
    return [a, b];
  }

  private ids(): [string, string] {
    return [this.suspects[0]?.id ?? '', this.suspects[1]?.id ?? ''];
  }

  private askedView(asked: Asked, i: number): AskedView {
    const shown = i < this.asking || this.stage !== 'ask';
    return { question: asked.question.text, by: asked.by.id, answers: shown ? this.answersOf(asked) : undefined, same: asked.same };
  }

  tvView(): SceneView<AlibiTv> {
    const { questions: _, ...content } = this.content;
    return {
      scene: this.phase === 'round' ? `round-${this.current}` : this.phase,
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        done: this.timer() && this.stage !== 'answer' ? this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id) : [],
        stage: this.stage,
        number: this.current + 1,
        of: this.rounds.length,
        crime: content.crimes[this.current]?.text ?? '',
        place: content.places[this.current]?.text ?? '',
        suspects: this.ids(),
        asked: this.asked.slice(0, this.asking + 1).map((a, i) => this.askedView(a, i)),
        total: this.asked.length,
        innocent: this.stage === 'verdict' ? this.innocent : undefined,
      },
    };
  }

  playerView(player: Player): SceneView<AlibiPhone> {
    const { question, stage } = this;
    const isSuspect = this.suspects.includes(player);
    const base = this.scores.phone(player);
    return {
      scene: this.phase !== 'round' ? this.phase : stage === 'plot' || stage === 'verdict' ? `${stage}-${this.current}` : `${stage}-${this.current}-${this.asking}`,
      timer: this.timer(),
      data: {
        ...base,
        role: isSuspect ? 'suspect' : 'detective',
        crime: this.content.crimes[this.current]?.text ?? '',
        place: this.content.places[this.current]?.text ?? '',
        suspects: this.ids(),
        options: stage === 'plot' ? this.options.get(player) ?? [] : [],
        picks: share(this.detectives.length).picks,
        chosen: this.chosen.has(player),
        question: question?.question.text,
        answer: question?.answers.get(player),
        answers: question && stage !== 'ask' ? this.answersOf(question) : undefined,
        same: stage === 'compare' ? question?.votes.get(player) : question?.same,
        points: stage === 'verdict' ? base.gained : undefined,
      },
    };
  }
}

export const alibi: GameDefinition<Content> = {
  id: 'alibi',
  name: 'Get Your Story Straight',
  tagline: 'One crime, two suspects, two stories.',
  inspiredBy: 'Alibi',
  min: 3,
  max: 8,
  minutes: 15,
  party: 'teams',
  tags: ['talk', 'lies'],
  intro: 'alibiIntro',
  lines: [...CRIMES, ...QUESTIONS].map((c) => c.text),
  prepare() {
    const crimes = pickUnused('alibi', CRIMES, MOST_ROUNDS);
    const content = { crimes, places: pickUnused('alibi-places', PLACES, MOST_ROUNDS), questions: pickUnused('alibi-questions', QUESTIONS, 5 * 4 * MOST_ROUNDS) };
    return { content, lines: [...crimes, ...content.questions].map((c) => c.text) };
  },
  create: (ctx, content) => new AlibiGame(ctx, { ...content, questions: [...content.questions] }),
};
