import { Accusation } from '../../server/accusation.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import { INKS, isStroke, MAX_POINTS, readInk, type Stroke } from '../../shared/drawing.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { sketch } from './sketch.ts';
import { SUBJECT_NAMES, THINGS, type Thing } from './things.ts';
import { POINTS, replayMs, VOTERS_WITH_PICTURE, type Line, type OnelinePhone, type OnelineTv, type Stage } from './view.ts';

const MAX_ROUNDS = 4;
const BRIEF_MS = 35_000;
const VOTE_MS = 25_000;
const GUESS_MS = 30_000;
/** To see a finished line before the next one starts. */
const GAP_MS = 800;
/** In paper units. Anything shorter is not a line. */
const MIN_LINE = 30;
const OPTIONS = 8;
/** The fraud starts this often, compared with the others. Never would prove that whoever starts is honest. */
const FRAUD_STARTS = 1 / 3;

const roundsFor = (players: number) => (players <= 6 ? MAX_ROUNDS : 3);
const lapsFor = (players: number) => (players === 4 ? 3 : 2);
const turnMs = (players: number) => (players <= 6 ? 20_000 : 16_000);
const talkMs = (players: number) => Math.min(60_000, 25_000 + players * 4000);
/** The same as on the TV, in `accuse.ts`. */
const votesMs = (votes: number) => 500 + votes * 420;

type Phase = 'intro' | 'brief' | 'draw' | 'talk' | 'vote' | 'votes' | 'unmask' | 'guess' | 'exhibit' | 'scores' | 'final';

const spoken = (text: string) => ({ text: `${text}.` });

function isLong({ p }: Stroke) {
  let length = 0;
  for (let i = 2; i < p.length; i += 2) length += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return length >= MIN_LINE;
}

class OnelineGame extends TurnGame implements Game {
  private phase: Phase = 'intro';
  private round = -1;
  private rounds: number;
  private laps: number;
  private scores: Scoreboard;
  private wasFraud = new Map<Player, number>();
  private fraud!: Player;
  private order: Player[] = [];
  private turn = -1;
  private lines: Line[] = [];
  /** The line that is being drawn right now. */
  private ink?: Stroke;
  /** Whoever was away for a turn, to not wait for them again. */
  private missed = new Set<Player>();
  private ready = new Set<Player>();
  private marks = new Map<Player, string>();
  private early: Player[] = [];
  private accusation?: Accusation;
  private accused: Player[] = [];
  private stage?: Stage;
  private options: string[] = [];
  private guess?: string;
  private sketches = new Map<Player, Stroke>();

  constructor(ctx: GameContext, private things: Thing[]) {
    super(ctx);
    this.rounds = roundsFor(ctx.players.length);
    this.laps = lapsFor(ctx.players.length);
    this.scores = new Scoreboard(ctx.players);
  }

  private get thing() {
    return this.things[Math.max(0, this.round)];
  }

  private get caught() {
    return this.accused.includes(this.fraud);
  }

  private get artist() {
    return this.order[this.turn % this.order.length];
  }

  private inkOf = (player: Player) => INKS[this.ctx.players.indexOf(player) % INKS.length];

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('onelineIntro');
    this.step.hold(() => this.startRound());
  }

  private startRound() {
    this.phase = 'brief';
    this.round++;
    this.turn = -1;
    this.lines = [];
    this.accused = [];
    this.early = [];
    this.stage = this.guess = this.accusation = this.ink = undefined;
    for (const set of [this.missed, this.ready, this.marks, this.sketches]) set.clear();
    this.scores.newRound();
    this.castRoles();
    this.options = shuffle([this.thing.text, ...this.thing.alike, ...shuffle(this.thing.others)].slice(0, OPTIONS));
    this.ctx.music('calm');
    this.ctx.sfx('whoosh');
    this.collect(BRIEF_MS + this.ctx.say('onelineSubject', spoken(this.thing.subject)), () => this.startDrawing());
  }

  private castRoles() {
    const { players } = this.ctx;
    const tickets = players.flatMap((p) => Array<Player>(4 ** Math.max(0, 3 - (this.wasFraud.get(p) ?? 0))).fill(p));
    this.fraud = pick(tickets);
    this.wasFraud.set(this.fraud, (this.wasFraud.get(this.fraud) ?? 0) + 1);
    this.order = shuffle(players);
    if (this.order[0] === this.fraud && Math.random() >= FRAUD_STARTS) {
      const other = 1 + Math.floor(Math.random() * (players.length - 1));
      [this.order[0], this.order[other]] = [this.order[other], this.order[0]];
    }
  }

  private startDrawing() {
    this.phase = 'draw';
    this.ctx.music('studio');
    this.nextTurn();
  }

  private nextTurn() {
    this.turn++;
    const count = this.order.length;
    if (this.turn >= count * this.laps) {
      this.startTalk();
      return;
    }
    const { artist } = this;
    if (!artist.connected && this.missed.has(artist)) {
      this.nextTurn();
      return;
    }
    this.ink = undefined;
    this.announce(artist);
    const after = this.order[(this.turn + 1) % count];
    if (this.turn + 1 < count * this.laps) this.ctx.buzz(after, 60);
    this.waitFor(artist, turnMs(count) + (artist.junior ? 5000 : 0), () => this.lateLine(artist));
  }

  private announce(artist: Player) {
    const count = this.order.length;
    if (!this.turn) this.ctx.say('onelineStart', nameOf(artist));
    else if (this.ctx.talking()) return;
    else if (this.turn % count === 0) this.ctx.say(this.turn === count * (this.laps - 1) ? 'onelineLastLap' : 'onelineLap');
    else if (Math.random() < 0.4) this.ctx.say('onelineTurn', nameOf(artist));
  }

  /** A turn is too short for Norbert to complain about it. */
  protected collect(ms: number, next: () => void, hurry = this.phase !== 'draw') {
    super.collect(ms, next, hurry);
  }

  /** The time is up, so whatever the TV has seen of the line counts. */
  private lateLine(artist: Player) {
    if (this.ink && isLong(this.ink)) {
      this.addLine(artist, this.ink);
      return;
    }
    this.ink = undefined;
    if (!artist.connected) this.missed.add(artist);
    const wait = this.ctx.talking() ? GAP_MS : this.ctx.say('onelineSkip', nameOf(artist));
    this.ctx.push();
    this.step.after(wait, () => this.nextTurn());
  }

  private addLine(artist: Player, { p }: Stroke) {
    this.stop();
    this.lines.push({ by: artist.id, c: this.inkOf(artist), w: 0, p });
    this.ink = undefined;
    this.ctx.sfx('pop');
    if (!this.ctx.talking() && Math.random() < 0.3) this.ctx.say('onelineRemark');
    this.ctx.push();
    this.step.after(GAP_MS, () => this.nextTurn());
  }

  private startTalk() {
    this.phase = 'talk';
    this.ready.clear();
    this.early = this.ctx.players.filter((p) => this.marks.get(p) === this.fraud.id);
    this.ctx.music('sneak');
    this.ctx.sfx('ding');
    this.collect(talkMs(this.order.length) + this.ctx.say('onelineTalk'), () => this.startVote());
  }

  private startVote() {
    this.phase = 'vote';
    const { players } = this.ctx;
    this.accusation = new Accusation(players, players);
    this.ctx.music('tense');
    this.ctx.sfx('whoosh');
    this.collect(VOTE_MS + this.ctx.say('onelineVote'), () => this.countVotes());
  }

  private countVotes() {
    this.phase = 'votes';
    const { players } = this.ctx;
    const votes = players.reduce((sum, p) => sum + this.accusation!.against(p.id).length, 0);
    const accused = this.accusation!.most();
    this.accused = players.filter((p) => accused.includes(p.id));
    this.ctx.music('none');
    const speech = this.ctx.say(votes ? 'onelineCount' : 'onelineNobody');
    this.ctx.push();
    this.step.after(Math.max(speech, votesMs(votes)) + 1500, () => this.unmask());
  }

  private unmask() {
    this.phase = 'unmask';
    if (!this.accused.length) {
      this.showFraud();
      return;
    }
    this.stage = 'suspense';
    this.ctx.sfx('drumroll');
    const speech = this.ctx.say(this.accused.length > 1 ? 'onelineTie' : 'onelineAccused', ...this.accused.map(nameOf));
    this.ctx.push();
    this.step.after(Math.max(2600, speech + 700), () => {
      if (this.caught) {
        this.showFraud();
        return;
      }
      this.stage = 'innocent';
      this.ctx.sfx('trombone');
      const wait = this.ctx.say('onelineInnocent');
      this.ctx.push();
      this.step.after(Math.max(2500, wait + 900), () => this.showFraud());
    });
  }

  private showFraud() {
    this.stage = 'fraud';
    const { caught } = this;
    this.ctx.sfx(caught ? 'truth' : 'alarm');
    const speech = this.ctx.say(caught ? 'onelineCaught' : 'onelineEscaped', nameOf(this.fraud));
    this.ctx.push();
    this.step.after(Math.max(3000, speech + 1000), () => (caught ? this.startGuess() : this.startExhibit()));
  }

  private startGuess() {
    this.phase = 'guess';
    this.stage = 'choosing';
    this.ctx.music('tense');
    this.ctx.say('onelineGuess');
    this.waitFor(this.fraud, GUESS_MS, () => this.judge());
  }

  private hearGuess() {
    this.stop();
    this.stage = 'said';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.ctx.push();
    this.step.after(Math.max(2800, this.ctx.talking() + 600), () => this.judge());
  }

  private judge() {
    const right = this.guess === this.thing.text;
    this.stage = right ? 'right' : 'wrong';
    this.ctx.music('none');
    this.ctx.sfx(right ? 'levelup' : 'overload');
    const speech = this.ctx.say(right ? 'onelineRight' : this.guess ? 'onelineWrong' : 'onelineSilent');
    this.ctx.push();
    this.step.after(Math.max(3000, speech + 800), () => this.startExhibit());
  }

  /** What each player gets this round, and why. */
  private prizes(player: Player): [reason: string, points: number][] {
    const { caught } = this;
    const right = this.guess === this.thing.text;
    if (player === this.fraud) {
      if (!caught) return [['Nobody caught you', POINTS.escaped]];
      return right ? [['Caught, but you knew what it was', POINTS.guessed]] : [];
    }
    const prizes: [string, number][] = [];
    if (caught && !right) prizes.push(['The fraud was caught', POINTS.artist]);
    if (this.accusation?.against(this.fraud.id).includes(player)) prizes.push(['You voted for the fraud', POINTS.vote]);
    if (this.early.includes(player)) prizes.push(['You suspected the fraud early', POINTS.early]);
    return prizes;
  }

  private startExhibit() {
    this.phase = 'exhibit';
    this.stage = 'replay';
    for (const p of this.ctx.players) for (const [, points] of this.prizes(p)) this.scores.award(p, points);
    this.ctx.music('lounge');
    this.ctx.sfx('shutter');
    this.ctx.say('onelineTitle', spoken(this.thing.text));
    const speech = this.ctx.say('onelineCritique');
    this.ctx.push();
    this.step.after(Math.max(speech + 300, replayMs(this.lines.length) + 700), () => {
      this.stage = 'done';
      this.ctx.sfx('stamp');
      this.ctx.push();
      this.step.after(6000, () => this.showScores());
    });
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    const last = this.round >= this.rounds - 1;
    const speech = last ? 0 : this.ctx.say('onelineScores');
    this.step.after(Math.max(4500, speech + 1000), () => (last ? this.showFinal() : this.startRound()));
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'onelineWinner', 'onelineLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'brief' || this.phase === 'talk') return this.ready.has(player);
    if (this.phase === 'vote') return this.accusation!.isDone(player);
    return super.isDone(player);
  }

  action(player: Player, action: string, value: unknown) {
    const { phase } = this;
    if (action === 'ready' && (phase === 'brief' || phase === 'talk') && !this.ready.has(player)) {
      this.ready.add(player);
      this.submitted();
    } else if (action === 'mark' && (phase === 'draw' || phase === 'talk')) this.mark(player, value);
    else if (action === 'ink' && phase === 'draw' && this.mayAct(player)) this.follow(player, value);
    else if (action === 'line' && phase === 'draw' && this.mayAct(player)) {
      const { turn, line } = (value ?? {}) as { turn?: unknown; line?: unknown };
      if (turn === this.turn && isStroke(line) && isLong(line)) this.addLine(player, line);
    } else if (action === 'accuse' && phase === 'vote' && this.accusation!.vote(player, value)) this.submitted();
    else if (action === 'guess' && phase === 'guess' && this.mayAct(player) && this.options.includes(value as string)) {
      this.guess = value as string;
      this.hearGuess();
    }
  }

  /** Nothing is sent back, because every push would send the drawing to everybody again. */
  private mark(player: Player, id: unknown) {
    if (id === null) this.marks.delete(player);
    else if (id !== player.id && this.ctx.players.some((p) => p.id === id)) this.marks.set(player, id as string);
  }

  private follow(player: Player, value: unknown) {
    const ink = readInk(value);
    if (!ink) return;
    const { from, p } = ink;
    if (!from) this.ink = p.length ? { c: this.inkOf(player), w: 0, p: [...p] } : undefined;
    else if (this.ink && from === this.ink.p.length / 2 && from + p.length / 2 <= MAX_POINTS) this.ink.p.push(...p);
    else return;
    this.ctx.stream({ from, c: this.inkOf(player), w: 0, p });
  }

  autoplay(player: Player) {
    if (this.phase === 'draw') {
      if (this.mayAct(player)) this.autodraw(player);
      else if (Math.random() < 0.03) this.action(player, 'mark', pick(this.ctx.players.filter((p) => p !== player)).id);
    } else if (this.phase === 'guess') {
      if (!this.mayAct(player) || Math.random() > 0.2) return;
      this.action(player, 'guess', Math.random() < 0.45 ? this.thing.text : pick(this.options));
    } else if (!this.timer() || this.isDone(player)) return;
    else if (this.phase === 'vote') {
      if (Math.random() > 0.3) return;
      const others = this.ctx.players.filter((p) => p !== player);
      this.action(player, 'accuse', (player !== this.fraud && Math.random() < 0.4 ? this.fraud : pick(others)).id);
    } else if (Math.random() < (this.phase === 'brief' ? 0.3 : 0.1)) this.action(player, 'ready', undefined);
  }

  /** Thinks, draws for about three seconds, and lets go. */
  private autodraw(player: Player) {
    let line = this.sketches.get(player);
    if (!line) {
      if (Math.random() < 0.5) this.sketches.set(player, sketch(this.lines.length));
      return;
    }
    const from = (this.ink?.p.length ?? 0) / 2;
    if (from * 2 < line.p.length) {
      this.action(player, 'ink', { ...line, from, p: line.p.slice(from * 2, from * 2 + 24) });
      return;
    }
    this.sketches.delete(player);
    this.action(player, 'line', { turn: this.turn, line });
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const playing = ['brief', 'draw', 'talk', 'vote'].includes(this.phase);
    return [
      ...(this.phase === 'brief' || this.phase === 'draw' ? [{ id: 'lines', label: 'Finish the drawing' }] : []),
      ...(playing ? [{ id: 'caught', label: 'The fraud is caught' }, { id: 'escaped', label: 'The fraud escapes' }] : []),
      ...(this.phase === 'intro' || this.phase === 'scores' ? [] : [{ id: 'round', label: 'Wins the round', player: true }]),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  private finishLines() {
    this.turn = this.order.length * this.laps - 1;
    this.ink = undefined;
    while (this.lines.length <= this.turn) {
      const by = this.order[this.lines.length % this.order.length];
      this.lines.push({ ...sketch(this.lines.length), by: by.id, c: this.inkOf(by) });
    }
  }

  dev(action: string, winner?: Player) {
    if (action === 'lines') {
      this.stop();
      this.finishLines();
      this.startTalk();
    } else if (action === 'caught' || action === 'escaped') {
      this.stop();
      this.finishLines();
      const { players } = this.ctx;
      this.accusation = new Accusation(players, players);
      const suspect = action === 'caught' ? this.fraud : players.find((p) => p !== this.fraud)!;
      for (const p of players) this.accusation.vote(p, (p === suspect ? players.find((o) => o !== p)! : suspect).id);
      this.countVotes();
    }
    if (!winner) return;
    this.stop();
    this.ctx.music('none');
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

  private get upcoming() {
    return this.turn + 1 < this.order.length * this.laps ? this.order[(this.turn + 1) % this.order.length].id : undefined;
  }

  tvView(): SceneView<OnelineTv | object> {
    const { phase, round } = this;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    if (phase === 'scores' || phase === 'final') return { scene: phase === 'final' ? 'final' : `scores-${round}`, data: this.scores.tv() };
    const drawing = phase === 'draw' || phase === 'talk';
    const voting = phase === 'vote' || phase === 'votes';
    const pictured = drawing || phase === 'guess' || phase === 'exhibit' || (voting && this.order.length <= VOTERS_WITH_PICTURE);
    const revealed = (phase === 'unmask' && this.stage === 'fraud') || phase === 'guess' || phase === 'exhibit';
    const known = phase === 'exhibit' || this.stage === 'right' || this.stage === 'wrong';
    return {
      // The same scene goes on, so that the picture stays and the votes land on the faces that are there.
      scene: `${phase === 'talk' ? 'draw' : phase === 'votes' ? 'vote' : phase}-${round}`,
      timer: this.timer(),
      data: {
        round: round + 1,
        rounds: this.rounds,
        subject: this.thing.subject,
        order: this.order.map((p) => p.id),
        lap: Math.floor(Math.max(0, this.turn) / this.order.length) + 1,
        laps: this.laps,
        artist: phase === 'draw' ? this.artist.id : undefined,
        next: phase === 'draw' ? this.upcoming : undefined,
        talking: phase === 'talk',
        lines: pictured ? this.lines : [],
        ink: phase === 'draw' ? this.ink : undefined,
        ready: [...this.ready].map((p) => p.id),
        vote: voting ? this.accusation!.tv(phase === 'votes') : undefined,
        accused: phase === 'votes' || phase === 'unmask' ? this.accused.map((p) => p.id) : [],
        stage: this.stage,
        fraud: revealed ? this.fraud.id : undefined,
        caught: revealed ? this.caught : undefined,
        guess: this.guess,
        word: known ? this.thing.text : undefined,
        ...(phase === 'exhibit' ? this.scores.tv() : {}),
      } satisfies OnelineTv,
    };
  }

  playerView(player: Player): SceneView<OnelinePhone | object> {
    const { phase, round } = this;
    if (phase === 'intro') return { scene: 'intro', data: {} };
    if (phase === 'scores' || phase === 'final') return { scene: phase === 'final' ? 'final' : `scores-${round}`, data: this.scores.phone(player) };
    const mine = phase === 'draw' && this.mayAct(player);
    const drawing = phase === 'draw' || phase === 'talk';
    const scenes: Partial<Record<Phase, string>> = { draw: mine ? 'draw' : 'wait', votes: 'watch', unmask: 'watch' };
    return {
      scene: `${scenes[phase] ?? phase}-${round}${mine ? `-${this.turn}` : ''}`,
      timer: this.timer(),
      data: {
        subject: this.thing.subject,
        card: phase === 'brief' || drawing
          ? { word: player === this.fraud ? undefined : this.thing.text, first: phase === 'brief' && this.order[0] === player } : undefined,
        turn: this.turn,
        artists: this.ctx.players.map((p) => ({ id: p.id, ink: this.inkOf(p) })),
        artist: phase === 'draw' ? this.artist.id : undefined,
        next: phase === 'draw' ? this.upcoming : undefined,
        lines: drawing ? this.lines.map(({ c, w, p }) => ({ c, w, p })) : [],
        mark: drawing || phase === 'vote' ? this.marks.get(player) : undefined,
        ready: this.ready.has(player),
        vote: phase === 'vote' ? this.accusation!.phone(player) : undefined,
        options: phase === 'guess' && player === this.fraud ? this.options : undefined,
        guess: phase === 'guess' && player === this.fraud ? this.guess : undefined,
        result: phase === 'exhibit' ? {
          word: this.thing.text, fraud: this.fraud.id, notes: this.prizes(player).map(([reason, points]) => `${reason}: +${points}`),
        } : undefined,
      } satisfies OnelinePhone,
    };
  }
}

export const oneline: GameDefinition<Thing[]> = {
  id: 'oneline',
  name: 'One Line Each',
  tagline: 'One drawing, many artists, one fraud.',
  inspiredBy: 'A Fake Artist Goes to New York',
  min: 4,
  max: 10,
  minutes: 15,
  party: 'hidden',
  tags: ['kids', 'draw', 'roles', 'lies'],
  intro: 'onelineIntro',
  lines: [...SUBJECT_NAMES, ...THINGS.map((t) => t.text)].map((text) => spoken(text).text),
  prepare() {
    const content: Thing[] = [];
    // A subject has 16 things, so these always have enough different subjects.
    for (const thing of pickUnused('oneline', THINGS, 60)) {
      if (content.length < MAX_ROUNDS && !content.some((t) => t.subject === thing.subject)) content.push(thing);
    }
    return { content, lines: content.flatMap((t) => [t.subject, t.text]).map((text) => spoken(text).text) };
  },
  create(ctx, things) {
    markUsed('oneline', things.slice(0, roundsFor(ctx.players.length)));
    return new OnelineGame(ctx, things);
  },
};
