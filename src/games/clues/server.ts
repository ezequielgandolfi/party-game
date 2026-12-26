import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { typed } from '../../server/text.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { answerKey, sameAnswer } from '../brain/match.ts';
import { SECRETS, type Secret } from './secrets.ts';
import { BANKS, blanksOf, givesAway, TEMPLATES } from './tiles.ts';
import { MAX_GUESS, MAX_SENTENCES, type CluesPhone, type CluesTv, type GuessView } from './view.ts';

const CHOICES = 3;
const CHOOSE_MS = 20_000;
const BUILD_MS = 90_000;
const TEMPLATE_TILES = 8;
const WORD_TILES = 10;
const SHOWN_GUESSES = 11;
const BY_ORDER = [1000, 800, 650, 500, 400, 300];
/** What the knower gets for a right guess at the last second, and extra for one at the first second. */
const SPEED = { slowest: 400, extra: 800 };
/** How long a knower can be gone before the turn ends. */
const AWAY_MS = 8_000;
const QUIET_MS = 12_000;
/** With more turns than this, the scores also show halfway. */
const LONG_GAME = 5;

const turnsFor = (players: number) => (players <= 3 ? players * 2 : players);

type Phase = 'intro' | 'choose' | 'play' | 'reveal' | 'scores' | 'final';

class CluesGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private order: Player[];
  private secrets: Secret[];
  private turn = -1;
  private secret?: Secret;
  private sentences: string[] = [];
  private draft?: string;
  private tiles: string[] = [];
  private decks = new Map<string, string[]>();
  private guesses: GuessView[] = [];
  private missed = new Map<Player, { text: string; count: number }>();
  private found = new Map<Player, { points: number; speed: number }>();
  private spokeAt = 0;
  private away?: number;
  private scores: Scoreboard;

  constructor(ctx: GameContext) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    const players = shuffle(ctx.players);
    this.order = Array.from({ length: turnsFor(players.length) }, (_, i) => players[i % players.length]);
    // Everybody guesses every secret, so one junior makes them all easy.
    const pool = players.some((p) => p.junior) ? SECRETS.filter((s) => s.easy) : SECRETS;
    this.secrets = pickUnused('clues', pool, this.order.length * CHOICES);
  }

  private get knower() {
    return this.order[this.turn];
  }

  private get choices() {
    return this.secrets.slice(this.turn * CHOICES, (this.turn + 1) * CHOICES);
  }

  private get guessers() {
    return this.ctx.players.filter((p) => p !== this.knower);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('cluesIntro');
    this.step.hold(() => this.nextTurn());
  }

  private nextTurn() {
    this.turn++;
    // Somebody who left gets no turn, unless nobody is here.
    while (this.knower && !this.knower.connected && this.ctx.players.some((p) => p.connected)) this.turn++;
    if (!this.knower) {
      this.showFinal();
      return;
    }
    this.phase = 'choose';
    this.secret = undefined;
    this.sentences = [];
    this.guesses = [];
    this.missed.clear();
    this.found.clear();
    this.decks.clear();
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.ctx.buzz(this.knower, 200);
    this.collect(CHOOSE_MS + this.ctx.say('cluesChoose', nameOf(this.knower)), () => this.startPlay(), false);
  }

  private startPlay() {
    this.secret ??= pick(this.choices);
    markUsed('clues', [this.secret]);
    this.phase = 'play';
    this.spokeAt = this.ctx.clock.now();
    this.clearDraft();
    this.ctx.sfx('whoosh');
    this.collect(BUILD_MS + this.ctx.say('cluesStart'), () => this.reveal(), false);
    this.watchKnower();
  }

  private deal(kind: string, all: string[], count: number) {
    const allowed = all.filter((t) => !givesAway(t, this.secret!) && !this.draft?.includes(t));
    const deck = (this.decks.get(kind) ?? []).filter((t) => allowed.includes(t));
    if (deck.length < count) deck.push(...shuffle(allowed.filter((t) => !deck.includes(t))));
    this.tiles = deck.splice(0, count);
    this.decks.set(kind, deck);
  }

  private dealTiles() {
    const blank = this.draft && blanksOf(this.draft)[0];
    if (blank) this.deal(blank, BANKS[blank], WORD_TILES);
    else this.deal('template', TEMPLATES, TEMPLATE_TILES);
  }

  private clearDraft() {
    this.draft = undefined;
    this.dealTiles();
  }

  private build(tile: unknown) {
    if (this.sentences.length >= MAX_SENTENCES || !this.tiles.includes(tile as string)) return;
    if (!this.draft) this.draft = tile as string;
    else this.draft = this.draft.replace(/\{\w+\}/, tile as string);
    if (blanksOf(this.draft).length) {
      this.ctx.sfx('pop');
      this.dealTiles();
    } else {
      this.sentences.push(this.draft);
      this.ctx.sfx('card');
      this.clearDraft();
    }
    this.ctx.push();
  }

  private guess(player: Player, value: unknown) {
    const text = typed(value, MAX_GUESS);
    if (!text || this.found.has(player)) return;
    const { secret } = this;
    if ([secret!.text, ...secret!.also].some((a) => sameAnswer(a, text))) {
      this.right(player);
      return;
    }
    const last = this.missed.get(player);
    if (last && answerKey(last.text) === answerKey(text)) return;
    this.missed.set(player, { text, count: (last?.count ?? 0) + 1 });
    this.addGuess({ player: player.id, text });
    this.ctx.sfx('pop');
    if (!this.ctx.talking() && this.ctx.clock.now() - this.spokeAt > QUIET_MS) {
      this.ctx.say('cluesWrong');
      this.spokeAt = this.ctx.clock.now();
    }
    this.ctx.push();
  }

  private addGuess(guess: Omit<GuessView, 'id'>) {
    const last = this.guesses[this.guesses.length - 1];
    this.guesses = [...this.guesses, { ...guess, id: (last?.id ?? 0) + 1 }].slice(-SHOWN_GUESSES);
  }

  private right(player: Player) {
    const points = BY_ORDER[Math.min(this.found.size, BY_ORDER.length - 1)];
    const time = this.timer();
    const speed = SPEED.slowest + SPEED.extra * (time ? Math.min(1, time.endsIn / BUILD_MS) : 0);
    this.found.set(player, { points, speed });
    this.addGuess({ player: player.id, points });
    this.ctx.sfx('ding');
    this.ctx.buzz(player, 100);
    // The last one gets no line, because the reveal follows at once.
    if (this.found.size < this.guessers.filter((p) => p.connected).length && !this.ctx.talking()) {
      this.ctx.say(this.found.size === 1 ? 'cluesFirst' : 'cluesFound', nameOf(player));
      this.spokeAt = this.ctx.clock.now();
    }
    this.ctx.push();
    this.advance();
  }

  private get knowerPoints() {
    const present = this.guessers.filter((p) => p.connected || this.found.has(p)).length;
    const sum = [...this.found.values()].reduce((total, f) => total + f.speed, 0);
    return present ? Math.round(sum / present / 10) * 10 : 0;
  }

  private reveal() {
    this.ctx.clock.clear(this.away);
    this.stop();
    this.phase = 'reveal';
    for (const [p, { points }] of this.found) this.scores.award(p, points);
    this.scores.award(this.knower, this.knowerPoints);
    this.ctx.music('none');
    this.ctx.sfx(this.found.size ? 'truth' : 'timeup');
    const everybody = this.found.size >= this.guessers.filter((p) => p.connected).length;
    const gone = !this.found.size && !this.sentences.length;
    const line = gone ? 'cluesNothing' : !this.found.size ? 'cluesNobody' : everybody ? 'cluesEverybody' : 'cluesSome';
    this.step.after(Math.max(5000, this.ctx.say(line) + 1500), () => {
      if (this.order.length > LONG_GAME && this.turn + 1 === Math.ceil(this.order.length / 2)) this.showScores();
      else this.nextTurn();
    });
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('cluesScores') + 1500), () => {
      this.scores.newRound();
      this.nextTurn();
    });
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'cluesWinner', 'cluesLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'choose') return player !== this.knower || Boolean(this.secret);
    return player === this.knower || this.found.has(player);
  }

  presence(player: Player) {
    if (this.phase === 'play') this.watchKnower();
    super.presence(player);
  }

  /** Without a knower there are no clues to wait for. */
  private watchKnower() {
    this.ctx.clock.clear(this.away);
    if (!this.knower.connected && this.ctx.players.some((p) => p.connected)) {
      this.away = this.ctx.clock.setTimeout(() => this.reveal(), AWAY_MS);
    }
  }

  dispose() {
    this.ctx.clock.clear(this.away);
    super.dispose();
  }

  action(player: Player, action: string, value: unknown) {
    const knows = player === this.knower;
    if (this.phase === 'choose' && knows && action === 'choose' && !this.secret) {
      this.secret = this.choices[value as number];
      if (this.secret) this.submitted();
    }
    if (this.phase !== 'play') return;
    if (!knows) {
      if (action === 'guess') this.guess(player, value);
      return;
    }
    if (action === 'tile') this.build(value);
    if (action === 'shuffle') this.dealTiles();
    if (action === 'back') this.clearDraft();
    this.ctx.push();
  }

  autoplay(player: Player) {
    const knows = player === this.knower;
    if (this.phase === 'choose' && knows && Math.random() < 0.3) this.action(player, 'choose', 0);
    if (this.phase !== 'play') return;
    if (knows) {
      if (Math.random() < 0.5) this.build(pick(this.tiles));
    } else if (Math.random() < 0.15) this.guess(player, Math.random() < 0.12 ? this.secret!.text : pick(SECRETS).text);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'play' ? [{ id: 'found', label: 'Guesses it', player: true }, { id: 'stop', label: 'End the turn' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'found' && player) {
      if (player !== this.knower) this.guess(player, this.secret!.text);
    } else if (action === 'stop') this.reveal();
    else if (action === 'game' && player) {
      this.ctx.clock.clear(this.away);
      this.stop();
      this.scores.fakeRound(player, 1000);
      this.scores.putFirst(player, 100);
      this.showFinal();
    }
  }

  /** Tells the virtual players' owner what to type. */
  shouts() {
    return this.phase === 'play' ? [`The secret is ${this.secret!.text}`] : [];
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private scene() {
    return this.phase === 'choose' || this.phase === 'play' || this.phase === 'reveal' ? `${this.phase}-${this.turn}` : this.phase;
  }

  tvView(): SceneView<CluesTv> {
    const reveal = this.phase === 'reveal';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        knower: this.knower?.id,
        category: this.secret?.category,
        turn: this.turn + 1,
        turns: this.order.length,
        sentences: this.sentences,
        draft: this.draft,
        guesses: this.guesses,
        found: [...this.found].map(([p, { points }]) => ({ id: p.id, points })),
        guessers: this.guessers.length,
        secret: reveal ? this.secret!.text : undefined,
        knowerPoints: reveal ? this.knowerPoints : 0,
      },
    };
  }

  playerView(player: Player): SceneView<CluesPhone> {
    const mine = player === this.knower;
    const playing = this.phase === 'play';
    const reveal = this.phase === 'reveal';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        knower: this.knower?.id,
        mine,
        choices: mine && this.phase === 'choose' ? this.choices.map(({ text, category }) => ({ text, category })) : undefined,
        machine: mine && playing
          ? { secret: this.secret!.text, draft: this.draft, tiles: this.tiles, left: MAX_SENTENCES - this.sentences.length }
          : undefined,
        category: this.secret?.category,
        missed: this.missed.get(player),
        points: mine ? (reveal ? this.knowerPoints : undefined) : this.found.get(player)?.points ?? (reveal ? 0 : undefined),
      },
    };
  }
}

export const clues: GameDefinition = {
  id: 'clues',
  name: 'Clue Machine',
  tagline: 'Explain a secret with very silly tiles.',
  inspiredBy: 'Blather Round',
  min: 3,
  max: 8,
  minutes: 15,
  party: 'rivals',
  tags: ['kids', 'words'],
  intro: 'cluesIntro',
  create: (ctx) => new CluesGame(ctx),
};
