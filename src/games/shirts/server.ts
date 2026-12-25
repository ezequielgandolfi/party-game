import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { normalize, typed } from '../../server/text.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import { editDrawing, type Stroke } from '../../shared/drawing.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { IDEAS, SLOGANS, THEMES, type Item } from './ideas.ts';
import { sketch } from './sketches.ts';
import {
  COLOR_COUNT, FONT_COUNT, MODEL_COUNT, SLOGAN_LENGTH, type BoutKind, type Choice, type CreditsView, type FighterView,
  type HandView, type Job, type RingStage, type ShirtsPhone, type ShirtsTv, type ShirtView, type Task,
} from './view.ts';

const VOTE_POINTS = 50;
const WIN_POINTS = 100;
const CHAMPION_POINTS = 300;
const FINAL_POINTS = 500;

/** From this many players on, everybody makes one shirt per round, and a designer cannot vote on their own shirt. */
const CROWD = 5;
const ROUNDS = 2;
const HAND = { pictures: 3, slogans: 4 };
/** How many drawings and slogans are expected in each round, and how many more are allowed. */
const DRAW = [{ of: 3, extra: 1, ms: 165_000 }, { of: 1, extra: 1, ms: 70_000 }];
const CROWD_DRAW = [{ of: 2, extra: 1, ms: 125_000 }, DRAW[1]];
const WRITE = [{ of: 3, extra: 3, ms: 85_000 }, { of: 2, extra: 2, ms: 55_000 }];
const MIX_MS = 45_000;
const MIX_START_MS = 20_000;
const VOTE_MS = 18_000;
const SHOW_MS = 3400;
const COUNT_MS = 1900;
const WON_MS = 2000;
const OUT_MS = 4200;
/** An unfinished drawing with fewer points than this is an accident. */
const LEAST_INK = 12;
const POOL = 90;

type Phase = 'intro' | Task | 'ring' | 'champion' | 'scores' | 'order' | 'hall' | 'final';
const JOBS: Job[] = ['drew', 'wrote', 'made'];

interface Material { id: number; author?: Player; round: number; dealt: number; used: number }
interface Picture extends Material { color: number; strokes: Stroke[] }
interface Slogan extends Material { text: string }
interface Hand { pictures: Picture[]; slogans: Slogan[] }

/** What a player is doing in the current step. */
interface Worker {
  count: number;
  resting: boolean;
  drawing?: Picture;
  idea: string;
  suggestion?: { n: number; text: string };
  hand?: Hand;
  hands: Hand[];
  choice?: Choice;
}

interface Shirt {
  id: number;
  picture: Picture;
  slogan: Slogan;
  color: number;
  font: number;
  designer?: Player;
  model: number;
  streak: number;
  points: number;
}

interface Bout { kind: BoutKind; sides: [Shirt, Shirt]; votes: Map<Player, number>; winner?: number; tie?: boolean }

interface Content { ideas: Item[]; slogans: Item[]; theme: Item }

const isBelow = (value: unknown, size: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < size;

class ShirtsGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private round = 0;
  private workers = new Map<Player, Worker>();
  private pictures: Picture[] = [];
  private slogans: Slogan[] = [];
  private shirts: Shirt[] = [];
  private lastId = 0;
  private dealtIdeas = 0;
  private dealtSlogans = 0;
  private boxes = 0;

  private stage: RingStage = 'open';
  private queue: Shirt[] = [];
  private survivors: Shirt[] = [];
  private bout?: Bout;
  private number = 0;
  private bouts = 0;
  private champions: Shirt[] = [];
  private known = 0;
  private scores: Scoreboard;

  constructor(ctx: GameContext, private content: Content) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
  }

  private get crowded() {
    return this.ctx.players.length >= CROWD;
  }

  private get plan() {
    const { round } = this;
    if (this.phase === 'draw') return (this.crowded ? CROWD_DRAW : DRAW)[round];
    if (this.phase === 'write') return WRITE[round];
    const of = this.crowded ? 1 : 2;
    return { of, extra: 0, ms: MIX_START_MS + of * MIX_MS };
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('shirtsIntro');
    this.step.hold(() => this.startDrawing());
  }

  // Drawing

  private blank(author?: Player): Picture {
    return { id: ++this.lastId, author, round: this.round, dealt: 0, used: 0, color: Math.floor(Math.random() * COLOR_COUNT), strokes: [] };
  }

  private nextIdea() {
    return this.content.ideas[this.dealtIdeas++ % this.content.ideas.length].id;
  }

  private nextSlogan() {
    return this.content.slogans[this.dealtSlogans++ % this.content.slogans.length].id;
  }

  private startStep(phase: Task, spoken: number, next: () => void) {
    this.phase = phase;
    this.ctx.music('studio');
    this.ctx.sfx('whoosh');
    for (const p of this.ctx.players) {
      this.workers.set(p, { count: 0, resting: false, hands: [], idea: '' });
      this.ctx.buzz(p, 200);
      if (phase === 'draw') this.nextPage(p);
      if (phase === 'mix') this.deal(p);
    }
    this.collect(this.plan.ms + spoken, next);
  }

  private nextPage(player: Player) {
    const worker = this.workers.get(player)!;
    worker.resting = false;
    worker.drawing = this.blank(player);
    worker.idea = this.nextIdea();
  }

  private startDrawing() {
    this.stop();
    this.startStep('draw', this.round ? 0 : this.ctx.say('shirtsDraw'), () => this.closeDrawing());
  }

  private closeDrawing() {
    this.stop();
    for (const { drawing } of this.workers.values()) {
      if (drawing && drawing.strokes.reduce((sum, s) => sum + s.p.length / 2, 0) >= LEAST_INK) this.pictures.push(drawing);
    }
    markUsed('shirts-ideas', this.content.ideas.slice(0, this.dealtIdeas));
    this.startWriting();
  }

  private startWriting() {
    this.startStep('write', this.ctx.say('shirtsWrite'), () => this.startMixing());
  }

  // Putting shirts together

  private startMixing() {
    this.stop();
    this.boxes = 0;
    this.startStep('mix', this.ctx.say('shirtsMix'), () => this.closeMixing());
  }

  /** Material by others that is still unused, then what this player has not seen, then whatever was seen the least. */
  private choose<T extends Material>(all: T[], player: Player, seen: T[], count: number) {
    const rank = (m: T) => m.used * 100 + (seen.includes(m) ? 1000 : 0) + m.dealt * 2 - m.round;
    return shuffle(all.filter((m) => m.author !== player)).sort((a, b) => rank(a) - rank(b)).slice(0, count);
  }

  private deal(player: Player) {
    const worker = this.workers.get(player)!;
    const pictures = this.choose(this.pictures, player, worker.hands.flatMap((h) => h.pictures), HAND.pictures);
    while (pictures.length < HAND.pictures) pictures.push({ ...this.blank(), strokes: sketch() });
    const slogans = this.choose(this.slogans, player, worker.hands.flatMap((h) => h.slogans), HAND.slogans);
    while (slogans.length < HAND.slogans) {
      slogans.push({ id: ++this.lastId, round: this.round, dealt: 0, used: 0, text: this.nextSlogan() });
    }
    for (const m of [...pictures, ...slogans]) m.dealt++;
    worker.hand = { pictures, slogans };
    worker.hands.push(worker.hand);
    worker.choice = undefined;
  }

  private readChoice(hand: Hand, value: unknown): Choice | undefined {
    const { picture, slogan, color, font } = (value ?? {}) as Record<string, unknown>;
    const fits = hand.pictures.some((p) => p.id === picture) && hand.slogans.some((s) => s.id === slogan);
    return fits && isBelow(color, COLOR_COUNT) && isBelow(font, FONT_COUNT)
      ? { picture: picture as number, slogan: slogan as number, color, font } : undefined;
  }

  /** Without a choice, Norbert puts something together. */
  private sew(player: Player) {
    const worker = this.workers.get(player)!;
    const { hand, choice } = worker;
    const picture = hand!.pictures.find((p) => p.id === choice?.picture) ?? hand!.pictures[0];
    const slogan = hand!.slogans.find((s) => s.id === choice?.slogan) ?? hand!.slogans[0];
    picture.used++;
    slogan.used++;
    this.shirts.push({
      id: ++this.lastId, picture, slogan, color: choice?.color ?? picture.color, font: choice?.font ?? Math.floor(Math.random() * FONT_COUNT),
      designer: choice && player, model: 0, streak: 0, points: 0,
    });
    worker.count++;
    worker.hand = undefined;
    if (worker.count < this.plan.of) this.deal(player);
  }

  private closeMixing() {
    this.stop();
    for (const p of this.ctx.players) while (this.workers.get(p)!.count < this.plan.of) this.sew(p);
    markUsed('shirts-slogans', this.content.slogans.slice(0, this.dealtSlogans));
    this.startTournament();
  }

  // The tournament

  /** Pairs with different pictures and different designers, as far as possible. */
  private pairUp(shirts: Shirt[]) {
    const left = shuffle(shirts);
    const out: Shirt[] = [];
    while (left.length) {
      const one = left.shift()!;
      const clash = (s: Shirt) => (s.picture === one.picture ? 2 : 0) + (s.designer === one.designer ? 1 : 0);
      const best = [...left].sort((a, b) => clash(a) - clash(b))[0];
      out.push(one);
      if (best) out.push(...left.splice(left.indexOf(best), 1));
    }
    return out;
  }

  private startTournament() {
    this.phase = 'ring';
    this.stage = 'open';
    this.bout = undefined;
    this.number = 0;
    this.survivors = [];
    this.queue = this.pairUp(this.shirts);
    this.bouts = this.queue.length - 1;
    const models = shuffle(Array.from({ length: MODEL_COUNT }, (_, i) => i));
    this.queue.forEach((s, i) => (s.model = models[i % MODEL_COUNT]));
    this.shirts = [];
    if (this.round) this.scores.newRound();
    this.ctx.music('race');
    this.ctx.sfx('whistle');
    this.step.after(Math.max(3000, this.ctx.say('shirtsRing') + 300), () => this.nextBout());
    this.ctx.push();
  }

  /** First every shirt fights once. Then the winners meet, and whoever wins stays in the ring. */
  private nextBout() {
    this.stop();
    const { queue, survivors, bout } = this;
    if (queue.length >= 2) {
      this.enter('heat', queue.splice(0, 2) as [Shirt, Shirt]);
      return;
    }
    survivors.unshift(...queue.splice(0));
    const side = bout?.winner ?? 0;
    const holder = bout ? bout.sides[side] : survivors[0];
    const at = survivors.indexOf(holder);
    if (at >= 0) survivors.splice(at, 1);
    const challenger = survivors.shift();
    if (!challenger) this.crown(holder);
    else this.enter('belt', side ? [challenger, holder] : [holder, challenger]);
  }

  private enter(kind: BoutKind, sides: [Shirt, Shirt]) {
    this.phase = 'ring';
    this.stage = 'show';
    this.number++;
    this.bout = { kind, sides, votes: new Map() };
    this.ctx.sfx('whoosh');
    const spoken = this.ctx.say(kind === 'final' ? 'shirtsFinal' : 'shirtsFight');
    this.step.after(Math.max(SHOW_MS, spoken), () => this.openVote());
    this.ctx.push();
  }

  private judges() {
    const { players } = this.ctx;
    if (!this.crowded) return players;
    return players.filter((p) => this.bout!.sides.filter((s) => s.designer === p).length !== 1);
  }

  private openVote() {
    this.stage = 'vote';
    this.ctx.sfx('ding');
    const spoken = this.number === 1 && this.bout!.kind !== 'final' ? this.ctx.say('shirtsVote') : 0;
    this.collect(VOTE_MS + spoken, () => this.count());
    // The judges may have left before this began.
    this.advance();
  }

  private votesFor = (side: number) => [...this.bout!.votes.values()].filter((v) => v === side).length;

  private count() {
    this.stop();
    this.stage = 'count';
    this.ctx.sfx('drumroll');
    const [a, b] = [this.votesFor(0), this.votesFor(1)];
    this.bout!.tie = a === b;
    this.step.after(COUNT_MS, () => (a === b ? this.askNorbert(a) : this.showWinner(a > b ? 0 : 1)));
    this.ctx.push();
  }

  private askNorbert(votes: number) {
    this.stage = 'judge';
    this.step.after(Math.max(2500, this.ctx.say(votes ? 'shirtsTie' : 'shirtsNobody') + 300), () => this.showWinner(Math.random() < 0.5 ? 0 : 1));
    this.ctx.push();
  }

  private award(shirt: Shirt, points: number) {
    shirt.points += points;
    for (const p of [shirt.picture.author, shirt.slogan.author, shirt.designer]) if (p) this.scores.award(p, points);
  }

  private showWinner(side: number) {
    const bout = this.bout!;
    const winner = bout.sides[side];
    const upset = bout.sides[1 - side].streak >= 2 && bout.kind === 'belt';
    bout.winner = side;
    this.stage = 'result';
    if (bout.kind !== 'final') winner.streak++;
    bout.sides.forEach((s, i) => this.award(s, this.votesFor(i) * VOTE_POINTS));
    this.award(winner, bout.kind === 'final' ? FINAL_POINTS : WIN_POINTS);
    this.ctx.sfx('punch');
    if (bout.kind === 'final') {
      this.step.after(3500, () => this.showHall());
      this.ctx.push();
      return;
    }
    if (bout.kind === 'heat') this.survivors.push(winner);
    const votes = this.votesFor(side);
    const spoken = bout.tie ? 0 : this.ctx.say(
      votes >= 3 && votes === bout.votes.size ? 'shirtsKnockout' : upset ? 'shirtsUpset' : winner.streak >= 3 ? 'shirtsStreak' : 'shirtsWin');
    this.step.after(WON_MS, () => {
      this.stage = 'out';
      this.ctx.sfx('crumple');
      this.step.after(Math.max(OUT_MS, spoken - WON_MS + 800), () => this.nextBout());
      this.ctx.push();
    });
    this.ctx.push();
  }

  private crown(shirt: Shirt) {
    this.phase = 'champion';
    this.known = 0;
    this.champions.push(shirt);
    this.award(shirt, CHAMPION_POINTS);
    this.ctx.music('swing');
    this.ctx.sfx('fanfare');
    this.step.after(this.ctx.say('shirtsChampion') + 500, () => this.nameMaker(shirt));
    this.ctx.push();
  }

  private nameMaker(shirt: Shirt) {
    const maker = [shirt.picture.author, shirt.slogan.author, shirt.designer][this.known];
    const line = (['shirtsDrew', 'shirtsWrote', 'shirtsMade'] as const)[this.known];
    this.known++;
    const last = this.known === JOBS.length;
    this.ctx.sfx(last ? 'applause' : 'pop');
    const spoken = maker ? this.ctx.say(line, nameOf(maker)) : this.ctx.say('shirtsRobot');
    this.step.after(Math.max(2000, spoken + 400) + (last ? 2500 : 0), () => {
      if (!last) this.nameMaker(shirt);
      else if (this.round < ROUNDS - 1) this.showScores();
      else this.enter('final', this.champions as [Shirt, Shirt]);
    });
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.music('none');
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('shirtsScores') + 1500), () => this.showOrder());
    this.ctx.push();
  }

  private showOrder() {
    this.phase = 'order';
    this.round = 1;
    this.ctx.sfx('paper');
    this.step.after(this.ctx.say('shirtsOrder', { text: this.content.theme.id }) + 1800, () => this.startDrawing());
    this.ctx.push();
  }

  private showHall() {
    this.phase = 'hall';
    this.ctx.music('swing');
    this.ctx.sfx('applause');
    this.step.after(Math.max(9000, this.ctx.say('shirtsHall') + 3000), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'shirtsWinner', 'shirtsLoser');
  }

  // What the phones send

  protected isDone(player: Player) {
    if (this.phase === 'ring') return this.bout!.votes.has(player) || !this.judges().includes(player);
    const worker = this.workers.get(player);
    if (!worker) return true;
    if (this.phase === 'mix') return worker.count >= this.plan.of;
    return worker.resting;
  }

  action(player: Player, action: string, value: unknown) {
    const worker = this.workers.get(player);
    if (this.phase === 'draw') this.draw(player, worker!, action, value);
    else if (this.phase === 'write') this.write(player, worker!, action, value);
    else if (this.phase === 'mix') this.mix(player, worker!, action, value);
    else if (this.phase === 'ring' && this.stage === 'vote' && action === 'vote') {
      if (!isBelow(value, 2) || this.isDone(player)) return;
      this.bout!.votes.set(player, value);
      this.submitted();
    }
  }

  private draw(player: Player, worker: Worker, action: string, value: unknown) {
    const { drawing } = worker;
    const { of, extra } = this.plan;
    if (!drawing) {
      if (action !== 'more' || worker.count >= of + extra) return;
      this.nextPage(player);
      this.ctx.push();
    } else if (action === 'draw') editDrawing(drawing.strokes, value);
    else if (action === 'color') {
      if (isBelow(value, COLOR_COUNT)) drawing.color = value;
    } else if (action === 'idea') {
      worker.idea = this.nextIdea();
      this.ctx.push();
    } else if (action === 'finish' && value === worker.count) {
      if (!drawing.strokes.length) {
        this.ctx.reject(player, 'An invisible picture. Very exclusive. Draw something.');
        return;
      }
      this.pictures.push(drawing);
      worker.count++;
      worker.drawing = undefined;
      if (worker.count < of) {
        this.nextPage(player);
        this.ctx.sfx('paper');
        this.ctx.push();
      } else {
        worker.resting = true;
        this.submitted();
      }
    }
  }

  private write(player: Player, worker: Worker, action: string, value: unknown) {
    const { of, extra } = this.plan;
    if (worker.resting) return;
    if (action === 'suggest') {
      worker.suggestion = { n: (worker.suggestion?.n ?? 0) + 1, text: this.nextSlogan() };
      this.ctx.push();
    } else if (action === 'enough' && worker.count >= of) {
      worker.resting = true;
      this.submitted();
    } else if (action === 'slogan') {
      const text = typed(value, SLOGAN_LENGTH);
      if (!text) return;
      const same = (s: Slogan) => s.author === player && (s.text === text || (normalize(s.text) && normalize(s.text) === normalize(text)));
      if (this.slogans.some(same)) {
        this.ctx.reject(player, 'You already wrote that one. It has not improved.');
        return;
      }
      this.slogans.push({ id: ++this.lastId, author: player, round: this.round, dealt: 0, used: 0, text });
      worker.count++;
      if (worker.count >= of + extra) {
        worker.resting = true;
        this.submitted();
        return;
      }
      this.ctx.sfx('pencil');
      this.ctx.push();
    }
  }

  private mix(player: Player, worker: Worker, action: string, value: unknown) {
    if (!worker.hand) return;
    // Its ids belong to one hand only, so a repeated message never makes a second shirt.
    const choice = this.readChoice(worker.hand, value);
    if (!choice || (value as { n?: unknown }).n !== worker.count) return;
    if (action === 'mix') worker.choice = choice;
    if (action !== 'stitch') return;
    worker.choice = choice;
    this.sew(player);
    this.ctx.sfx('sewing');
    if (!this.boxes++ && !this.ctx.talking()) this.ctx.say('shirtsBox');
    this.ctx.push();
    this.advance();
  }

  // Virtual players and dev mode

  autoplay(player: Player) {
    if (Math.random() > 0.35) return;
    const worker = this.workers.get(player);
    if (this.phase === 'draw' && worker?.drawing) {
      if (!worker.drawing.strokes.length) worker.drawing.strokes.push(...sketch());
      else if (Math.random() < 0.3) this.action(player, 'finish', worker.count);
    } else if (this.phase === 'write' && worker && !worker.resting) {
      if (worker.count >= this.plan.of && Math.random() < 0.5) this.action(player, 'enough', undefined);
      else if (Math.random() < 0.2) this.action(player, 'suggest', undefined);
      else this.action(player, 'slogan', pick(SLOGANS).id);
    } else if (this.phase === 'mix' && worker?.hand && Math.random() < 0.3) {
      this.action(player, 'stitch', this.luckyChoice(worker));
    } else if (this.phase === 'ring' && this.stage === 'vote' && !this.isDone(player)) {
      this.action(player, 'vote', Math.random() < 0.5 ? 0 : 1);
    }
  }

  private luckyChoice({ hand, count }: Worker) {
    const picture = pick(hand!.pictures);
    return {
      n: count, picture: picture.id, slogan: pick(hand!.slogans).id, color: picture.color, font: Math.floor(Math.random() * FONT_COUNT),
    };
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const working = this.phase === 'draw' || this.phase === 'write' || this.phase === 'mix';
    return [
      ...(working ? [{ id: 'finish', label: 'Finish this step' }] : []),
      ...(this.phase === 'ring' && this.stage === 'vote'
        ? [{ id: 'left', label: 'Left wins' }, { id: 'right', label: 'Right wins' }, { id: 'tie', label: 'A tie' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'finish') this.devFinish();
    else if (this.phase === 'ring' && this.stage === 'vote' && ['left', 'right', 'tie'].includes(action)) {
      this.bout!.votes.clear();
      if (action !== 'tie') for (const p of this.judges()) this.bout!.votes.set(p, action === 'left' ? 0 : 1);
      this.count();
    } else if (action === 'game' && player) {
      this.stop();
      this.scores.fakeRound(player, 2000);
      this.scores.putFirst(player, VOTE_POINTS);
      this.showFinal();
    }
  }

  private devFinish() {
    const { phase } = this;
    for (const [player, worker] of this.workers) {
      if (phase === 'draw') while (worker.count < this.plan.of) {
        this.pictures.push({ ...this.blank(player), strokes: sketch() });
        worker.count++;
        worker.drawing = undefined;
      }
      if (phase === 'write') while (worker.count < this.plan.of) {
        this.slogans.push({ id: ++this.lastId, author: player, round: this.round, dealt: 0, used: 0, text: this.nextSlogan() });
        worker.count++;
      }
      if (phase === 'mix') while (worker.hand) {
        worker.choice = this.luckyChoice(worker);
        this.sew(player);
      }
    }
    if (phase === 'draw') this.closeDrawing();
    else if (phase === 'write') this.startMixing();
    else if (phase === 'mix') this.closeMixing();
  }

  canSkip() {
    return ['intro', 'scores', 'order', 'hall'].includes(this.phase);
  }

  // Views

  private shirtView = ({ picture, slogan, color, font }: Shirt): ShirtView => ({ strokes: picture.strokes, text: slogan.text, color, font });

  private credits = ({ picture, slogan, designer }: Shirt): CreditsView => ({ drew: picture.author?.id, wrote: slogan.author?.id, made: designer?.id });

  private fighter(shirt: Shirt, side: number): FighterView {
    const { stage } = this;
    const { winner } = this.bout!;
    const counted = !['show', 'vote'].includes(stage);
    return {
      id: shirt.id, shirt: this.shirtView(shirt), model: shirt.model, streak: shirt.streak,
      votes: counted ? this.votesFor(side) : undefined,
      won: winner === undefined ? undefined : winner === side,
      ...(stage === 'out' && winner !== side && { credits: this.credits(shirt), points: shirt.points }),
    };
  }

  /** The champion, with only those makers that Norbert has named. */
  private champion(shirt: Shirt, known: number): FighterView {
    const all = this.credits(shirt);
    return {
      id: shirt.id, shirt: this.shirtView(shirt), model: shirt.model, streak: shirt.streak, points: known === JOBS.length ? shirt.points : undefined,
      credits: Object.fromEntries(JOBS.slice(0, known).map((job) => [job, all[job]])),
    };
  }

  private get best() {
    return this.bout!.sides[this.bout!.winner!];
  }

  private scene() {
    if (['draw', 'write', 'mix', 'champion'].includes(this.phase)) return `${this.phase}-${this.round}`;
    return this.phase === 'ring' ? `ring-${this.champions.length}` : this.phase;
  }

  tvView(): SceneView<ShirtsTv> {
    const { phase, bout, stage } = this;
    const working = phase === 'draw' || phase === 'write' || phase === 'mix';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        round: this.round,
        theme: this.round ? this.content.theme.id : undefined,
        ...(working && {
          workers: this.ctx.players.map((p) => ({ id: p.id, count: this.workers.get(p)!.count, done: this.isDone(p) })),
          of: this.plan.of,
        }),
        ...(phase === 'ring' && {
          ring: {
            stage, kind: bout?.kind ?? 'heat', number: this.number, of: this.bouts,
            fighters: bout?.sides.map((s, i) => this.fighter(s, i)) ?? [],
            voted: bout?.votes.size ?? 0,
            voters: bout ? this.judges().length : 0,
          },
        }),
        ...(phase === 'champion' && { champion: this.champion(this.champions[this.round], this.known), known: this.known }),
        ...(phase === 'hall' && { champion: this.champion(this.best, JOBS.length), known: JOBS.length }),
        ...((phase === 'scores' || phase === 'final') && this.scores.tv()),
      },
    };
  }

  private phoneTask(player: Player): { scene: string; data: Partial<ShirtsPhone> } {
    const { phase, round } = this;
    const task = phase as Task;
    const worker = this.workers.get(player)!;
    const { of, extra } = this.plan;
    const { count, drawing, hand } = worker;
    const base = { task, count, of };
    if (this.isDone(player)) return { scene: `rest-${task}-${round}`, data: { ...base, more: task === 'draw' && count < of + extra } };
    if (task === 'draw') {
      return { scene: `draw-${round}-${count}`, data: { ...base, strokes: drawing!.strokes, color: drawing!.color, idea: worker.idea } };
    }
    if (task === 'write') {
      const slogans = this.slogans.filter((s) => s.author === player && s.round === round).map((s) => s.text);
      return { scene: `write-${round}`, data: { ...base, slogans, suggestion: worker.suggestion } };
    }
    const view: HandView = {
      pictures: hand!.pictures.map(({ id, color, strokes }) => ({ id, color, strokes })),
      slogans: hand!.slogans.map(({ id, text }) => ({ id, text })),
      choice: worker.choice,
    };
    return { scene: `mix-${round}-${count}`, data: { ...base, hand: view } };
  }

  /** What this player did for a shirt, once the TV has named them. */
  private share(player: Player, shirt: Shirt, known = JOBS.length) {
    const all = this.credits(shirt);
    const jobs = JOBS.slice(0, known).filter((job) => all[job] === player.id);
    return { jobs, earned: known === JOBS.length ? shirt.points * jobs.length : 0 };
  }

  private phoneShow(player: Player): { scene: string; data: Partial<ShirtsPhone> } {
    const { phase, bout, stage } = this;
    if (phase === 'ring' && stage === 'vote') {
      return {
        scene: `vote-${this.champions.length}-${this.number}`,
        data: { shirts: bout!.sides.map(this.shirtView), judge: this.judges().includes(player), voted: bout!.votes.get(player) },
      };
    }
    if (phase === 'ring') {
      const loser = stage === 'out' && bout!.sides[1 - bout!.winner!];
      return { scene: this.scene(), data: loser ? { ...this.share(player, loser), won: false } : {} };
    }
    if (phase === 'champion') return { scene: this.scene(), data: { ...this.share(player, this.champions[this.round], this.known), won: true } };
    if (phase === 'hall') return { scene: phase, data: { ...this.share(player, this.best), won: true } };
    return { scene: phase, data: phase === 'scores' || phase === 'final' ? this.scores.phone(player) : {} };
  }

  playerView(player: Player): SceneView<ShirtsPhone> {
    const working = this.phase === 'draw' || this.phase === 'write' || this.phase === 'mix';
    const { scene, data } = working ? this.phoneTask(player) : this.phoneShow(player);
    return {
      scene,
      timer: this.timer(),
      data: { round: this.round, theme: this.round ? this.content.theme.id : undefined, count: 0, of: 0, ...data },
    };
  }
}

export const shirts: GameDefinition<Content> = {
  id: 'shirts',
  name: 'Shirt Factory',
  tagline: 'Fashion for people without mirrors.',
  inspiredBy: 'Tee K.O.',
  min: 3,
  max: 8,
  minutes: 15,
  party: 'rivals',
  tags: ['kids', 'draw', 'words'],
  intro: 'shirtsIntro',
  lines: THEMES.map((t) => t.id),
  prepare() {
    const [theme] = pickUnused('shirts-themes', THEMES, 1);
    const content = { ideas: pickUnused('shirts-ideas', IDEAS, POOL), slogans: pickUnused('shirts-slogans', SLOGANS, POOL), theme };
    return { content, lines: [theme.id] };
  },
  create(ctx, content) {
    markUsed('shirts-themes', [content.theme]);
    return new ShirtsGame(ctx, content);
  },
};
