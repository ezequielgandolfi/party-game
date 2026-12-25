import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { normalize, typed } from '../../server/text.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { PAIRS, type Pair } from './pairs.ts';
import { BANDS, type CardView, type DialPhone, type DialTv } from './view.ts';

const WRITE_MS = 70_000;
const GUESS_MS = 40_000;
const MAX_CLUE = 30;
/** With more clues than this, the scores also show halfway. */
const LONG_GAME = 5;

const cluesEach = (players: number) => (players <= 3 ? 2 : 1);

type Phase = 'intro' | 'write' | 'guess' | 'reveal' | 'scores' | 'final';

interface Card {
  giver: Player;
  pair: Pair;
  target: number;
  clue?: string;
}

const pointsFor = (distance: number) => BANDS.find((b) => distance <= b.within)?.points ?? 0;

class DialGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private cards: Card[];
  /** The cards that got a clue, in the order they're shown. */
  private shown: Card[] = [];
  private current = -1;
  private dials = new Map<Player, number>();
  private locked = new Set<Player>();
  private revealed = false;
  private scores: Scoreboard;

  constructor(ctx: GameContext) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    const players = shuffle(ctx.players);
    const each = cluesEach(players.length);
    // Everybody guesses every pair, so one junior makes them all easy.
    const pool = players.some((p) => p.junior) ? PAIRS.filter((p) => p.easy) : PAIRS;
    const pairs = pickUnused('dial', pool, players.length * each);
    this.cards = pairs.map((pair, i) => ({ giver: players[i % players.length], pair, target: 3 + Math.floor(Math.random() * 95) }));
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('dialIntro');
    this.step.hold(() => this.startWriting());
  }

  private startWriting() {
    this.phase = 'write';
    markUsed('dial', this.cards.map((c) => c.pair));
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.collect(WRITE_MS * cluesEach(this.ctx.players.length) + this.ctx.say('dialWrite'), () => this.startGuessing());
  }

  private startGuessing() {
    this.shown = this.cards.filter((c) => c.clue);
    if (this.shown.length) this.nextCard();
    else {
      this.phase = 'scores';
      this.step.after(this.ctx.say('dialNoClues') + 1000, () => this.showFinal());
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
    this.dials.clear();
    this.locked.clear();
    this.revealed = false;
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.collect(GUESS_MS + this.ctx.say('dialClue', nameOf(this.card.giver)), () => this.startReveal());
  }

  private pointsOf = (player: Player) => pointsFor(Math.abs(this.dials.get(player)! - this.card.target));

  private get guessers() {
    return [...this.dials.keys()];
  }

  private get giverPoints() {
    const { guessers } = this;
    const sum = guessers.reduce((total, p) => total + this.pointsOf(p), 0);
    return guessers.length ? Math.round(sum / guessers.length / 10) * 10 : 0;
  }

  private startReveal() {
    this.phase = 'reveal';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(2200, this.ctx.say('dialReveal') + 300), () => this.showTarget());
    this.ctx.push();
  }

  private showTarget() {
    this.revealed = true;
    const { guessers } = this;
    for (const p of guessers) this.scores.award(p, this.pointsOf(p));
    this.scores.award(this.card.giver, this.giverPoints);
    this.ctx.sfx(this.giverPoints ? 'truth' : 'timeup');
    this.step.after(Math.max(5000, this.comment() + 1500), () => {
      const half = Math.ceil(this.shown.length / 2);
      if (this.shown.length > LONG_GAME && this.current + 1 === half) this.showScores();
      else this.nextCard();
    });
    this.ctx.push();
  }

  private comment() {
    const { guessers } = this;
    const best = guessers.filter((p) => this.pointsOf(p) === BANDS[0].points);
    if (guessers.length && best.length === guessers.length) return this.ctx.say('dialAllClose');
    if (best.length) return this.ctx.say('dialBullseye', ...best.map(nameOf));
    return this.ctx.say(this.giverPoints ? 'dialMixed' : 'dialAllOff');
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(5000, this.ctx.say('dialScores') + 1500), () => {
      this.scores.newRound();
      this.nextCard();
    });
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'dialWinner', 'dialLoser');
  }

  /** The next card that the player has to write a clue for. */
  private own(player: Player) {
    const cards = this.cards.filter((c) => c.giver === player);
    const next = cards.findIndex((c) => !c.clue);
    const number = next < 0 ? cards.length - 1 : next;
    return { card: cards[number], number, of: cards.length };
  }

  protected isDone(player: Player) {
    if (this.phase === 'write') return Boolean(this.own(player).card.clue);
    return this.card?.giver === player || this.locked.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'write' && action === 'clue') this.write(player, value);
    if (this.phase !== 'guess' || this.isDone(player)) return;
    if (action === 'dial' && Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 100) {
      this.dials.set(player, value as number);
    }
    if (action === 'lock' && this.dials.has(player)) {
      this.locked.add(player);
      this.submitted();
    }
  }

  private write(player: Player, value: unknown) {
    const { card } = this.own(player);
    const clue = typed(value, MAX_CLUE);
    if (!clue || card.clue) return;
    if (/\d/.test(clue)) {
      this.ctx.reject(player, 'No numbers. That would be far too easy.');
      return;
    }
    const taken = normalize(card.pair.id.replace('|', ' ')).split(' ').filter((w) => w.length > 2);
    const word = normalize(clue).split(' ').find((w) => taken.includes(w));
    if (word) {
      this.ctx.reject(player, `You cannot use "${word}". It is already on the dial.`);
      return;
    }
    card.clue = clue;
    this.submitted();
  }

  autoplay(player: Player) {
    if (Math.random() > 0.3 || this.isDone(player)) return;
    if (this.phase === 'write') this.write(player, pick(['Wet socks', 'My uncle', 'A Monday morning', 'Soup in a shoe', 'Tax forms for penguins']));
    else if (this.phase === 'guess') {
      const near = this.card.target + Math.round((Math.random() - 0.5) * 50);
      this.action(player, 'dial', Math.max(0, Math.min(100, near)));
      this.action(player, 'lock', undefined);
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'write' ? [{ id: 'clues', label: 'Write all clues' }] : []),
      ...(this.phase === 'guess' ? [{ id: 'guess', label: 'Set all dials' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    this.stop();
    if (action === 'clues') {
      for (const c of this.cards) c.clue ??= 'Something quite average';
      this.startGuessing();
    } else if (action === 'guess') {
      for (const p of this.ctx.players) {
        if (p !== this.card.giver && !this.dials.has(p)) this.dials.set(p, Math.floor(Math.random() * 101));
      }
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
    return this.phase === 'guess' || this.phase === 'reveal' ? `${this.phase}-${this.current}` : this.phase;
  }

  private cardView(): CardView | undefined {
    if (this.phase !== 'guess' && this.phase !== 'reveal') return undefined;
    const { pair, clue, giver } = this.card;
    return { left: pair.left, right: pair.right, clue: clue!, giver: giver.id, number: this.current + 1, of: this.shown.length };
  }

  tvView(): SceneView<DialTv> {
    const reveal = this.phase === 'reveal';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        done: this.timer() ? this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id) : [],
        card: this.cardView(),
        needles: reveal ? this.guessers.map((p) => ({ id: p.id, at: this.dials.get(p)!, points: this.revealed ? this.pointsOf(p) : 0 })) : [],
        target: reveal && this.revealed ? this.card.target : undefined,
        giverPoints: reveal && this.revealed ? this.giverPoints : 0,
      },
    };
  }

  playerView(player: Player): SceneView<DialPhone> {
    const writing = this.phase === 'write';
    const { card, number, of } = this.own(player);
    const mine = this.card?.giver === player;
    const points = mine ? this.giverPoints : this.dials.has(player) ? this.pointsOf(player) : 0;
    return {
      scene: writing ? `write-${number}` : this.scene(),
      timer: this.timer(),
      data: {
        ...this.scores.phone(player),
        secret: writing ? { left: card.pair.left, right: card.pair.right, target: card.target, number: number + 1, of, submitted: card.clue } : undefined,
        card: this.cardView(),
        mine,
        at: this.dials.get(player),
        locked: this.locked.has(player),
        points: this.phase === 'reveal' && this.revealed ? points : undefined,
      },
    };
  }
}

export const dial: GameDefinition = {
  id: 'dial',
  name: 'Hot or Not Quite',
  tagline: 'One clue, one dial, and a lot of arguing.',
  inspiredBy: 'Wavelength',
  min: 3,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['words', 'people', 'talk'],
  intro: 'dialIntro',
  create: (ctx) => new DialGame(ctx),
};
