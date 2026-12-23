import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { Step } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import {
  FACES, isHigher, matches, nextBid, type Bid, type DiceFinalPhone, type DiceFinalTv, type DicePhase, type DicePhone, type DiceTv,
} from './view.ts';

const TURN_MS = 45_000;
const PREDICT_MS = 12_000;
/** Someone who loses the connection gets a moment to come back before the game plays for them. */
const GRACE_MS = 6000;
/** From this round on, a mistake costs two dice, so large groups finish too. */
const DOUBLE_ROUND = 11;
const startingDice = (players: number) => (players >= 6 ? 3 : 5);
const roll = () => 1 + Math.floor(Math.random() * 6);

class DiceGame extends TimedGame implements Game {
  private phase: 'intro' | DicePhase | 'final' = 'intro';
  private cups = new Map<Player, number[]>();
  /** The first one out goes first. */
  private out: Player[] = [];
  private round = 0;
  private active: Player;
  private bid?: Bid & { by: Player };
  private bids = new Map<Player, Bid>();
  private caller?: Player;
  private predictions = new Map<Player, boolean>();
  private hits = new Map<Player, number>();
  private counted = 0;
  private verdict?: { wasTrue: boolean; loser: Player; dice: number };
  private falling?: string;
  private squashed?: string;
  private grace = new Step();

  constructor(ctx: GameContext) {
    super(ctx);
    const dice = startingDice(ctx.players.length);
    for (const p of ctx.players) this.cups.set(p, Array<number>(dice).fill(1));
    this.active = ctx.players[Math.floor(Math.random() * ctx.players.length)];
  }

  private diceOf = (player: Player) => this.cups.get(player)!;

  private get seated() {
    return this.ctx.players.filter((p) => this.diceOf(p).length);
  }

  private get total() {
    return this.seated.reduce((sum, p) => sum + this.diceOf(p).length, 0);
  }

  private get cost() {
    return this.round >= DOUBLE_ROUND ? 2 : 1;
  }

  private after(player: Player) {
    const { players } = this.ctx;
    const at = players.indexOf(player);
    return [...players.slice(at + 1), ...players.slice(0, at)].find((p) => this.diceOf(p).length)!;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('rattle');
    this.step.after(this.ctx.say('diceIntro') + 1000, () => this.nextRound(this.active));
  }

  private nextRound(starter: Player) {
    this.round++;
    for (const p of this.seated) this.cups.set(p, this.diceOf(p).map(roll).sort((a, b) => a - b));
    this.bid = undefined;
    this.caller = undefined;
    this.verdict = undefined;
    this.counted = 0;
    this.bids.clear();
    this.predictions.clear();
    this.ctx.music('think');
    this.ctx.sfx('rattle');
    this.ctx.say(this.round === DOUBLE_ROUND ? 'diceDouble' : 'diceRound');
    this.startTurn(starter);
  }

  private startTurn(player: Player) {
    this.phase = 'turn';
    this.active = player;
    this.ctx.buzz(player, 200);
    this.collect(TURN_MS + this.ctx.talking(), () => this.playFor(player));
    if (!player.connected) this.grace.after(GRACE_MS, () => this.playFor(player));
  }

  protected isDone(player: Player) {
    if (this.phase === 'call') return !this.out.includes(player) || this.predictions.has(player);
    return player !== this.active;
  }

  protected stop() {
    super.stop();
    this.grace.cancel();
  }

  /** The number of dice that a player can expect of a face, knowing only their own. */
  private expected(player: Player, face: number) {
    const own = this.diceOf(player);
    return own.filter((d) => matches(d, face)).length + (this.total - own.length) / 3;
  }

  private playFor(player: Player) {
    const { bid } = this;
    if (!bid) {
      const face = [...FACES].sort((a, b) => this.expected(player, b) - this.expected(player, a))[0];
      this.raise(player, { count: 1, face });
      return;
    }
    const next = nextBid(bid);
    if (next.count > this.total || bid.count > this.expected(player, bid.face) + 0.8) this.call(player);
    else this.raise(player, next);
  }

  private raise(player: Player, bid: Bid) {
    this.stop();
    this.bid = { ...bid, by: player };
    this.bids.set(player, bid);
    this.ctx.sfx('submit');
    // Judged without knowing any dice, so he gives nothing away.
    if (bid.count > this.total / 3 + 1 && !this.ctx.talking() && Math.random() < 0.7) this.ctx.say('diceBold');
    this.startTurn(this.after(player));
  }

  private call(player: Player) {
    this.stop();
    this.phase = 'call';
    this.caller = player;
    this.ctx.music('none');
    this.ctx.sfx('stamp');
    const spoken = this.ctx.say('diceCall', nameOf(player));
    const judges = this.out.filter((p) => p.connected);
    for (const p of judges) this.ctx.buzz(p, 200);
    if (judges.length) this.collect(PREDICT_MS + spoken, () => this.showDice(), false);
    else {
      this.step.after(spoken + 600, () => this.showDice());
      this.ctx.push();
    }
  }

  private get matching() {
    return this.seated.flatMap(this.diceOf).filter((d) => matches(d, this.bid!.face)).length;
  }

  private showDice() {
    this.phase = 'reveal';
    this.ctx.sfx('rattle');
    this.step.after(1400, () => this.countNext());
    this.ctx.push();
  }

  private countNext() {
    const { matching } = this;
    if (this.counted === matching) {
      this.judge();
      return;
    }
    this.counted++;
    this.ctx.sfx(this.counted === this.bid!.count ? 'good' : 'pop');
    // Slower near the number that decides it.
    const close = Math.abs(this.counted - this.bid!.count) <= 1;
    this.step.after(close ? 750 : 420, () => this.countNext());
    this.ctx.push();
  }

  private judge() {
    this.phase = 'verdict';
    const { bid, caller } = this;
    const wasTrue = this.matching >= bid!.count;
    const loser = wasTrue ? caller! : bid!.by;
    const dice = Math.min(this.cost, this.diceOf(loser).length);
    this.verdict = { wasTrue, loser, dice };
    for (const [p, guess] of this.predictions) if (guess === wasTrue) this.hits.set(p, this.hitsOf(p) + 1);
    this.ctx.sfx(wasTrue ? 'truth' : 'boom');
    this.ctx.buzz(loser, 500);
    const spoken = this.ctx.say(wasTrue ? 'diceTrue' : 'diceLie', nameOf(loser));
    this.step.after(Math.max(4500, spoken + 900), () => this.takeDice());
    this.ctx.push();
  }

  private hitsOf = (player: Player) => this.hits.get(player) ?? 0;

  private takeDice() {
    const { loser, dice } = this.verdict!;
    this.cups.set(loser, this.diceOf(loser).slice(dice));
    if (this.diceOf(loser).length) {
      this.nextRound(loser);
      return;
    }
    this.out.push(loser);
    if (this.seated.length === 1) {
      this.showFinal();
      return;
    }
    this.ctx.say('diceOut', nameOf(loser));
    if (this.seated.length === 2) this.ctx.say('diceDuel');
    this.nextRound(this.after(loser));
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ctx.music('none');
    this.ctx.sfx('fanfare');
    const [winner] = this.seated;
    const spoken = this.ctx.say('diceWinner', nameOf(winner));
    this.ctx.push();
    const last = this.out[0];
    this.step.after(spoken + 800, () => {
      this.falling = last.id;
      this.ctx.say('diceLoser');
      this.ctx.sfx('fall');
      this.step.after(1700, () => {
        this.squashed = last.id;
        this.ctx.sfx('piano');
        this.ctx.push();
      });
      this.ctx.push();
    });
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'call' && action === 'predict' && typeof value === 'boolean' && !this.isDone(player)) {
      this.predictions.set(player, value);
      this.submitted();
      return;
    }
    if (this.phase !== 'turn' || player !== this.active) return;
    if (action === 'call' && this.bid) this.call(player);
    if (action !== 'bid') return;
    const { count, face } = (value ?? {}) as Partial<Bid>;
    if (!Number.isInteger(count) || !FACES.includes(face!) || count! < 1 || count! > this.total) return;
    if (!isHigher({ count: count!, face: face! }, this.bid)) {
      this.ctx.reject(player, 'That is not higher. More dice, or the same number with a higher face.');
      return;
    }
    this.raise(player, { count: count!, face: face! });
  }

  presence(player: Player) {
    if (this.phase !== 'turn') {
      super.presence(player);
      return;
    }
    if (player !== this.active) return;
    if (player.connected) this.grace.cancel();
    else this.grace.after(GRACE_MS, () => this.playFor(player));
  }

  autoplay(player: Player) {
    if (Math.random() > 0.35) return;
    if (this.phase === 'call' && !this.isDone(player)) this.action(player, 'predict', Math.random() < 0.5);
    if (this.phase !== 'turn' || player !== this.active) return;
    const { bid } = this;
    const doubt = bid && bid.count - this.expected(player, bid.face);
    if (doubt !== undefined && (doubt > 0.8 || (doubt > 0 && Math.random() < 0.3))) {
      this.call(player);
      return;
    }
    const face = FACES[Math.floor(Math.random() * FACES.length)];
    const count = !bid ? Math.max(1, Math.floor(this.total / 5)) : face > bid.face ? bid.count : bid.count + 1;
    if (count > this.total) this.playFor(player);
    else this.raise(player, { count, face });
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'turn' && this.bid ? [{ id: 'call', label: 'Call the liar' }] : []),
      ...(this.phase === 'turn' && this.seated.length > 2 ? [{ id: 'out', label: 'Loses all dice', player: true }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'call') {
      this.call(this.active);
      return;
    }
    if (!player) return;
    this.stop();
    const lose = (p: Player) => {
      if (!this.diceOf(p).length) return;
      this.cups.set(p, []);
      this.out.push(p);
    };
    if (action === 'out') {
      lose(player);
      this.nextRound(this.after(player));
      return;
    }
    this.out = this.out.filter((p) => p !== player);
    this.cups.set(player, [1]);
    for (const p of this.ctx.players) if (p !== player) lose(p);
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'verdict';
  }

  private scene() {
    return this.phase === 'intro' || this.phase === 'final' ? this.phase : `table-${this.round}`;
  }

  private bidView() {
    return this.bid && { count: this.bid.count, face: this.bid.face, by: this.bid.by.id };
  }

  private get places() {
    return [...this.seated, ...[...this.out].reverse()];
  }

  tvView(): SceneView<DiceTv | DiceFinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') {
      const places = this.places.map((p, i) => ({ id: p.id, place: i + 1, predictions: this.hitsOf(p) }));
      return { scene: 'final', data: { places, falling: this.falling, squashed: this.squashed } satisfies DiceFinalTv };
    }
    const open = this.phase === 'reveal' || this.phase === 'verdict';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        phase: this.phase,
        round: this.round,
        total: this.total,
        cost: this.cost,
        seats: this.ctx.players.map((p) => ({
          id: p.id,
          dice: this.diceOf(p).length,
          faces: open ? this.diceOf(p) : undefined,
          bid: this.bids.get(p),
          predictions: this.hitsOf(p),
          out: this.out.includes(p),
          predicted: this.predictions.has(p),
          loses: this.verdict?.loser === p ? this.verdict.dice : undefined,
        })),
        turn: this.phase === 'turn' ? this.active.id : undefined,
        bid: this.bidView(),
        caller: this.caller?.id,
        counted: this.counted,
        matching: open ? this.matching : 0,
        wasTrue: this.verdict?.wasTrue,
      } satisfies DiceTv,
    };
  }

  playerView(player: Player): SceneView<DicePhone | DiceFinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    const predictions = this.hitsOf(player);
    if (this.phase === 'final') return { scene: 'final', data: { place: this.places.indexOf(player) + 1, predictions } satisfies DiceFinalPhone };
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        phase: this.phase,
        dice: this.diceOf(player),
        out: this.out.includes(player),
        total: this.total,
        myTurn: this.phase === 'turn' && this.active === player,
        turn: this.phase === 'turn' ? this.active.id : undefined,
        bid: this.bidView(),
        caller: this.caller?.id,
        junior: player.junior,
        prediction: this.predictions.get(player),
        predictions,
        wasTrue: this.verdict?.wasTrue,
        loses: this.verdict?.loser === player ? this.verdict.dice : undefined,
      } satisfies DicePhone,
    };
  }
}

export const dice: GameDefinition = {
  id: 'dice',
  name: "Liar's Dice",
  tagline: 'Hidden dice, big claims, and one liar.',
  min: 2,
  max: 8,
  intro: 'diceIntro',
  create: (ctx) => new DiceGame(ctx),
};
