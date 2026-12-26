import type { LineKey } from '../../narration/lines.ts';
import type { GameContext, GameDefinition, Game, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TurnGame } from '../../server/turns.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import { CARDS, MONSTERS, cardOf, type MonsterId, type Perk, type PowerCard, type Trick } from './content.ts';
import {
  CLAW, COIN, DEPOSIT, DICE, ENTER_POINTS, FACES, GROGGY_DICE, HEAD_START, HEALTH, HEART, MANY, RENT, REWARD, ROLLS, SWEEP, WAKE_HEALTH, goalFor,
  type Change, type EventKind, type EventView, type Fling, type PickPhone, type PickTv, type RentPhase, type RentPhone, type RentTv, type Tally,
} from './view.ts';

const PICK_MS = 30_000;
const DICE_MS = 28_000;
const LEAVE_MS = 8000;
const SHOP_MS = 20_000;
/** Somebody without a phone doesn't keep the others waiting. */
const GONE_MS = 3000;
/** The dice tumble for this long on the screens. */
const TUMBLE_MS = 900;
const FLING_MS = 500;
const CROWD_MS = 6000;
/** This many points before the end, everybody gets nervous. */
const CLOSE = 5;

interface Tenant {
  monster: MonsterId;
  points: number;
  health: number;
  coins: number;
  cards: string[];
  place?: number;
  out: boolean;
  groggy: boolean;
}

interface Die {
  face: number;
  kept: boolean;
}

/** Returns how long to look at it, or nothing if it goes on by itself. */
type Beat = () => number | void;

class RentGame extends TurnGame implements Game {
  private phase: 'intro' | 'pick' | RentPhase | 'final' = 'intro';
  private chosen = new Map<Player, MonsterId>();
  private tenants = new Map<Player, Tenant>();
  private turn: Player;
  private beats: Beat[] = [];
  private dice: Die[] = [];
  private rolled = 0;
  private throws = 0;
  private moved: number[] = [];
  private landsAt = 0;
  private event?: EventView;
  private events = 0;
  private asked: Player[] = [];
  private answers = new Map<Player, 'leave' | 'stay'>();
  private deck: PowerCard[] = [];
  private shop: PowerCard[] = [];
  private ruin = 0;
  private again = false;
  private close = false;
  private podium?: Podium;
  private flung = new Map<Player, { at: number; tomatoes: number }>();
  private crowdAt = 0;

  constructor(ctx: GameContext) {
    super(ctx);
    this.turn = pick(ctx.players);
    this.shop = Array.from({ length: 3 }, () => this.deal());
  }

  private of = (player: Player) => this.tenants.get(player)!;
  private perk = (player: Player, perk: Perk) => this.of(player).cards.reduce((sum, id) => sum + (cardOf(id).keep?.[perk] ?? 0), 0);
  private full = (player: Player) => HEALTH + this.perk(player, 'health');
  private others = (player: Player) => this.ctx.players.filter((p) => p !== player);
  private rolls = (player: Player) => ROLLS + this.perk(player, 'rolls');
  private price = (player: Player, card: PowerCard) => Math.max(1, card.cost - this.perk(player, 'discount'));

  private get many() {
    return this.ctx.players.length >= MANY;
  }

  private get places() {
    return this.many ? 2 : 1;
  }

  private get goal() {
    return goalFor(this.ctx.players.length);
  }

  private at(place: number) {
    return this.ctx.players.find((p) => this.tenants.get(p)?.place === place);
  }

  private get freePlace() {
    return Array.from({ length: this.places }, (_, i) => i).find((i) => !this.at(i));
  }

  private deal() {
    if (!this.deck.length) {
      const inUse = [...this.shop.map((c) => c.id), ...[...this.tenants.values()].flatMap((t) => t.cards)];
      this.deck = shuffle(CARDS.filter((c) => !inUse.includes(c.id)));
    }
    return this.deck.pop()!;
  }

  private chat(line: LineKey, player?: Player) {
    if (this.ctx.talking()) return;
    if (player) this.ctx.say(line, nameOf(player));
    else this.ctx.say(line);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('rentIntro');
    this.step.hold(() => this.openPick());
  }

  private openPick() {
    this.phase = 'pick';
    this.ctx.music('race');
    this.ctx.say('rentPick');
    this.collect(PICK_MS, () => this.moveIn(), false);
  }

  /** Monsters for whoever did not choose, and the game begins. */
  private moveIn() {
    this.stop();
    const free = shuffle(MONSTERS.map((m) => m.id).filter((id) => ![...this.chosen.values()].includes(id)));
    for (const p of this.ctx.players) {
      const monster = this.chosen.get(p) ?? free.pop()!;
      this.tenants.set(p, { monster, points: this.many ? HEAD_START : 0, health: HEALTH, coins: 0, cards: [], out: false, groggy: false });
    }
    this.ctx.sfx('stomp');
    this.startTurn(this.turn);
  }

  /** Shows the next thing that happens, until somebody has to decide. */
  private go(): void {
    const rich = [this.turn, ...this.others(this.turn)].filter((p) => this.of(p).points >= this.goal);
    if (rich.length) {
      this.win(rich.sort((a, b) => this.of(b).points - this.of(a).points)[0]);
      return;
    }
    const ms = this.beats.shift()!();
    if (ms) this.step.after(ms, () => this.go());
    else if (ms === 0) {
      this.go();
      return;
    }
    this.ctx.push();
  }

  private beat(kind: EventKind, ms: number, apply?: () => void, more: Partial<EventView> = {}) {
    const before = this.ctx.players.map((p) => ({ ...this.of(p) }));
    apply?.();
    const changes: Record<string, Change> = {};
    this.ctx.players.forEach((p, i) => {
      const now = this.of(p);
      const change: Change = {};
      for (const key of ['points', 'health', 'coins'] as const) if (now[key] !== before[i][key]) change[key] = now[key] - before[i][key];
      if (Object.keys(change).length) changes[p.id] = change;
    });
    this.phase = 'event';
    this.event = { n: ++this.events, kind, by: this.turn.id, changes, ...more };
    return ms;
  }

  private decide(player: Player, ms: number, otherwise: () => void) {
    this.collect(player.connected ? ms : GONE_MS, otherwise, false);
    this.active = player;
    this.ctx.buzz(player, 200);
  }

  private startTurn(player: Player) {
    this.turn = player;
    this.again = false;
    this.dice = [];
    this.moved = [];
    this.rolled = 0;
    this.beats = [() => this.wake(), () => this.income(), () => this.openDice()];
    this.go();
  }

  private wake() {
    const tenant = this.of(this.turn);
    if (!tenant.out) return 0;
    this.ctx.sfx('levelup');
    this.chat('rentWake', this.turn);
    return this.beat('wake', 2200, () => {
      const rested = this.perk(this.turn, 'alarm') > 0;
      Object.assign(tenant, { out: false, groggy: !rested, health: rested ? this.full(this.turn) : WAKE_HEALTH });
    });
  }

  private income() {
    const tenant = this.of(this.turn);
    const rent = tenant.place === undefined ? 0 : RENT[tenant.place] + this.perk(this.turn, 'rent');
    const coins = this.perk(this.turn, 'income');
    const health = Math.min(this.perk(this.turn, 'regen'), this.full(this.turn) - tenant.health);
    if (!rent && !coins && !health) return 0;
    this.ctx.sfx(rent ? 'stamp' : 'coin');
    if (rent) this.chat('rentIncome');
    return this.beat('income', 1700, () => {
      tenant.points += rent;
      tenant.coins += coins;
      tenant.health += health;
    });
  }

  private openDice() {
    this.phase = 'roll';
    this.event = undefined;
    const tenant = this.of(this.turn);
    const count = (tenant.groggy ? GROGGY_DICE : DICE) + this.perk(this.turn, 'dice');
    tenant.groggy = false;
    this.dice = Array.from({ length: count }, () => ({ face: COIN, kept: false }));
    if (Math.random() < 0.6) this.chat('rentTurn', this.turn);
    this.decide(this.turn, DICE_MS, () => this.finishDice());
  }

  private throwDice() {
    this.moved = this.dice.flatMap((die, i) => (die.kept ? [] : [i]));
    for (const i of this.moved) this.dice[i].face = Math.floor(Math.random() * FACES.length);
    this.rolled++;
    this.throws++;
    this.landsAt = this.ctx.clock.now() + TUMBLE_MS;
    this.ctx.sfx('dice');
  }

  private roll() {
    if (this.rolled && this.ctx.clock.now() < this.landsAt) return;
    if (this.rolled && this.dice.every((die) => die.kept)) this.count();
    else {
      this.throwDice();
      if (this.rolled >= this.rolls(this.turn)) this.count();
      else this.ctx.push();
    }
  }

  /** The time is up, so the rest of the turn is one sensible roll. */
  private finishDice() {
    if (this.rolled < this.rolls(this.turn)) {
      if (this.rolled && !this.dice.some((die) => die.kept)) this.keepBest();
      if (this.dice.some((die) => !die.kept)) this.throwDice();
    }
    this.count();
  }

  private count() {
    this.stop();
    this.phase = 'landed';
    this.beats = [() => this.earn(), () => this.gather(), () => this.roar(), () => this.moveInto(), () => this.nothing(), () => this.openShop()];
    this.step.after(Math.max(600, this.landsAt - this.ctx.clock.now() + 1000), () => this.go());
    this.ctx.push();
  }

  /** What these dice do for whoever has the turn. */
  private tally(): Tally {
    const { turn } = this;
    const { place, health } = this.of(turn);
    const count = FACES.map((_, face) => this.dice.filter((die) => die.face === face).length);
    const perk = (name: Perk) => this.perk(turn, name);
    const triples = (['ones', 'twos', 'threes'] as const).map((name, i) => (count[i] < 3 ? 0 : i + count[i] - 2 + perk(name)));
    const claws = count[CLAW] + perk('stomp');
    const points = triples.reduce((sum, n) => sum + n, 0)
      + (count[0] && count[1] && count[2] ? perk('straight') : 0)
      + (count.every((n) => n) ? perk('set') : 0)
      + (claws ? 0 : perk('peace'));
    const heals = count[HEART] && (place === undefined || perk('bath')) ? count[HEART] + perk('nurse') : 0;
    const damage = claws ? claws + perk('claw') : 0;
    const hits = !damage ? [] : this.others(turn)
      .filter((p) => !this.of(p).out && (this.of(p).place === undefined) !== (place === undefined))
      .map((p) => ({ id: p.id, damage: Math.max(0, damage - this.perk(p, 'armour')) }));
    return {
      points,
      coins: count[COIN] ? count[COIN] + perk('magnet') : 0,
      heal: Math.max(0, Math.min(heals, this.full(turn) - health)),
      damage,
      hits,
      enters: damage > 0 && place === undefined && this.freePlace !== undefined,
    };
  }

  private earn() {
    const { points } = this.tally();
    if (!points) return 0;
    this.ctx.sfx('good');
    if (points > 2) this.chat('rentPoints');
    return this.beat('points', 1900, () => (this.of(this.turn).points += points));
  }

  private gather() {
    const { coins, heal } = this.tally();
    if (!coins && !heal) return 0;
    this.ctx.sfx(heal ? 'levelup' : 'coin');
    if (heal > 1) this.chat('rentHeal');
    else if (coins > 2) this.chat('rentCoins');
    return this.beat('gather', 1600, () => {
      this.of(this.turn).coins += coins;
      this.of(this.turn).health += heal;
    });
  }

  private roar() {
    if (!this.tally().hits.length) return 0;
    this.ctx.sfx('roar');
    const { hits } = this.tally();
    this.beats.unshift(() => this.hit(hits));
    return this.beat('roar', 1100);
  }

  private hit(hits: Tally['hits']) {
    const victims = hits.map(({ id, damage }) => ({ player: this.ctx.players.find((p) => p.id === id)!, damage }));
    const hurt = victims.filter((v) => v.damage);
    this.ctx.sfx(hurt.length ? 'punch' : 'clang');
    this.chat(hurt.length ? 'rentHit' : 'rentArmour');
    const ms = this.beat('hit', 2000, () => {
      const me = this.of(this.turn);
      for (const { player, damage } of hurt) {
        this.damage(player, damage);
        const stolen = Math.min(this.of(player).coins, this.perk(this.turn, 'pickpocket'));
        this.of(player).coins -= stolen;
        me.coins += stolen;
        me.health = Math.max(1, me.health - this.perk(player, 'thorns'));
      }
    });
    this.beats.unshift(...this.falls(hurt.map((v) => v.player)), () => this.askToLeave(hurt.map((v) => v.player), victims));
    return ms;
  }

  private damage(player: Player, amount: number) {
    const tenant = this.of(player);
    const lost = Math.min(tenant.health, amount);
    tenant.health -= lost;
    this.ruin += lost;
    if (lost) this.ctx.buzz(player, 300);
  }

  private falls(players: Player[]): Beat[] {
    return players.filter((p) => !this.of(p).health).map((p) => () => this.fall(p));
  }

  private fall(player: Player) {
    const tenant = this.of(player);
    const spare = tenant.cards.find((id) => cardOf(id).keep?.spare);
    if (spare) {
      this.ctx.sfx('warp');
      return this.beat('saved', 2200, () => {
        tenant.cards = tenant.cards.filter((id) => id !== spare);
        tenant.health = 5;
      }, { who: player.id, card: spare });
    }
    this.ctx.sfx('crash');
    this.ctx.buzz(player, 700);
    const spoken = this.ctx.say('rentOut', nameOf(player));
    const ms = this.beat('out', 3000, () => {
      if (!this.perk(player, 'insured')) tenant.points = Math.max(0, tenant.points - DEPOSIT);
      this.of(this.turn).points += REWARD + this.perk(this.turn, 'bounty');
      Object.assign(tenant, { out: true, place: undefined });
    }, { who: player.id });
    return Math.max(ms, spoken + 200);
  }

  private askToLeave(hurt: Player[], victims: { player: Player; damage: number }[]) {
    this.asked = hurt.filter((p) => this.of(p).place !== undefined && !this.of(p).out);
    if (!this.asked.length) return 0;
    this.answers.clear();
    this.phase = 'leave';
    for (const p of this.asked) this.ctx.buzz(p, 400);
    const ms = this.asked.some((p) => p.connected) ? LEAVE_MS : GONE_MS;
    this.collect(ms, () => {
      const { asked } = this;
      this.asked = [];
      const says = (p: Player) => this.answers.get(p) ?? this.sensible(p);
      const leaving = asked.filter((p) => says(p) === 'leave');
      this.beats.unshift(...asked.map((p) => () =>
        (leaving.includes(p) ? this.leave(p, victims.find((v) => v.player === p)!.damage) : this.stay(p))));
      this.go();
    }, false);
  }

  private sensible(player: Player) {
    return this.of(player).health <= 4 ? 'leave' : 'stay';
  }

  private leave(player: Player, damage: number) {
    this.ctx.sfx('whoosh');
    this.chat('rentLeave', player);
    return this.beat('leave', 1700, () => {
      const tenant = this.of(player);
      tenant.place = undefined;
      if (this.perk(player, 'exit')) tenant.health = Math.min(this.full(player), tenant.health + damage);
    }, { who: player.id });
  }

  private stay(player: Player) {
    this.ctx.sfx('stomp');
    this.chat('rentStay');
    return this.beat('stay', 1300, undefined, { who: player.id });
  }

  private moveInto() {
    if (!this.tally().enters) return 0;
    return this.enter(this.freePlace!);
  }

  private enter(place: number) {
    this.ctx.sfx('stomp');
    this.chat('rentEnter', this.turn);
    return this.beat('enter', 2200, () => {
      const tenant = this.of(this.turn);
      tenant.place = place;
      tenant.points += ENTER_POINTS + this.perk(this.turn, 'enter');
    }, { place });
  }

  private nothing() {
    const { points, coins, heal, hits, enters } = this.tally();
    if (this.event || points || coins || heal || hits.length || enters) return 0;
    this.ctx.sfx('boo');
    this.chat('rentNothing');
    return this.beat('nothing', 1800);
  }

  private openShop() {
    const { coins } = this.of(this.turn);
    const cheapest = Math.min(...this.shop.map((card) => this.price(this.turn, card)));
    if (coins < cheapest && coins < SWEEP + 2) return this.endTurn();
    this.phase = 'shop';
    this.event = undefined;
    this.decide(this.turn, SHOP_MS, () => this.endTurn());
  }

  private endTurn() {
    this.stop();
    if (!this.close && this.ctx.players.some((p) => this.of(p).points >= this.goal - CLOSE)) {
      this.close = true;
      this.ctx.music('tense');
      this.ctx.say('rentClose');
    }
    this.startTurn(this.again ? this.turn : this.after(this.turn)!);
  }

  private buy(card: PowerCard) {
    const { turn } = this;
    const tenant = this.of(turn);
    this.stop();
    this.ctx.sfx('coin');
    this.chat('rentBuy');
    const standing = this.others(turn).filter((p) => !this.of(p).out);
    let line: Partial<EventView> = {};
    const ms = this.beat('buy', 2600, () => {
      tenant.coins -= this.price(turn, card);
      tenant.points += this.perk(turn, 'collector');
      if (card.once) line = this.play(...card.once) ?? {};
      else tenant.cards.push(card.id);
      tenant.health += card.keep?.health ?? 0;
      this.shop[this.shop.indexOf(card)] = this.deal();
    }, { card: card.id });
    Object.assign(this.event!, line);
    this.beats = [...this.falls(standing), () => this.openShop()];
    if (card.once?.[0] === 'taxi') this.beats.unshift(() => this.enter(0));
    if (card.once?.[0] === 'blast') this.ctx.sfx('boom');
    this.step.after(ms, () => this.go());
    this.ctx.push();
  }

  /** The best of the others, by points. */
  private rival(can: (tenant: Tenant) => boolean = () => true) {
    return shuffle(this.others(this.turn)).filter((p) => can(this.of(p))).sort((a, b) => this.of(b).points - this.of(a).points)[0] as Player | undefined;
  }

  private play(trick: Trick, amount: number): Partial<EventView> | void {
    const { turn } = this;
    const me = this.of(turn);
    const others = this.others(turn);
    const take = (from: Player, what: 'points' | 'coins', most: number) => {
      const taken = Math.min(most, this.of(from)[what]);
      this.of(from)[what] -= taken;
      me[what] += taken;
    };
    const heal = (p: Player, by: number) => {
      if (!this.of(p).out) this.of(p).health = Math.min(this.full(p), this.of(p).health + by);
    };
    switch (trick) {
      case 'points': me.points += amount; break;
      case 'heal': heal(turn, amount); break;
      case 'blast': others.forEach((p) => this.damage(p, amount)); break;
      case 'cityBlast': others.filter((p) => this.of(p).place !== undefined).forEach((p) => this.damage(p, amount)); break;
      case 'robLeader': take(this.rival()!, 'points', amount); break;
      case 'tax': others.forEach((p) => take(p, 'points', amount)); break;
      case 'wallets': others.forEach((p) => take(p, 'coins', amount)); break;
      case 'lottery': me.coins += 1 + Math.floor(Math.random() * amount); break;
      case 'taxi': {
        const there = this.at(0);
        if (there) this.of(there).place = undefined;
        break;
      }
      case 'party': this.ctx.players.forEach((p) => heal(p, amount)); me.points += amount; break;
      case 'selfie': me.points += 3; me.health = Math.max(1, me.health - amount); break;
      case 'again': this.again = true; break;
      case 'trophies': me.points += amount + me.cards.length; break;
      case 'repo': {
        const victim = this.rival((t) => t.cards.length > 0);
        if (!victim) break;
        const lost = pick(this.of(victim).cards);
        this.of(victim).cards = this.of(victim).cards.filter((id) => id !== lost);
        this.of(victim).health = Math.min(this.of(victim).health, this.full(victim));
        return { who: victim.id };
      }
    }
  }

  private sweep() {
    this.stop();
    this.ctx.sfx('paper');
    this.chat('rentSweep');
    const ms = this.beat('sweep', 1200, () => {
      this.of(this.turn).coins -= SWEEP;
      this.shop = this.shop.map(() => this.deal());
    });
    this.beats = [() => this.openShop()];
    this.step.after(ms, () => this.go());
    this.ctx.push();
  }

  private win(winner: Player) {
    this.stop();
    this.turn = winner;
    this.phase = 'won';
    this.event = undefined;
    this.asked = [];
    this.ctx.music('none');
    this.ctx.sfx('applause');
    this.step.after(4500, () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const worth = (p: Player) => (p === this.turn ? 1000 : this.of(p).points + this.of(p).health / 100);
    const order = [...this.ctx.players].sort((a, b) => worth(b) - worth(a));
    const note = (p: Player) => `${this.of(p).points} point${this.of(p).points === 1 ? '' : 's'}`;
    const [thrower] = [...this.flung].sort((a, b) => b[1].tomatoes - a[1].tomatoes);
    const headline = thrower?.[1].tomatoes ? `Most tomatoes thrown: ${thrower[0].name}, ${thrower[1].tomatoes}` : 'The rent is due on Friday';
    this.podium = new Podium(order.map((player, i) => ({ player, place: i + 1, note: note(player) })), headline);
    this.podium.start(this.ctx, this.step, 'rentWinner', 'rentLoser');
  }

  private fling(player: Player, kind: unknown) {
    if ((kind !== 'tomato' && kind !== 'flower') || player === this.turn) return;
    const last = this.flung.get(player) ?? { at: 0, tomatoes: 0 };
    if (this.ctx.clock.now() - last.at < FLING_MS) return;
    this.flung.set(player, { at: this.ctx.clock.now(), tomatoes: last.tomatoes + (kind === 'tomato' ? 1 : 0) });
    this.ctx.stream({ kind, by: player.id, at: this.turn.id } satisfies Fling);
    if (this.ctx.clock.now() - this.crowdAt < CROWD_MS) return;
    this.crowdAt = this.ctx.clock.now();
    this.ctx.sfx(kind === 'tomato' ? 'boo' : 'applause');
    if (kind === 'tomato' && Math.random() < 0.2) this.chat('rentTomato');
  }

  protected isDone(player: Player) {
    if (this.phase === 'pick') return this.chosen.has(player);
    if (this.phase === 'leave') return !this.asked.includes(player) || this.answers.has(player);
    return super.isDone(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'pick') {
      const monster = MONSTERS.find((m) => m.id === value)?.id;
      if (action !== 'monster' || !monster || !this.timer() || this.chosen.has(player) || [...this.chosen.values()].includes(monster)) return;
      this.chosen.set(player, monster);
      this.submitted();
    } else if (action === 'fling' && this.tenants.size && this.phase !== 'final') this.fling(player, value);
    else if (this.phase === 'leave') {
      if (!this.timer() || this.isDone(player) || (action !== 'leave' && action !== 'stay')) return;
      this.answers.set(player, action);
      this.submitted();
    } else if (!this.mayAct(player)) return;
    else if (this.phase === 'roll') {
      if (action === 'roll') this.roll();
      if (action === 'done' && this.rolled) this.count();
      if (action === 'keep' && this.rolled && Array.isArray(value)) {
        const die = this.dice[value[0]];
        if (!die) return;
        die.kept = value[1] === true;
        this.ctx.push();
      }
    } else if (this.phase === 'shop') {
      const card = this.shop.find((c) => c.id === value);
      if (action === 'done') this.endTurn();
      if (action === 'sweep' && this.of(player).coins >= SWEEP) this.sweep();
      if (action === 'buy' && card && this.of(player).coins >= this.price(player, card)) this.buy(card);
    }
  }

  /** What a sensible player keeps: the best numbers, and whatever its health and the city ask for. */
  private keepBest() {
    const { turn, dice } = this;
    const me = this.of(turn);
    const count = FACES.map((_, face) => dice.filter((die) => die.face === face).length);
    const inside = me.place !== undefined;
    const goal = [2, 1, 0].sort((a, b) => count[b] - count[a] || b - a)[0];
    const weak = this.others(turn).some((p) => !this.of(p).out && (this.of(p).place === undefined) === inside && this.of(p).health <= 4);
    const attack = weak || inside || (me.health > 5 && (this.freePlace !== undefined || count[CLAW] > 1));
    const heal = !inside && me.health < 7;
    for (const die of dice) {
      die.kept = (die.face === goal && count[goal] >= (this.rolled > 1 ? 2 : 1)) || (die.face === CLAW && attack)
        || (die.face === HEART && heal) || (die.face === COIN && (count[COIN] > 1 || me.coins >= 2));
    }
  }

  autoplay(player: Player) {
    if (this.phase === 'pick') {
      const free = MONSTERS.filter((m) => ![...this.chosen.values()].includes(m.id));
      if (Math.random() < 0.3) this.action(player, 'monster', pick(free).id);
      return;
    }
    if (this.phase === 'intro' || this.phase === 'final') return;
    if (this.phase === 'leave' && !this.isDone(player)) {
      if (Math.random() < 0.5) this.action(player, this.of(player).health <= 3 + Math.random() * 4 ? 'leave' : 'stay', undefined);
      return;
    }
    if (player !== this.turn && Math.random() < 0.08) this.action(player, 'fling', Math.random() < 0.6 ? 'tomato' : 'flower');
    if (!this.mayAct(player) || Math.random() > 0.35) return;
    if (this.phase === 'roll') {
      if (this.rolled) this.keepBest();
      this.action(player, this.rolled && this.dice.every((die) => die.kept) ? 'done' : 'roll', undefined);
    } else if (this.phase === 'shop') {
      const { coins } = this.of(player);
      const affordable = this.shop.filter((c) => this.price(player, c) <= coins).sort((a, b) => b.cost - a.cost);
      if (affordable.length && Math.random() < 0.85) this.action(player, 'buy', affordable[0].id);
      else this.action(player, coins > SWEEP + 3 && Math.random() < 0.5 ? 'sweep' : 'done', undefined);
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final' || this.phase === 'won') return [];
    const playing = this.tenants.size > 0;
    return [
      ...(playing ? [
        { id: 'turn', label: 'Takes a turn', player: true },
        { id: 'rich', label: 'Gets 10 coins', player: true },
        { id: 'weak', label: 'Has 1 health', player: true },
        { id: 'city', label: 'Moves into the city', player: true },
      ] : []),
      ...(playing && this.phase === 'roll' ? [{ id: 'claws', label: 'All claws' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.devActions().some((a) => a.id === action)) return;
    if (action === 'claws') {
      if (!this.rolled) this.throwDice();
      for (const die of this.dice) die.face = CLAW;
      this.count();
      return;
    }
    if (!player) return;
    if (!this.tenants.size) this.moveIn();
    const tenant = this.of(player);
    if (action === 'game') {
      tenant.points = Math.max(this.goal, tenant.points);
      this.win(player);
    } else if (action === 'turn') {
      this.stop();
      this.asked = [];
      this.startTurn(player);
    } else {
      if (action === 'rich') tenant.coins += 10;
      if (action === 'weak' && !tenant.out) tenant.health = 1;
      if (action === 'city' && !tenant.out && tenant.place !== 0) {
        const there = this.at(0);
        if (there) this.of(there).place = undefined;
        tenant.place = 0;
      }
      this.ctx.push();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private view(): RentTv {
    const { turn } = this;
    const open = this.rolled > 0 && (this.phase === 'roll' || this.phase === 'landed');
    return {
      phase: this.phase as RentPhase,
      turn: turn.id,
      tenants: this.ctx.players.map((p) => {
        const { monster, points, health, coins, cards, place, out } = this.of(p);
        return { id: p.id, monster, points, health, full: this.full(p), coins, cards, place, out };
      }),
      dice: this.dice,
      rolled: this.rolled,
      rolls: this.rolls(turn),
      throws: this.throws,
      moved: this.moved,
      tally: open ? this.tally() : undefined,
      event: this.phase === 'event' ? this.event : undefined,
      asked: this.phase === 'leave' ? this.asked.map((p) => p.id) : [],
      answered: this.phase === 'leave' ? this.asked.filter((p) => this.answers.has(p)).map((p) => p.id) : [],
      shop: this.shop.map((card) => card.id),
      places: this.places,
      goal: this.goal,
      ruin: this.ruin,
    };
  }

  private taken() {
    return [...this.chosen].map(([p, monster]) => ({ id: p.id, monster }));
  }

  tvView(): SceneView<RentTv | PickTv | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    if (this.phase === 'pick') return { scene: 'pick', timer: this.timer(), data: { taken: this.taken() } satisfies PickTv };
    return { scene: 'city', timer: this.timer(), data: this.view() };
  }

  playerView(player: Player): SceneView<RentPhone | PickPhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    if (this.phase === 'pick') {
      return { scene: 'pick', timer: this.timer(), data: { taken: this.taken(), mine: this.chosen.get(player) } satisfies PickPhone };
    }
    const chose = this.phase === 'leave' && this.asked.includes(player) ? this.answers.get(player) : undefined;
    const prices = this.shop.map((card) => this.price(player, card));
    return { scene: 'city', timer: this.timer(), data: { ...this.view(), chose, prices } satisfies RentPhone };
  }
}

export const rent: GameDefinition = {
  id: 'rent',
  name: 'Monster Rent',
  tagline: 'Big city. Bigger tenants.',
  inspiredBy: 'King of Tokyo',
  min: 2,
  max: 6,
  minutes: 20,
  party: 'rivals',
  tags: ['kids', 'board', 'dice'],
  intro: 'rentIntro',
  create: (ctx) => new RentGame(ctx),
};
