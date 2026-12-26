import { Accusation, NOBODY } from '../../server/accusation.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { typed } from '../../server/text.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { KINDS, PAIRS, type Kind, type Pair } from './pairs.ts';
import {
  MAX_ANSWER, POINTS, type AnswerView, type CardView, type ImpostorPhone, type ImpostorTv, type LineupStage, type TruthStage, type Verdict,
} from './view.ts';

const MAX_ROUNDS = 5;
const ASK_MS: Record<Kind, number> = { word: 45_000, finish: 50_000, number: 35_000, who: 35_000, rate: 30_000 };
/** Everybody gets the same time to read their card, so that nobody looks slow. */
const READ_MS = 6000;
const VOTE_MS = 25_000;
/** With this many players, a round may have two impostors. */
const TWO_FROM = 7;
/** How much less likely a player is for every time that they were the impostor. */
const AGAIN = 0.3;

const roundsFor = (players: number) => (players < 8 ? MAX_ROUNDS : 4);
const talkMs = (players: number) => Math.min(90_000, 45_000 + players * 5000);
/** The same as on the TV, in `accuse.ts`. */
const votesMs = (votes: number) => 500 + votes * 420;

/** How many impostors each round has. The first one is always normal, so that people learn the rules. */
export function twists(rounds: number, players: number) {
  const luck = Math.random();
  const none = luck < 0.25 ? 0 : luck < 0.85 || rounds < MAX_ROUNDS ? 1 : 2;
  const two = players >= TWO_FROM && Math.random() < 0.6 ? 1 : 0;
  const special = [...Array<number>(none).fill(0), ...Array<number>(two).fill(2)];
  return [1, ...shuffle([...special, ...Array<number>(rounds - 1 - special.length).fill(1)])];
}

const TIPS = [
  'Say it was a joke.', 'Explain it slowly. Be proud of it.', 'Ask somebody else why they wrote that.', 'Say you misread it. Then laugh.',
  'Tell a long story about your aunt.', 'Blame the time. It was short!', 'Be a bit offended.', 'Agree with everybody.',
];
const HONEST_TIPS = [
  'Whose answer is strange?', 'Ask people why they wrote that.', 'Watch who talks too much.', 'Watch who is very quiet.',
  'Defend your answer, too.', 'Somebody may be lying.', 'Look at their faces.', 'Trust nobody. Not even grandma.',
];

type Phase = 'intro' | 'ask' | 'lineup' | 'card' | 'talk' | 'vote' | 'votes' | 'truth' | 'scores' | 'final';

class ImpostorGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private stage?: LineupStage | TruthStage;
  private round = -1;
  private rounds: number;
  private plan: number[];
  private sides: number[];
  private scores: Scoreboard;
  private times = new Map<Player, number>();
  private impostors: Player[] = [];
  private answers = new Map<Player, AnswerView>();
  /** In the order in which the answers appear, and later in which the light points at people. */
  private order: Player[] = [];
  private shown = 0;
  private lampStep = new Step(this.ctx.clock);
  private lamp?: Player;
  private ready = new Set<Player>();
  private tips = new Map<Player, string>();
  private accusation?: Accusation;
  private verdict: Verdict = 'silence';
  private accused: Player[] = [];

  constructor(ctx: GameContext, private pairs: Pair[]) {
    super(ctx);
    this.rounds = roundsFor(ctx.players.length);
    this.plan = twists(this.rounds, ctx.players.length);
    this.sides = this.plan.map(() => (Math.random() < 0.5 ? 0 : 1));
    this.scores = new Scoreboard(ctx.players);
  }

  private get pair() {
    return this.pairs[Math.max(0, this.round)];
  }

  private get question() {
    return this.pair.questions[this.sides[Math.max(0, this.round)]];
  }

  private get odd() {
    return this.pair.questions[1 - this.sides[Math.max(0, this.round)]];
  }

  private isImpostor = (player: Player) => this.impostors.includes(player);

  private get right() {
    return this.impostors.length ? this.accused.some(this.isImpostor) : this.verdict === 'nobody';
  }

  protected stop() {
    super.stop();
    this.lampStep.cancel();
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('impostorIntro');
    this.step.hold(() => this.startRound());
  }

  private startRound() {
    this.phase = this.stage = 'ask';
    this.round++;
    this.answers.clear();
    this.ready.clear();
    this.tips.clear();
    this.accused = [];
    this.shown = 0;
    this.lamp = this.accusation = undefined;
    this.scores.newRound();
    this.cast();
    this.order = shuffle(this.ctx.players);
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    const junior = this.ctx.players.some((p) => p.junior) ? 10_000 : 0;
    this.collect(ASK_MS[this.pair.kind] + junior + this.ctx.say('impostorAsk'), () => this.startLineup());
  }

  private cast() {
    this.impostors = [];
    const { players } = this.ctx;
    const here = players.filter((p) => p.connected);
    for (let i = 0; i < this.plan[this.round]; i++) {
      const free = (here.length > i ? here : players).filter((p) => !this.isImpostor(p));
      const count = (p: Player) => this.times.get(p) ?? 0;
      const least = Math.min(...players.map(count));
      // Never a third time while somebody else is still waiting for the first.
      const fair = free.filter((p) => count(p) < least + 2);
      this.impostors.push(this.draw(fair.length ? fair : free, (p) => AGAIN ** count(p)));
    }
    for (const p of this.impostors) this.times.set(p, (this.times.get(p) ?? 0) + 1);
  }

  private draw(players: Player[], weight: (p: Player) => number) {
    let left = Math.random() * players.reduce((sum, p) => sum + weight(p), 0);
    return players.find((p) => (left -= weight(p)) < 0) ?? players[players.length - 1];
  }

  private invented(player: Player): AnswerView {
    const { kind, both, usual: [low, high] } = this.pair;
    if (kind === 'who') return { who: pick(this.ctx.players.filter((p) => p !== player)).id };
    if (both.length) {
      const taken = [...this.answers.values()].map((a) => a.text);
      const free = both.filter((text) => !taken.includes(text));
      return { text: pick(free.length ? free : both) };
    }
    return { text: String(low + Math.floor(Math.random() * (high - low + 1))) };
  }

  private startLineup() {
    this.phase = 'lineup';
    this.stage = 'answers';
    const silent = this.ctx.players.filter((p) => !this.answers.has(p));
    for (const p of silent) this.answers.set(p, { ...this.invented(p), norbert: true });
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    const speech = this.ctx.say('impostorLineup');
    this.ctx.push();
    this.step.after(speech + 400, () => this.showAnswer(silent));
  }

  private showAnswer(silent: Player[]) {
    if (this.shown === this.order.length) {
      this.wonder(silent);
      return;
    }
    this.lamp = this.order[this.shown++];
    this.ctx.sfx('stamp');
    this.ctx.push();
    const long = this.pair.both.length > 0;
    this.step.after((long ? 2000 : 1500) * (this.order.length < 8 ? 1 : 0.75), () => this.showAnswer(silent));
  }

  private wonder(silent: Player[]) {
    this.stage = 'wonder';
    this.lamp = undefined;
    if (silent.length) this.ctx.say('impostorSilent', ...silent.map(nameOf));
    const speech = this.ctx.say('impostorWonder');
    this.ctx.push();
    this.step.after(Math.max(4000, speech + 1500), () => {
      this.ctx.sfx('drumroll');
      this.step.after(this.ctx.say('impostorReal') + 300, () => this.showQuestion());
    });
  }

  /** The sign falls, and at the same moment everybody can read their card. */
  private showQuestion() {
    this.phase = 'card';
    this.stage = 'question';
    const tips = shuffle(this.ctx.players);
    tips.forEach((p, i) => this.tips.set(p, (this.isImpostor(p) ? TIPS : HONEST_TIPS)[i % TIPS.length]));
    this.ctx.sfx('clang');
    this.ctx.music('sneak');
    this.ctx.say({ text: this.question });
    const speech = this.ctx.say('impostorHold');
    for (const p of this.ctx.players) this.ctx.buzz(p, 150);
    this.ctx.push();
    this.step.after(speech + READ_MS, () => this.startTalk());
  }

  private startTalk() {
    this.phase = this.stage = 'talk';
    this.ready.clear();
    this.order = shuffle(this.order);
    this.lamp = this.order[0];
    this.ctx.sfx('ding');
    const speech = this.ctx.say('impostorLamp', nameOf(this.lamp));
    const ms = talkMs(this.order.length);
    this.collect(ms + speech, () => this.startVote(), false);
    this.lampStep.after(speech + ms / this.order.length, () => this.moveLamp(1));
  }

  /** The light goes around once, so that everybody has to explain their answer. */
  private moveLamp(at: number) {
    if (at >= this.order.length) return;
    this.lamp = this.order[at];
    this.ctx.sfx('click');
    if (at === Math.ceil(this.order.length / 2) && !this.ctx.talking()) this.ctx.say('impostorProvoke');
    this.ctx.push();
    this.lampStep.after(talkMs(this.order.length) / this.order.length, () => this.moveLamp(at + 1));
  }

  private startVote() {
    this.phase = 'vote';
    this.stage = this.lamp = undefined;
    const { players } = this.ctx;
    this.accusation = new Accusation(players, players, { nobody: true });
    this.ctx.music('tense');
    this.ctx.sfx('whoosh');
    this.collect(VOTE_MS + this.ctx.say('impostorVote'), () => this.countVotes());
  }

  private countVotes() {
    this.phase = 'votes';
    const { players } = this.ctx;
    const most = this.accusation!.most();
    const votes = [NOBODY, ...players.map((p) => p.id)].reduce((sum, id) => sum + this.accusation!.against(id).length, 0);
    this.verdict = !most.length ? 'silence' : most.length === 1 ? (most[0] === NOBODY ? 'nobody' : 'person') : 'tie';
    this.accused = this.verdict === 'person' ? players.filter((p) => p.id === most[0]) : [];
    // Two impostors with the same number of votes do not save each other.
    if (this.verdict === 'tie' && most.every((id) => this.impostors.some((p) => p.id === id))) {
      this.verdict = 'person';
      this.accused = [...this.impostors];
    }
    this.ctx.music('none');
    const speech = this.ctx.say(votes ? 'impostorCount' : 'impostorNoVotes');
    this.ctx.push();
    this.step.after(Math.max(speech, votesMs(votes)) + 1800, () => this.startTruth());
  }

  private show(stage: TruthStage, ms: number, next: () => void) {
    this.phase = 'truth';
    this.stage = stage;
    this.ctx.push();
    this.step.after(ms, next);
  }

  private startTruth() {
    this.ctx.sfx(this.verdict === 'person' ? 'heartbeat' : 'drumroll');
    const speech = this.verdict === 'person' ? this.ctx.say('impostorAccused', ...this.accused.map(nameOf))
      : this.ctx.say(this.verdict === 'nobody' ? 'impostorNobody' : 'impostorTie');
    this.show('suspense', Math.max(3500, speech + 1500), () => {
      if (this.verdict !== 'person' || this.right) {
        this.unmask();
        return;
      }
      this.ctx.sfx('trombone');
      this.show('innocent', Math.max(3200, this.ctx.say('impostorInnocent') + 900), () => this.unmask());
    });
  }

  private unmask() {
    this.award();
    if (!this.impostors.length) {
      this.ctx.sfx(this.right ? 'fanfare' : 'alarm');
      this.show('none', Math.max(7000, this.ctx.say(this.right ? 'impostorNoneRight' : 'impostorNone') + 3500), () => this.showScores());
      return;
    }
    this.ctx.sfx(this.right ? 'siren' : 'alarm');
    const line = this.impostors.length > 1 ? 'impostorTwo' : this.right ? 'impostorCaught' : 'impostorEscaped';
    this.show('impostor', Math.max(4000, this.ctx.say(line, ...this.impostors.map(nameOf)) + 1500), () => this.showOdd());
  }

  private showOdd() {
    this.ctx.sfx('drumroll');
    this.show('asking', this.ctx.say('impostorTheirs') + 400, () => {
      this.ctx.sfx('clang');
      this.show('asked', this.ctx.say({ text: this.odd }) + 6500, () => this.showScores());
    });
  }

  /** What each player gets this round, and why. */
  private prizes(player: Player): [reason: string, points: number][] {
    if (this.isImpostor(player)) {
      if (!this.accused.includes(player)) return [['Nobody caught you', POINTS.escaped]];
      const fooled = this.ctx.players.filter((p) => !this.isImpostor(p) && !this.votedRight(p)).length;
      return fooled ? [[`You still fooled ${fooled}`, fooled * POINTS.fooled]] : [];
    }
    const prizes: [string, number][] = [];
    if (this.right) prizes.push(['The group was right', POINTS.caught]);
    if (this.votedRight(player)) prizes.push(['Your own vote was right', POINTS.vote]);
    return prizes;
  }

  private votedRight(player: Player) {
    const targets = this.impostors.length ? this.impostors.map((p) => p.id) : [NOBODY];
    return targets.some((id) => this.accusation?.against(id).includes(player));
  }

  private award() {
    for (const p of this.ctx.players) for (const [, points] of this.prizes(p)) this.scores.award(p, points);
  }

  private showScores() {
    this.phase = 'scores';
    this.stage = undefined;
    this.ctx.sfx('whoosh');
    this.ctx.music('lounge');
    const last = this.round >= this.rounds - 1;
    const speech = last ? 0 : this.ctx.say('impostorScores');
    this.step.after(Math.max(4500, speech + 1000), () => (last ? this.showFinal() : this.startRound()));
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.stage = undefined;
    this.scores.finale(this.ctx, this.step, 'impostorWinner', 'impostorLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'ask') return this.answers.has(player);
    if (this.phase === 'talk') return this.ready.has(player);
    if (this.phase === 'vote') return this.accusation!.isDone(player);
    return true;
  }

  private readAnswer(value: unknown): AnswerView | undefined {
    const { kind, max } = this.pair;
    if (kind === 'who') return this.ctx.players.some((p) => p.id === value) ? { who: value as string } : undefined;
    if (kind === 'word' || kind === 'finish') {
      const text = typed(value, MAX_ANSWER);
      return text ? { text } : undefined;
    }
    const ok = Number.isInteger(value) && (value as number) >= (kind === 'rate' ? 1 : 0) && (value as number) <= max;
    return ok ? { text: String(value) } : undefined;
  }

  action(player: Player, action: string, value: unknown) {
    if (action === 'answer' && this.phase === 'ask' && !this.answers.has(player)) {
      const answer = this.readAnswer(value);
      if (!answer) return;
      this.answers.set(player, answer);
      this.submitted();
    } else if (action === 'ready' && this.phase === 'talk' && !this.ready.has(player)) {
      this.ready.add(player);
      this.submitted();
    } else if (action === 'accuse' && this.phase === 'vote' && this.accusation!.vote(player, value)) this.submitted();
  }

  autoplay(player: Player) {
    if (!this.timer() || this.isDone(player)) return;
    if (this.phase === 'ask') {
      if (Math.random() > 0.12) return;
      const { text, who } = this.invented(player);
      this.action(player, 'answer', who ?? (this.pair.both.length ? text : Number(text)));
    } else if (this.phase === 'talk') {
      if (Math.random() < 0.03) this.action(player, 'ready', undefined);
    } else if (Math.random() < 0.2) this.action(player, 'accuse', this.guess(player));
  }

  private guess(player: Player) {
    const suspects = this.impostors.filter((p) => p !== player);
    const luck = Math.random();
    if (!this.isImpostor(player) && suspects.length && luck < 0.4) return pick(suspects).id;
    if (luck > (this.impostors.length ? 0.9 : 0.65)) return NOBODY;
    return pick(this.ctx.players.filter((p) => p !== player)).id;
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const playing = ['ask', 'lineup', 'card', 'talk', 'vote'].includes(this.phase);
    return [
      ...(this.phase === 'ask' ? [{ id: 'answers', label: 'Everybody answers' }] : []),
      ...(playing ? [
        ...(this.impostors.length ? [{ id: 'caught', label: 'The impostor is caught' }] : []),
        { id: 'innocent', label: 'Somebody innocent is accused' }, { id: 'nobody', label: 'Nobody is accused' },
      ] : []),
      ...(this.phase === 'intro' || this.phase === 'scores' ? [] : [{ id: 'round', label: 'Wins the round', player: true }]),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  private fakeVotes(action: string) {
    const { players } = this.ctx;
    for (const p of players) if (!this.answers.has(p)) this.answers.set(p, this.invented(p));
    this.accusation = new Accusation(players, players, { nobody: true });
    const suspect = action === 'caught' ? this.impostors[0] : players.find((p) => !this.isImpostor(p))!;
    for (const p of players) this.accusation.vote(p, action === 'nobody' || p === suspect ? NOBODY : suspect.id);
    this.countVotes();
  }

  dev(action: string, winner?: Player) {
    if (action === 'answers' && this.phase === 'ask') {
      this.stop();
      for (const p of this.ctx.players) if (!this.answers.has(p)) this.answers.set(p, this.invented(p));
      this.startLineup();
    } else if (action === 'innocent' || action === 'nobody' || (action === 'caught' && this.impostors.length)) {
      this.stop();
      this.fakeVotes(action);
    }
    if (!winner) return;
    this.stop();
    if (this.phase !== 'scores') this.scores.fakeRound(winner, POINTS.escaped);
    if (action === 'round') {
      this.round = Math.max(0, this.round);
      this.showScores();
      return;
    }
    this.scores.putFirst(winner, POINTS.vote);
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private answersOf = (players: Player[]) => players.map((p) => ({ id: p.id, ...this.answers.get(p)! }));

  tvView(): SceneView<ImpostorTv | object> {
    const { phase, stage, round } = this;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    if (phase === 'scores' || phase === 'final') return { scene: phase === 'final' ? 'final' : `scores-${round}`, data: this.scores.tv() };
    const lineup = phase === 'ask' || phase === 'lineup' || phase === 'card' || phase === 'talk';
    const known = phase === 'truth' && stage !== 'suspense' && stage !== 'innocent';
    const done = phase === 'ask' ? this.ctx.players.filter((p) => this.answers.has(p)) : [...this.ready];
    return {
      // The same people stay on the wall for the whole argument, and the votes land on faces that are there.
      scene: `${lineup ? 'lineup' : phase === 'votes' ? 'vote' : phase}-${round}`,
      timer: this.timer(),
      data: {
        round: round + 1,
        rounds: this.rounds,
        kind: this.pair.kind,
        stage,
        answers: phase === 'ask' ? [] : this.answersOf(phase === 'lineup' ? this.order.slice(0, this.shown) : this.ctx.players),
        ready: phase === 'ask' || phase === 'talk' ? done.map((p) => p.id) : [],
        lamp: this.lamp?.id,
        question: phase === 'ask' || phase === 'lineup' ? undefined : this.question,
        vote: phase === 'vote' || phase === 'votes' ? this.accusation!.tv(phase === 'votes') : undefined,
        verdict: phase === 'truth' ? this.verdict : undefined,
        accused: phase === 'votes' || phase === 'truth' ? this.accused.map((p) => p.id) : [],
        impostors: known ? this.impostors.map((p) => p.id) : undefined,
        right: known ? this.right : undefined,
        odd: stage === 'asked' ? this.odd : undefined,
      } satisfies ImpostorTv,
    };
  }

  private cardOf(player: Player): CardView {
    const odd = this.isImpostor(player);
    return { odd, asked: odd ? this.odd : this.question, tip: this.tips.get(player)! };
  }

  private resultOf(player: Player) {
    const won = this.prizes(player);
    const title = this.isImpostor(player) ? (this.accused.includes(player) ? 'They caught you' : 'You got away')
      : !this.impostors.length ? (this.right ? 'Nobody did it. You knew!' : 'Nobody did it') : this.right ? 'You caught an impostor' : 'The impostor got away';
    return { title, notes: won.map(([reason, points]) => `${reason}: +${points}`) };
  }

  playerView(player: Player): SceneView<ImpostorPhone | object> {
    const { phase, stage, round } = this;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    if (phase === 'scores' || phase === 'final') return { scene: phase === 'final' ? 'final' : `scores-${round}`, data: this.scores.phone(player) };
    const arguing = phase === 'card' || phase === 'talk';
    const over = phase === 'truth' && (stage === 'none' || stage === 'asked');
    return {
      scene: `${arguing ? 'card' : over ? 'result' : phase === 'votes' || phase === 'truth' ? 'watch' : phase}-${round}`,
      timer: this.timer(),
      data: {
        kind: this.pair.kind,
        question: phase === 'ask' ? (this.isImpostor(player) ? this.odd : this.question) : arguing ? this.question : undefined,
        max: this.pair.max,
        answer: this.answers.get(player),
        card: arguing ? this.cardOf(player) : undefined,
        lamp: phase === 'talk' && this.lamp === player,
        talking: phase === 'talk',
        ready: this.ready.has(player),
        vote: phase === 'vote' ? this.accusation!.phone(player) : undefined,
        answers: phase === 'vote' ? this.answersOf(this.ctx.players) : [],
        result: over ? this.resultOf(player) : undefined,
      } satisfies ImpostorPhone,
    };
  }
}

export const impostor: GameDefinition<Pair[]> = {
  id: 'impostor',
  name: 'The Impostor',
  tagline: 'Everybody got the same question. Nearly.',
  inspiredBy: 'Fakin\' It and Spyfall',
  min: 4,
  max: 10,
  minutes: 15,
  party: 'hidden',
  tags: ['kids', 'roles', 'lies', 'talk'],
  intro: 'impostorIntro',
  lines: PAIRS.flatMap((p) => p.questions),
  prepare() {
    const content = shuffle(Object.values(KINDS)).flatMap((pairs) => pickUnused('impostor', pairs, 1));
    return { content, lines: content.flatMap((p) => p.questions) };
  },
  create(ctx, pairs) {
    markUsed('impostor', pairs.slice(0, roundsFor(ctx.players.length)));
    return new ImpostorGame(ctx, pairs);
  },
};
