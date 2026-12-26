import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { CountCommon, CountPhone, CountStage, CountTv } from './view.ts';

const HIGHEST = 100;
const MAX_LIVES = 5;
const MAX_FOCUS = 3;
const READY_MS = 90_000;
const FOCUS_MS = 3000;
/** Thinking is part of the game, so only a group that left the room should ever notice this. */
const ASLEEP_MS = 180_000;
/** How long the others wait for a phone that lost its connection. After that, its cards are out of the level. */
const AWAY_MS = 45_000;
/** Virtual players count this long for each number between the pile and their card. */
const BOT_PACE_MS = 650;

const levelsFor = (players: number) => (players <= 2 ? 10 : players === 3 ? 8 : 6);
const livesFor = (players: number) => Math.min(MAX_LIVES, Math.max(2, players));
const REWARDS: Record<number, 'life' | 'focus'> = { 2: 'focus', 3: 'life', 5: 'focus', 6: 'life', 8: 'focus', 9: 'life' };

type Phase = 'intro' | 'ready' | 'play' | 'clear' | 'final';

export class CountGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private stage: CountStage = 'play';
  private level = 0;
  private attempt = 0;
  private lives: number;
  private focus = 1;
  private hands = new Map<Player, number[]>();
  private top?: { card: number; by?: Player };
  private gone: { player: Player; card: number }[] = [];
  private ready = new Set<Player>();
  private raised = new Set<Player>();
  private reward?: 'life' | 'focus';
  private won = false;
  private away = new Step(this.ctx.clock);
  private movedAt = 0;

  constructor(ctx: GameContext, private deck: () => number[] = () => shuffle(Array.from({ length: HIGHEST }, (_, i) => i + 1))) {
    super(ctx);
    this.lives = livesFor(ctx.players.length);
  }

  private get levels() {
    return levelsFor(this.ctx.players.length);
  }

  private hand = (player: Player) => this.hands.get(player) ?? [];
  private get holders() {
    return this.ctx.players.filter((p) => this.hand(p).length);
  }
  private get present() {
    return this.ctx.players.filter((p) => p.connected);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('countIntro');
    this.step.hold(() => this.deal());
  }

  /** Juniors get fewer cards in the higher levels. */
  private size(player: Player) {
    return this.level - (player.junior ? (this.level >= 7 ? 2 : this.level >= 3 ? 1 : 0) : 0);
  }

  private deal(level = this.level + 1) {
    this.level = level;
    this.phase = 'ready';
    this.stage = 'play';
    this.top = undefined;
    this.gone = [];
    this.reward = undefined;
    this.ready.clear();
    this.raised.clear();
    this.hands.clear();
    const deck = this.deck();
    for (const p of this.present.length ? this.present : this.ctx.players) {
      this.hands.set(p, deck.splice(0, this.size(p)).sort((a, b) => a - b));
    }
    this.ctx.music('none');
    this.ctx.sfx('card');
    const spoken = this.ctx.say(level === this.levels ? 'countLast' : 'countReady');
    this.collect(READY_MS + spoken, () => this.play(), false);
  }

  /** From here on, nobody speaks, and that includes Norbert. */
  private play() {
    this.phase = 'play';
    this.ctx.music('calm');
    this.ctx.sfx('ding');
    this.resume();
  }

  private resume() {
    this.stage = 'play';
    this.gone = [];
    this.moved();
  }

  /** Something happened in the level: it may be over, or stuck because of a missing phone. */
  private moved() {
    this.movedAt = this.ctx.clock.now();
    if (!this.holders.length) {
      this.levelDone();
      return;
    }
    this.step.after(ASLEEP_MS, () => this.fallAsleep());
    this.checkAway();
    this.ctx.push();
  }

  private checkAway() {
    if (this.phase !== 'play' || (this.stage !== 'play' && this.stage !== 'paused')) return;
    const missing = this.holders.some((p) => !p.connected);
    if (missing === (this.stage === 'paused')) return;
    this.stage = missing ? 'paused' : 'play';
    if (missing) this.waitForAway();
    else {
      this.away.cancel();
      this.movedAt = this.ctx.clock.now();
    }
  }

  private waitForAway() {
    this.away.after(AWAY_MS, () => {
      // With everybody gone, there's no hurry.
      if (!this.present.length) {
        this.waitForAway();
        return;
      }
      for (const p of this.holders) if (!p.connected) this.hands.delete(p);
      this.resume();
    });
  }

  private putDown(player: Player, card: number) {
    if (this.stage !== 'play' || this.hand(player)[0] !== card) return;
    this.hand(player).shift();
    this.top = { card, by: player };
    this.ctx.sfx('card');
    const lower = this.ctx.players.flatMap((p) => this.hand(p).filter((c) => c < card).map((c) => ({ player: p, card: c })));
    if (!lower.length) {
      this.moved();
      return;
    }
    this.discard(lower);
    this.loseLife(() => this.ctx.say('countTooSoon', nameOf(player)));
  }

  private discard(cards: { player: Player; card: number }[]) {
    this.gone = [...cards].sort((a, b) => a.card - b.card);
    for (const { player, card } of cards) this.hands.set(player, this.hand(player).filter((c) => c !== card));
  }

  private loseLife(comment: () => number) {
    this.stage = 'oops';
    this.away.cancel();
    this.raised.clear();
    this.lives--;
    this.ctx.sfx('damage');
    for (const p of this.ctx.players) this.ctx.buzz(p, 300);
    const pause = Math.max(4000, comment() + 700);
    this.step.after(pause, () => (this.lives > 0 ? this.resume() : this.end(false)));
    this.ctx.push();
  }

  private fallAsleep() {
    const player = this.holders.sort((a, b) => this.hand(a)[0] - this.hand(b)[0])[0];
    const card = this.hand(player)[0];
    this.discard([{ player, card }]);
    this.top = { card };
    this.loseLife(() => this.ctx.say('countBored'));
  }

  private raise(player: Player) {
    if (this.stage !== 'play' || !this.focus) return;
    if (!this.raised.delete(player)) this.raised.add(player);
    this.ctx.sfx('tick');
    this.checkFocus();
    this.ctx.push();
  }

  private checkFocus() {
    if (this.stage !== 'play' || !this.raised.size || !this.present.every((p) => this.raised.has(p))) return;
    this.focus--;
    this.raised.clear();
    this.discard(this.holders.map((player) => ({ player, card: this.hand(player)[0] })));
    this.stage = 'focus';
    this.ctx.sfx('truth');
    this.step.after(FOCUS_MS + this.gone.length * 400, () => this.resume());
  }

  private levelDone() {
    this.away.cancel();
    if (this.level >= this.levels) {
      this.end(true);
      return;
    }
    this.phase = 'clear';
    this.stage = 'play';
    this.reward = REWARDS[this.level];
    if (this.reward === 'life') this.lives = Math.min(MAX_LIVES, this.lives + 1);
    if (this.reward === 'focus') this.focus = Math.min(MAX_FOCUS, this.focus + 1);
    this.ctx.music('none');
    this.ctx.sfx('levelup');
    this.step.after(Math.max(4500, this.ctx.say('countClear') + 1200), () => this.deal());
    this.ctx.push();
  }

  private end(won: boolean) {
    this.stop();
    this.away.cancel();
    this.phase = 'final';
    this.won = won;
    this.ctx.music('none');
    this.ctx.sfx(won ? 'fanfare' : 'timeup');
    this.ctx.say(won ? 'countWin' : 'countLose');
    this.ctx.push();
  }

  protected isDone(player: Player) {
    return this.ready.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'ready' && action === 'ready' && !this.ready.has(player)) {
      this.ready.add(player);
      this.submitted();
    } else if (this.phase === 'play' && action === 'play') this.putDown(player, value as number);
    else if (this.phase === 'play' && action === 'focus') this.raise(player);
    else if (this.phase === 'final' && !this.won && action === 'retry') {
      this.attempt++;
      this.lives = livesFor(this.ctx.players.length);
      this.focus = 1;
      this.deal(this.level);
    }
  }

  presence(player: Player) {
    if (this.phase === 'ready') super.presence(player);
    if (this.phase !== 'play') return;
    if (!player.connected) this.raised.delete(player);
    this.checkFocus();
    this.checkAway();
  }

  autoplay(player: Player) {
    if (this.phase === 'ready') {
      if (Math.random() < 0.4) this.action(player, 'ready', undefined);
      return;
    }
    if (this.phase !== 'play' || this.stage !== 'play') return;
    if (this.raised.size) {
      if (!this.raised.has(player) && Math.random() < 0.5) this.raise(player);
      return;
    }
    const [card] = this.hand(player);
    if (card === undefined) return;
    // They all think at the same moment, once a second, so in most cases the lowest of them goes first.
    const behind = this.holders.some((p) => p.virtual && this.hand(p)[0] < card);
    if (behind && Math.random() < 0.95) return;
    const gap = card - (this.top?.card ?? 0);
    if (this.ctx.clock.now() - this.movedAt >= gap * BOT_PACE_MS) this.putDown(player, card);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const playing = this.phase === 'play' && this.stage === 'play';
    return [
      ...(playing ? [{ id: 'clear', label: 'Clear the level' }, { id: 'hit', label: 'Lose a life' }] : []),
      ...(this.phase === 'ready' || playing ? [{ id: 'last', label: 'Go to the last level' }] : []),
      { id: 'win', label: 'Win the game' },
      { id: 'lose', label: 'Lose the game' },
    ];
  }

  dev(action: string) {
    if (action === 'clear') {
      this.hands.clear();
      this.moved();
    } else if (action === 'hit') this.loseLife(() => this.ctx.say('countTooSoon', nameOf(this.ctx.players[0])));
    else if (action === 'last') {
      this.stop();
      this.away.cancel();
      this.deal(this.levels);
    } else this.end(action === 'win');
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'clear';
  }

  dispose() {
    super.dispose();
    this.away.cancel();
  }

  private scene() {
    return this.phase === 'intro' || this.phase === 'final' ? this.phase : `${this.phase}-${this.level}-${this.attempt}`;
  }

  private common(): CountCommon {
    return {
      level: this.level,
      levels: this.levels,
      lives: this.lives,
      focus: this.focus,
      stage: this.stage,
      away: this.stage === 'paused' ? this.holders.filter((p) => !p.connected).map((p) => p.name) : [],
      won: this.won,
    };
  }

  tvView(): SceneView<CountTv> {
    const ids = (players: Set<Player>) => [...players].map((p) => p.id);
    return {
      scene: this.scene(),
      data: {
        ...this.common(),
        top: this.top && { card: this.top.card, by: this.top.by?.id },
        hands: this.ctx.players.map((p) => ({ id: p.id, cards: this.hand(p).length })),
        gone: this.gone.map(({ player, card }) => ({ id: player.id, card })),
        raised: ids(this.raised),
        ready: ids(this.ready),
        reward: this.reward,
      },
    };
  }

  playerView(player: Player): SceneView<CountPhone> {
    return {
      scene: this.scene(),
      data: {
        ...this.common(),
        cards: this.hand(player),
        top: this.top?.card,
        ready: this.ready.has(player),
        raised: this.raised.has(player),
        othersRaised: [...this.raised].filter((p) => p !== player).length,
      },
    };
  }
}

export const count: GameDefinition = {
  id: 'count',
  name: 'Quiet Countdown',
  tagline: 'Play your numbers in order. No talking.',
  inspiredBy: 'The Mind',
  min: 2,
  max: 6,
  minutes: 10,
  party: 'together',
  tags: ['kids', 'cards'],
  intro: 'countIntro',
  create: (ctx) => new CountGame(ctx),
};
