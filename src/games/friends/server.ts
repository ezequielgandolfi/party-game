import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { shuffle } from '../../server/random.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import { MOVE_KINDS, MOVES, ROLES, TOO_RICH, type FriendsPhase, type FriendsPhone, type FriendsTv, type MoveKind, type Role, type TableView } from './view.ts';

const TURN_MS = 45_000;
const REACT_MS = 15_000;
const LOSE_MS = 25_000;
const SWAP_MS = 35_000;
const GRACE_MS = 6000;
const COPIES = 3;
const START_COINS = 2;

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

interface Seat {
  hand: Role[];
  lost: Role[];
  coins: number;
}

interface Move { kind: MoveKind; by: Player; target?: Player }

class FriendsGame extends TimedGame implements Game {
  private phase: 'intro' | FriendsPhase | 'final' = 'intro';
  private deck: Role[];
  private seats = new Map<Player, Seat>();
  /** The first one out goes first. */
  private out: Player[] = [];
  private active: Player;
  private move?: Move;
  /** Set once somebody doubted the move and was wrong. */
  private proven = false;
  private block?: { by: Player; role: Role };
  private doubt?: { by: Player; against: Player; role: Role; honest: boolean };
  private accepted = new Set<Player>();
  private loser?: Player;
  private afterLoss?: () => void;
  private keep = 0;
  private podium?: Podium;
  private grace = new Step(this.ctx.clock);

  constructor(ctx: GameContext) {
    super(ctx);
    this.deck = shuffle(ROLES.flatMap((role) => Array<Role>(COPIES).fill(role)));
    for (const p of ctx.players) this.seats.set(p, { hand: this.deck.splice(0, 2), lost: [], coins: START_COINS });
    this.active = pick(ctx.players);
  }

  private seat = (player: Player) => this.seats.get(player)!;

  private get playing() {
    return this.ctx.players.filter((p) => !this.out.includes(p));
  }

  private rivals = (player: Player) => this.playing.filter((p) => p !== player);

  private after(player: Player) {
    const { players } = this.ctx;
    const at = players.indexOf(player);
    return [...players.slice(at + 1), ...players.slice(0, at + 1)].find((p) => !this.out.includes(p))!;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('friendsIntro');
    this.step.hold(() => this.startTurn(this.active));
  }

  /** One player has to do something, and it's done for them if they don't. */
  private waitFor(player: Player, ms: number, otherwise: () => void) {
    this.ctx.buzz(player, 200);
    this.collect(ms + this.ctx.talking(), otherwise);
    if (!player.connected) this.grace.after(GRACE_MS, () => this.step.fire());
  }

  private startTurn(player: Player) {
    this.stop();
    this.active = player;
    this.move = undefined;
    this.block = undefined;
    this.doubt = undefined;
    this.loser = undefined;
    this.proven = false;
    this.phase = 'turn';
    this.ctx.music('calm');
    this.waitFor(player, TURN_MS, () => {
      const kind = this.allowed(player).includes('exile') && this.seat(player).coins >= TOO_RICH ? 'exile' : 'work';
      this.choose(kind, kind === 'exile' ? pick(this.rivals(player)) : undefined);
    });
  }

  private nextTurn = () => this.startTurn(this.after(this.active));

  private allowed(player: Player) {
    const { coins } = this.seat(player);
    return coins >= TOO_RICH ? (['exile'] as MoveKind[]) : MOVE_KINDS.filter((kind) => MOVES[kind].cost <= coins);
  }

  private choose(kind: MoveKind, target?: Player) {
    this.stop();
    const { role, cost, blockers } = MOVES[kind];
    this.seat(this.active).coins -= cost;
    this.move = { kind, by: this.active, target };
    this.ctx.sfx('card');
    if (!role && !blockers.length) {
      this.perform();
      return;
    }
    if (role && !this.ctx.talking()) this.ctx.say('friendsClaim');
    this.react();
  }

  private react() {
    this.phase = 'react';
    this.accepted.clear();
    this.ctx.music('tense');
    if (this.move!.target) this.ctx.buzz(this.move!.target, 300);
    this.collect(REACT_MS + this.ctx.talking(), () => this.perform(), false);
    this.advance();
  }

  private canDoubt(player: Player) {
    if (this.out.includes(player)) return false;
    if (this.phase === 'block') return player !== this.block!.by;
    return this.phase === 'react' && !this.proven && !!MOVES[this.move!.kind].role && player !== this.move!.by;
  }

  private canBlock(player: Player): Role[] {
    if (this.phase !== 'react' || this.out.includes(player)) return [];
    const { kind, by, target } = this.move!;
    return player !== by && (!target || target === player) ? MOVES[kind].blockers : [];
  }

  private startBlock(player: Player, role: Role) {
    this.stop();
    this.block = { by: player, role };
    this.phase = 'block';
    this.accepted.clear();
    this.ctx.sfx('door');
    if (!this.ctx.talking()) this.ctx.say('friendsBlock');
    this.collect(REACT_MS + this.ctx.talking(), () => this.show(this.nextTurn), false);
    this.advance();
  }

  private startDoubt(player: Player) {
    this.stop();
    const { block, move } = this;
    const against = block?.by ?? move!.by;
    const role = block?.role ?? MOVES[move!.kind].role!;
    const { hand } = this.seat(against);
    const honest = hand.includes(role);
    this.doubt = { by: player, against, role, honest };
    this.phase = 'doubt';
    this.ctx.music('none');
    this.ctx.sfx(honest ? 'truth' : 'alarm');
    if (honest) {
      hand.splice(hand.indexOf(role), 1);
      this.deck = shuffle([...this.deck, role]);
      hand.push(this.deck.pop()!);
    } else if (!block) this.seat(against).coins += MOVES[move!.kind].cost;
    const spoken = this.ctx.say(honest ? 'friendsHonest' : 'friendsLiar', nameOf(honest ? player : against));
    this.step.after(Math.max(4000, spoken + 800), () => this.lose(honest ? player : against, () => {
      this.doubt = undefined;
      if (block) {
        if (honest) this.nextTurn();
        else {
          this.block = undefined;
          this.perform();
        }
      } else if (!honest) this.nextTurn();
      else {
        this.proven = true;
        const { target } = move!;
        if (target && !this.out.includes(target) && MOVES[move!.kind].blockers.length) this.react();
        else this.perform();
      }
    }));
    this.ctx.push();
  }

  private lose(player: Player, next: () => void) {
    this.stop();
    this.loser = player;
    this.afterLoss = next;
    const { hand } = this.seat(player);
    if (hand.length < 2) {
      this.drop(player, hand[0]);
      return;
    }
    this.phase = 'lose';
    this.waitFor(player, LOSE_MS, () => this.drop(player, pick(hand)));
  }

  private drop(player: Player, role: Role) {
    this.stop();
    const seat = this.seat(player);
    seat.hand.splice(seat.hand.indexOf(role), 1);
    seat.lost.push(role);
    this.ctx.sfx('damage');
    const next = this.afterLoss!;
    this.afterLoss = undefined;
    if (!seat.hand.length) {
      seat.coins = 0;
      this.out.push(player);
      if (this.playing.length === 1) {
        this.showFinal();
        return;
      }
      this.ctx.say('friendsOut', nameOf(player));
    } else if (!this.ctx.talking()) this.ctx.say('friendsLost');
    this.show(() => {
      this.loser = undefined;
      next();
    });
  }

  /** Leaves the result on the screen for a moment. */
  private show(next: () => void) {
    this.stop();
    this.phase = 'result';
    this.step.after(Math.max(2400, this.ctx.talking() + 400), next);
    this.ctx.push();
  }

  private perform() {
    this.stop();
    const { kind, by, target } = this.move!;
    if (target && this.out.includes(target)) {
      this.nextTurn();
      return;
    }
    const seat = this.seat(by);
    if (kind === 'scandal' || kind === 'exile') {
      this.ctx.sfx('fall');
      if (kind === 'exile') this.ctx.say('friendsExile');
      this.lose(target!, this.nextTurn);
      return;
    }
    if (kind === 'swap') {
      this.phase = 'swap';
      this.keep = seat.hand.length;
      seat.hand.push(...this.deck.splice(0, 2));
      this.waitFor(by, SWAP_MS, () => this.finishSwap([...seat.hand.keys()].slice(0, this.keep)));
      return;
    }
    if (kind === 'steal') {
      const taken = Math.min(2, this.seat(target!).coins);
      this.seat(target!).coins -= taken;
      seat.coins += taken;
    } else seat.coins += { work: 1, gift: 2, tax: 3 }[kind];
    this.ctx.sfx('coin');
    this.show(this.nextTurn);
  }

  private finishSwap(kept: number[]) {
    const seat = this.seat(this.active);
    this.deck = shuffle([...this.deck, ...seat.hand.filter((_, i) => !kept.includes(i))]);
    seat.hand = seat.hand.filter((_, i) => kept.includes(i));
    this.ctx.sfx('card');
    this.show(this.nextTurn);
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const strength = (p: Player) => this.seat(p).hand.length * 100 + this.seat(p).coins;
    const order = [...this.playing.sort((a, b) => strength(b) - strength(a)), ...[...this.out].reverse()];
    this.podium = new Podium(order.map((player, i) => ({ player, place: i + 1 })));
    this.podium.start(this.ctx, this.step, 'friendsWinner', 'friendsLoser');
  }

  /** Who the game waits for, when it's only one player. */
  private get awaited() {
    if (this.phase === 'turn' || this.phase === 'swap') return this.active;
    return this.phase === 'lose' ? this.loser : undefined;
  }

  protected isDone(player: Player) {
    if (this.phase === 'react' || this.phase === 'block') {
      return this.accepted.has(player) || (!this.canDoubt(player) && !this.canBlock(player).length);
    }
    return player !== this.awaited;
  }

  protected stop() {
    super.stop();
    this.grace.cancel();
  }

  presence(player: Player) {
    if (!this.awaited) {
      if (this.timer()) super.presence(player);
      return;
    }
    if (player !== this.awaited || !this.timer()) return;
    if (player.connected) this.grace.cancel();
    else this.grace.after(GRACE_MS, () => this.step.fire());
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.timer()) return;
    if (this.phase === 'react' || this.phase === 'block') {
      if (action === 'accept' && !this.isDone(player)) {
        this.accepted.add(player);
        this.ctx.push();
        this.advance();
      }
      if (action === 'doubt' && this.canDoubt(player)) this.startDoubt(player);
      if (action === 'block' && this.canBlock(player).includes(value as Role)) this.startBlock(player, value as Role);
      return;
    }
    if (player !== this.awaited) return;
    if (this.phase === 'turn' && action === 'move' && value && typeof value === 'object') {
      const { kind, target } = value as { kind: MoveKind; target?: string };
      if (!this.allowed(player).includes(kind)) return;
      const other = this.rivals(player).find((p) => p.id === target);
      if (MOVES[kind].target && !other) return;
      this.choose(kind, MOVES[kind].target ? other : undefined);
    }
    if (this.phase === 'lose' && action === 'drop' && this.seat(player).hand.includes(value as Role)) this.drop(player, value as Role);
    if (this.phase === 'swap' && action === 'keep' && Array.isArray(value)) {
      const kept = [...new Set(value)].filter((i) => Number.isInteger(i) && i >= 0 && i < this.seat(player).hand.length);
      if (kept.length === this.keep) this.finishSwap(kept);
    }
  }

  autoplay(player: Player) {
    if (Math.random() > 0.4 || this.phase === 'final' || this.out.includes(player) || !this.timer() || this.isDone(player)) return;
    const { hand } = this.seat(player);
    if (this.phase === 'react' || this.phase === 'block') {
      const block = this.canBlock(player).find((role) => hand.includes(role) || Math.random() < 0.15);
      if (block) this.action(player, 'block', block);
      else this.action(player, this.canDoubt(player) && Math.random() < 0.12 ? 'doubt' : 'accept', undefined);
    } else if (this.phase === 'turn') {
      const allowed = this.allowed(player);
      const honest = allowed.filter((kind) => hand.includes(MOVES[kind].role!));
      const kind = allowed.includes('exile') ? 'exile' : honest.length && Math.random() < 0.7 ? pick(honest) : pick(allowed);
      this.action(player, 'move', { kind, target: pick(this.rivals(player)).id });
    } else if (this.phase === 'lose') this.action(player, 'drop', pick(hand));
    else this.action(player, 'keep', shuffle([...hand.keys()]).slice(0, this.keep));
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const turn = this.phase === 'turn';
    return [
      ...(turn ? [{ id: 'rich', label: 'Everybody gets 5 coins' }, { id: 'turn', label: 'Takes the turn', player: true }] : []),
      ...(turn && this.playing.length > 2 ? [{ id: 'out', label: 'Is out', player: true }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'rich') {
      for (const p of this.playing) this.seat(p).coins += 5;
      this.ctx.push();
      return;
    }
    if (!player || (action !== 'game' && this.out.includes(player))) return;
    if (action === 'turn') this.startTurn(player);
    else if (action === 'out') {
      const seat = this.seat(player);
      this.seats.set(player, { hand: [], lost: [...seat.lost, ...seat.hand], coins: 0 });
      this.out.push(player);
      this.startTurn(this.after(player));
    } else {
      this.out = [...this.out, ...this.rivals(player)].filter((p) => p !== player);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private table(): TableView {
    const { move, block, doubt } = this;
    return {
      phase: this.phase as FriendsPhase,
      turn: this.active.id,
      move: move && { kind: move.kind, by: move.by.id, target: move.target?.id },
      block: block && { by: block.by.id, role: block.role },
      doubt: doubt && { ...doubt, by: doubt.by.id, against: doubt.against.id },
      loser: this.loser?.id,
    };
  }

  tvView(): SceneView<FriendsTv | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    const reacting = this.phase === 'react' || this.phase === 'block';
    return {
      scene: 'table',
      timer: this.timer(),
      data: {
        ...this.table(),
        seats: this.ctx.players.map((p) => {
          const { hand, lost, coins } = this.seat(p);
          const swapping = this.phase === 'swap' && p === this.active;
          return { id: p.id, coins, friends: swapping ? this.keep : hand.length, lost, accepts: reacting && this.accepted.has(p) };
        }),
      } satisfies FriendsTv,
    };
  }

  playerView(player: Player): SceneView<FriendsPhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    const { hand, coins } = this.seat(player);
    const mine = this.phase === 'turn' && player === this.active;
    return {
      scene: 'table',
      timer: this.timer(),
      data: {
        ...this.table(),
        hand,
        coins,
        others: this.rivals(player).map((p) => ({ id: p.id, coins: this.seat(p).coins, friends: Math.min(2, this.seat(p).hand.length) })),
        moves: mine ? this.allowed(player) : [],
        canDoubt: !!this.timer() && this.canDoubt(player),
        canBlock: this.timer() ? this.canBlock(player) : [],
        accepted: this.accepted.has(player),
        keep: this.keep,
      } satisfies FriendsPhone,
    };
  }
}

export const friends: GameDefinition = {
  id: 'friends',
  name: 'Friends in High Places',
  tagline: 'You know a banker. Or so you say.',
  inspiredBy: 'Coup',
  min: 3,
  max: 6,
  minutes: 10,
  party: 'rivals',
  tags: ['lies', 'cards', 'roles', 'money'],
  intro: 'friendsIntro',
  create: (ctx) => new FriendsGame(ctx),
};
