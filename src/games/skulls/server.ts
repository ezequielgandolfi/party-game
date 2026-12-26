import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import { WINS, type Disc, type SkullsPhase, type SkullsPhone, type SkullsTv } from './view.ts';

const PLACE_MS = 30_000;
const TURN_MS = 40_000;
const FLIP_MS = 25_000;
const GRACE_MS = 6000;

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

interface Seat {
  hand: Disc[];
  mat: Disc[];
  /** How many of the mat are face up, from the top. */
  up: number;
  wins: number;
  lost?: Disc;
}

class SkullsGame extends TimedGame implements Game {
  private phase: 'intro' | SkullsPhase | 'final' = 'intro';
  private seats = new Map<Player, Seat>();
  /** The first one out goes first. */
  private out: Player[] = [];
  private round = 0;
  private active: Player;
  private bid?: { count: number; by: Player };
  private bids = new Map<Player, number>();
  private passed = new Set<Player>();
  private trap?: Player;
  private podium?: Podium;
  private grace = new Step(this.ctx.clock);

  constructor(ctx: GameContext) {
    super(ctx);
    for (const p of ctx.players) this.seats.set(p, { hand: ['flower', 'flower', 'flower', 'skull'], mat: [], up: 0, wins: 0 });
    this.active = pick(ctx.players);
  }

  private seat = (player: Player) => this.seats.get(player)!;

  private get playing() {
    return this.ctx.players.filter((p) => !this.out.includes(p));
  }

  private get total() {
    return this.playing.reduce((sum, p) => sum + this.seat(p).mat.length, 0);
  }

  private get flipped() {
    return this.playing.reduce((sum, p) => sum + this.seat(p).up, 0);
  }

  private after(player: Player, can: (p: Player) => boolean = () => true) {
    const { players } = this.ctx;
    const at = players.indexOf(player);
    return [...players.slice(at + 1), ...players.slice(0, at + 1)].find((p) => !this.out.includes(p) && can(p))!;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('skullsIntro');
    this.step.hold(() => this.nextRound(this.active));
  }

  private nextRound(starter: Player) {
    this.round++;
    this.active = starter;
    this.bid = undefined;
    this.trap = undefined;
    this.bids.clear();
    this.passed.clear();
    for (const seat of this.seats.values()) {
      seat.hand = [...seat.hand, ...seat.mat].sort();
      seat.mat = [];
      seat.up = 0;
      seat.lost = undefined;
    }
    this.phase = 'place';
    this.ctx.music('tense');
    this.ctx.sfx('card');
    this.collect(PLACE_MS + this.ctx.say('skullsRound'), () => {
      for (const p of this.playing) if (!this.seat(p).mat.length) this.lay(p, pick(this.seat(p).hand));
      this.startTurn(starter);
    });
  }

  private lay(player: Player, disc: Disc) {
    const { hand, mat } = this.seat(player);
    const at = hand.indexOf(disc);
    if (at < 0) return false;
    hand.splice(at, 1);
    mat.push(disc);
    return true;
  }

  private waitFor(player: Player, ms: number, otherwise: () => void) {
    this.active = player;
    this.ctx.buzz(player, 200);
    this.collect(ms + this.ctx.talking(), otherwise);
    if (!player.connected) this.grace.after(GRACE_MS, otherwise);
  }

  private startTurn(player: Player) {
    this.phase = 'turn';
    this.waitFor(player, TURN_MS, () => this.playFor(player));
  }

  private playFor(player: Player) {
    this.stop();
    if (this.bid) this.pass(player);
    else if (this.seat(player).hand.length) this.add(player, pick(this.seat(player).hand));
    else this.raise(player, 1);
  }

  private add(player: Player, disc: Disc) {
    if (!this.lay(player, disc)) return;
    this.stop();
    this.ctx.sfx('card');
    this.startTurn(this.after(player));
  }

  private raise(player: Player, count: number) {
    this.stop();
    const opening = !this.bid;
    this.bid = { count, by: player };
    this.bids.set(player, count);
    this.ctx.sfx('submit');
    if (count === this.total) {
      this.startFlipping();
      return;
    }
    if (opening) this.ctx.say('skullsOpen', nameOf(player));
    else if (count > this.total / 2 && !this.ctx.talking()) this.ctx.say('skullsBold');
    this.nextBidder(player);
  }

  private pass(player: Player) {
    this.stop();
    this.passed.add(player);
    this.ctx.sfx('whoosh');
    this.nextBidder(player);
  }

  private nextBidder(player: Player) {
    const next = this.after(player, (p) => !this.passed.has(p));
    if (next === this.bid!.by) this.startFlipping();
    else this.startTurn(next);
  }

  private startFlipping() {
    this.phase = 'flip';
    const { by } = this.bid!;
    this.active = by;
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(1500, this.ctx.say('skullsFlip', nameOf(by)) + 300), () => this.flipNext());
    this.ctx.push();
  }

  /** The bidder's own discs go first, on their own. The others are a choice. */
  private flipNext() {
    this.stop();
    const { by, count } = this.bid!;
    const own = this.seat(by);
    if (this.flipped === count) this.succeed();
    else if (own.up < own.mat.length) this.flip(by);
    else {
      this.waitFor(by, FLIP_MS, () => {
        this.stop();
        this.flip(pick(this.targets));
      });
    }
  }

  private get targets() {
    return this.playing.filter((p) => p !== this.bid?.by && this.seat(p).up < this.seat(p).mat.length);
  }

  private flip(owner: Player) {
    const seat = this.seat(owner);
    seat.up++;
    if (seat.mat[seat.mat.length - seat.up] === 'skull') {
      this.fail(owner);
      return;
    }
    this.ctx.sfx('coin');
    this.step.after(900, () => this.flipNext());
    this.ctx.push();
  }

  private succeed() {
    this.phase = 'success';
    const { by } = this.bid!;
    const seat = this.seat(by);
    seat.wins++;
    this.ctx.sfx('fanfare');
    const spoken = this.ctx.say('skullsSuccess', nameOf(by));
    this.step.after(Math.max(4000, spoken + 1000), () => {
      if (seat.wins >= WINS) this.showFinal(by);
      else this.nextRound(by);
    });
    this.ctx.push();
  }

  private fail(owner: Player) {
    this.phase = 'fail';
    this.trap = owner;
    const { by } = this.bid!;
    this.ctx.sfx('boom');
    this.ctx.buzz(by, 500);
    const spoken = owner === by ? this.ctx.say('skullsOwn', nameOf(by)) : this.ctx.say('skullsTrap', nameOf(owner));
    this.step.after(Math.max(3500, spoken + 800), () => this.loseDisc(by, owner));
    this.ctx.push();
  }

  private loseDisc(player: Player, owner: Player) {
    const seat = this.seat(player);
    seat.hand = [...seat.hand, ...seat.mat].sort();
    seat.mat = [];
    seat.up = 0;
    if (owner === player && seat.hand.length > 1) {
      this.phase = 'lose';
      this.waitFor(player, FLIP_MS, () => this.drop(player, pick(seat.hand)));
    } else this.drop(player, pick(seat.hand));
  }

  private drop(player: Player, disc: Disc) {
    this.stop();
    const { hand } = this.seat(player);
    hand.splice(hand.indexOf(disc), 1);
    this.ctx.sfx('damage');
    let starter = player;
    if (!hand.length) {
      this.out.push(player);
      if (this.playing.length === 1) {
        this.showFinal(this.playing[0]);
        return;
      }
      this.ctx.say('skullsOut', nameOf(player));
      starter = this.trap && this.trap !== player ? this.trap : this.after(player);
    }
    this.nextRound(starter);
    this.seat(player).lost = disc;
    this.ctx.push();
  }

  private showFinal(winner: Player) {
    this.stop();
    this.phase = 'final';
    const strength = (p: Player) => this.seat(p).wins * 10 + this.seat(p).hand.length + this.seat(p).mat.length;
    const others = this.playing.filter((p) => p !== winner).sort((a, b) => strength(b) - strength(a));
    const order = [winner, ...others, ...[...this.out].reverse().filter((p) => p !== winner)];
    this.podium = new Podium(order.map((player, i) => ({ player, place: i + 1, note: this.seat(player).wins ? `${this.seat(player).wins} won` : undefined })));
    this.podium.start(this.ctx, this.step, 'skullsWinner', 'skullsLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'place') return this.out.includes(player) || this.seat(player).mat.length > 0;
    return player !== this.active;
  }

  protected stop() {
    super.stop();
    this.grace.cancel();
  }

  action(player: Player, action: string, value: unknown) {
    const isDisc = value === 'flower' || value === 'skull';
    if (this.phase === 'place') {
      if (action === 'lay' && isDisc && !this.isDone(player) && this.lay(player, value)) this.submitted();
      return;
    }
    if (player !== this.active || !this.timer()) return;
    if (this.phase === 'turn') {
      if (action === 'lay' && isDisc && !this.bid) this.add(player, value);
      if (action === 'pass' && this.bid) this.pass(player);
      if (action === 'bid' && Number.isInteger(value) && (value as number) > (this.bid?.count ?? 0) && (value as number) <= this.total) this.raise(player, value as number);
    }
    if (this.phase === 'flip' && action === 'flip') {
      const target = this.targets.find((p) => p.id === value);
      if (!target) return;
      this.stop();
      this.flip(target);
    }
    if (this.phase === 'lose' && action === 'drop' && isDisc && this.seat(player).hand.includes(value)) this.drop(player, value);
  }

  presence(player: Player) {
    if (this.phase === 'place') {
      super.presence(player);
      return;
    }
    if (player !== this.active || !this.timer()) return;
    if (player.connected) this.grace.cancel();
    else this.grace.after(GRACE_MS, () => this.step.fire());
  }

  autoplay(player: Player) {
    if (Math.random() > 0.4 || this.out.includes(player) || (this.phase !== 'intro' && this.isDone(player))) return;
    const { hand, mat } = this.seat(player);
    const any = () => (Math.random() < 0.35 && hand.includes('skull') ? 'skull' : hand[0]);
    if (this.phase === 'place') this.action(player, 'lay', any());
    else if (this.phase === 'flip') this.action(player, 'flip', pick(this.targets)?.id);
    else if (this.phase === 'lose') this.action(player, 'drop', hand[0]);
    else if (this.phase === 'turn') {
      const next = (this.bid?.count ?? 0) + 1;
      const safe = mat.includes('skull') ? Math.ceil(this.total / 3) : mat.length + Math.floor((this.total - mat.length) / 2);
      if (!this.bid && hand.length && Math.random() < 0.6) this.action(player, 'lay', any());
      else if (next <= safe || !this.bid) this.action(player, 'bid', next);
      else this.action(player, 'pass', undefined);
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const bidding = this.phase === 'turn';
    return [
      ...(bidding ? [{ id: 'all', label: 'Bids everything', player: true }] : []),
      ...(bidding && this.playing.length > 2 ? [{ id: 'out', label: 'Is out', player: true }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!player || (action !== 'game' && this.out.includes(player))) return;
    this.stop();
    if (action === 'all') this.raise(player, this.total);
    else if (action === 'out') {
      this.seats.set(player, { hand: [], mat: [], up: 0, wins: 0 });
      this.out.push(player);
      this.nextRound(this.after(player));
    } else {
      this.out = this.out.filter((p) => p !== player);
      this.seat(player).wins = WINS;
      this.showFinal(player);
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private scene() {
    return this.phase === 'intro' || this.phase === 'final' ? this.phase : `table-${this.round}`;
  }

  private shared() {
    const waiting = this.phase === 'turn' || this.phase === 'flip' || this.phase === 'lose';
    return {
      phase: this.phase as SkullsPhase,
      round: this.round,
      total: this.total,
      turn: waiting ? this.active.id : undefined,
      bid: this.bid && { count: this.bid.count, by: this.bid.by.id },
      flipped: this.flipped,
      trap: this.trap?.id,
    };
  }

  tvView(): SceneView<SkullsTv | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.shared(),
        seats: this.ctx.players.map((p) => {
          const { hand, mat, up, wins } = this.seat(p);
          return {
            id: p.id, mat: mat.map((disc, i) => (i >= mat.length - up ? disc : 'down')), hand: hand.length, wins,
            bid: this.bids.get(p), passed: this.passed.has(p), out: this.out.includes(p), ready: this.phase === 'place' && this.isDone(p),
          };
        }),
      } satisfies SkullsTv,
    };
  }

  playerView(player: Player): SceneView<SkullsPhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    const { hand, mat, wins, lost } = this.seat(player);
    const flipping = this.phase === 'flip' && this.active === player && !!this.timer();
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        ...this.shared(),
        hand, mat, wins, lost,
        out: this.out.includes(player),
        passed: this.passed.has(player),
        targets: flipping ? this.targets.map((p) => ({ id: p.id, left: this.seat(p).mat.length - this.seat(p).up })) : [],
      } satisfies SkullsPhone,
    };
  }
}

export const skulls: GameDefinition = {
  id: 'skulls',
  name: 'Skulls',
  tagline: 'Flowers, skulls, and very straight faces.',
  inspiredBy: 'Skull',
  min: 3,
  max: 6,
  minutes: 10,
  party: 'rivals',
  tags: ['lies', 'risk', 'cards'],
  intro: 'skullsIntro',
  create: (ctx) => new SkullsGame(ctx),
};
