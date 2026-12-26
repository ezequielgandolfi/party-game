import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { Step } from '../../server/game.ts';
import { pick } from '../../server/random.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { buildPanels, newTarget, operate, orderText, type Control, type Target } from './controls.ts';
import type { ShipCommon, ShipPhone, ShipTv, Twist } from './view.ts';

interface Sector {
  orderMs: number;
  twist: Twist;
  meteors: boolean;
}

const SECTORS: Sector[] = [
  { orderMs: 18_000, twist: 'none', meteors: false },
  { orderMs: 15_000, twist: 'none', meteors: true },
  { orderMs: 13_500, twist: 'wobble', meteors: true },
  { orderMs: 12_000, twist: 'flip', meteors: true },
  { orderMs: 10_500, twist: 'wobble', meteors: true },
];
const MAX_HULL = 10;
const HULL_REPAIR = 3;
const JUNIOR_TIME = 1.5;
const FIRST_METEOR_MS = 20_000;
const METEOR_EVERY_MS = 30_000;
const METEOR_MS = 8_000;
const METEOR_DAMAGE = 2;

type Phase = 'intro' | 'fly' | 'clear' | 'won' | 'lost';

interface Order {
  id: number;
  control: Control;
  target: Target;
  text: string;
  total: number;
  /** Set while the clock runs; `left` holds the remainder while it is frozen. */
  endsAt: number;
  left: number;
  timeout?: number;
}

class ShipGame implements Game {
  private phase: Phase = 'intro';
  private step: Step;
  private meteorStep: Step;
  private sector = 0;
  private attempt = 0;
  private hull = MAX_HULL;
  private progress = 0;
  private hits = 0;
  private orderId = 0;
  private panels = new Map<Player, Control[]>();
  private orders = new Map<Player, Order>();
  private results = new Map<Player, { id: number; ok: boolean }>();
  private taps?: Map<Player, number>;

  constructor(private ctx: GameContext) {
    this.step = new Step(ctx.clock);
    this.meteorStep = new Step(ctx.clock);
  }

  private get rules() {
    return SECTORS[this.sector];
  }

  private get goal() {
    return this.ctx.players.length * (4 + this.sector + 1);
  }

  private get crew() {
    return this.ctx.players.filter((p) => p.connected);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.dealPanels();
    this.ctx.say('shipIntro');
    this.step.hold(() => this.fly());
  }

  private dealPanels() {
    const extra = this.sector >= 3 ? 1 : 0;
    const panels = buildPanels(this.ctx.players.map((p) => ({ count: (p.junior ? 3 : 4) + extra, easy: p.junior })));
    this.ctx.players.forEach((p, i) => this.panels.set(p, panels[i]));
  }

  private fly() {
    this.phase = 'fly';
    this.progress = 0;
    this.results.clear();
    this.ctx.music('ship');
    this.ctx.sfx('warp');
    if (this.rules.twist === 'flip') this.ctx.say('shipFlip');
    else if (this.rules.twist === 'wobble') this.ctx.say('shipWobble');
    for (const p of this.crew) this.giveOrder(p);
    if (this.rules.meteors) this.meteorStep.after(FIRST_METEOR_MS, () => this.startMeteor());
    this.ctx.push();
  }

  private giveOrder(player: Player) {
    this.dropOrder(player);
    const busy = new Set([...this.orders.values()].map((o) => o.control));
    const free = (p: Player) => this.panels.get(p)!.filter((c) => !busy.has(c));
    const others = this.crew.filter((p) => p !== player).flatMap(free);
    const own = free(player);
    const pool = others.length && (Math.random() < 0.75 || !own.length) ? others : own;
    if (!pool.length) return;

    const control = pick(pool);
    const target = newTarget(control);
    const total = this.rules.orderMs * (player.junior ? JUNIOR_TIME : 1);
    const order: Order = {
      id: ++this.orderId,
      control,
      target,
      text: orderText(control, target),
      total,
      left: total,
      endsAt: 0,
    };
    this.orders.set(player, order);
    if (!this.taps) this.runClock(player, order);
  }

  private runClock(player: Player, order: Order) {
    order.endsAt = this.ctx.clock.now() + order.left;
    order.timeout = this.ctx.clock.setTimeout(() => this.missed(player, order), order.left);
  }

  private freezeClock(order: Order) {
    this.ctx.clock.clear(order.timeout);
    order.left = Math.max(1000, order.endsAt - this.ctx.clock.now());
  }

  private dropOrder(player: Player) {
    this.ctx.clock.clear(this.orders.get(player)?.timeout);
    this.orders.delete(player);
  }

  private missed(player: Player, order: Order) {
    this.results.set(player, { id: order.id, ok: false });
    this.ctx.buzz(player, 300);
    if (this.damage(1)) return;
    if (this.hull === 3) this.ctx.say('shipDanger');
    else if (this.hits % 3 === 1 && !this.ctx.talking()) this.ctx.say('shipDamage');
    this.giveOrder(player);
    this.ctx.push();
  }

  /** Returns true if this destroyed the ship. */
  private damage(amount: number) {
    this.hull = Math.max(0, this.hull - amount);
    this.hits++;
    this.ctx.sfx(this.hull <= 3 ? 'alarm' : 'damage');
    if (this.hull > 0) return false;
    this.stopFlying();
    this.phase = 'lost';
    this.ctx.music('none');
    this.ctx.sfx('boom');
    this.ctx.say('shipLose');
    this.ctx.push();
    return true;
  }

  private stopFlying() {
    for (const p of this.ctx.players) this.dropOrder(p);
    this.meteorStep.cancel();
    this.taps = undefined;
  }

  private operate(player: Player, value: unknown) {
    const { id, to } = (value ?? {}) as { id?: string; to?: unknown };
    const control = this.panels.get(player)?.find((c) => c.id === id);
    if (!control) return;
    const result = operate(control, to);
    if (result === undefined) return;
    const match = [...this.orders].find(([, o]) => o.control === control && o.target === result);
    if (match) {
      const [owner, order] = match;
      this.results.set(owner, { id: order.id, ok: true });
      this.progress++;
      this.ctx.sfx('good');
      if (this.progress >= this.goal) {
        this.sectorDone();
        return;
      }
      this.giveOrder(owner);
    }
    this.ctx.push();
  }

  private sectorDone() {
    this.stopFlying();
    this.ctx.music('none');
    if (this.sector === SECTORS.length - 1) {
      this.phase = 'won';
      this.ctx.sfx('fanfare');
      this.ctx.say('shipWin');
      this.ctx.push();
      return;
    }
    this.phase = 'clear';
    this.sector++;
    this.hull = Math.min(MAX_HULL, this.hull + HULL_REPAIR);
    this.dealPanels();
    this.ctx.sfx('levelup');
    const spoken = this.ctx.say(this.sector === SECTORS.length - 1 ? 'shipLast' : 'shipSector');
    this.step.after(Math.max(5000, spoken + 1200), () => this.fly());
    this.ctx.push();
  }

  private startMeteor() {
    // The warning has to come with the meteors, not after them.
    const talking = this.ctx.talking();
    if (talking) {
      this.meteorStep.after(talking, () => this.startMeteor());
      return;
    }
    this.taps = new Map();
    for (const order of this.orders.values()) this.freezeClock(order);
    this.ctx.sfx('alarm');
    this.ctx.say('shipMeteor');
    for (const p of this.crew) this.ctx.buzz(p, 400);
    this.meteorStep.after(METEOR_MS, () => this.endMeteor());
    this.ctx.push();
  }

  private endMeteor() {
    const safe = this.crew.every((p) => this.shielded(p));
    this.taps = undefined;
    if (safe) {
      this.ctx.sfx('good');
      this.ctx.say('shipMeteorOk');
    } else {
      this.ctx.sfx('boom');
      if (this.damage(METEOR_DAMAGE)) return;
      this.ctx.say('shipMeteorHit');
    }
    for (const [player, order] of this.orders) this.runClock(player, order);
    this.meteorStep.after(METEOR_EVERY_MS, () => this.startMeteor());
    this.ctx.push();
  }

  private tapsNeeded(player: Player) {
    return player.junior ? 8 : 14;
  }

  private shielded(player: Player) {
    return (this.taps?.get(player) ?? 0) >= this.tapsNeeded(player);
  }

  private tap(player: Player) {
    if (!this.taps || this.shielded(player)) return;
    this.taps.set(player, (this.taps.get(player) ?? 0) + 1);
    if (this.shielded(player)) this.ctx.sfx('submit');
    if (this.crew.every((p) => this.shielded(p))) this.meteorsPassed();
    this.ctx.push();
  }

  private meteorsPassed() {
    const talking = this.ctx.talking();
    if (talking) this.meteorStep.after(talking, () => this.endMeteor());
    else this.meteorStep.fire();
  }

  action(player: Player, action: string, value: unknown) {
    if (action === 'use' && this.phase === 'fly' && !this.taps) this.operate(player, value);
    if (action === 'tap' && this.phase === 'fly') this.tap(player);
    if (action === 'retry' && this.phase === 'lost') {
      this.attempt++;
      this.hull = MAX_HULL;
      this.dealPanels();
      this.fly();
    }
  }

  autoplay(player: Player) {
    if (this.phase !== 'fly') return;
    if (this.taps) {
      for (let i = 0; i < 3; i++) this.tap(player);
      return;
    }
    if (Math.random() > 0.3) return;
    const order = [...this.orders.values()].find((o) => this.panels.get(player)!.includes(o.control));
    if (order) this.operate(player, { id: order.control.id, to: order.target });
  }

  /** Only what a real player has to do: virtual ones already know each other's orders. */
  shouts() {
    const real = this.ctx.players.filter((p) => !p.virtual).flatMap((p) => this.panels.get(p) ?? []);
    return [...this.orders].filter(([p, o]) => p.virtual && real.includes(o.control)).map(([p, o]) => `${p.name}: ${o.text}`);
  }

  devActions(): DevAction[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    const flying = [
      { id: 'clear', label: 'Clear the sector' },
      { id: 'hit', label: 'Damage the ship' },
      ...(this.taps ? [] : [{ id: 'meteors', label: 'Send meteors' }]),
    ];
    return [...(this.phase === 'fly' ? flying : []), { id: 'win', label: 'Win the game' }, { id: 'lose', label: 'Lose the game' }];
  }

  dev(action: string) {
    if (action === 'meteors') this.startMeteor();
    else if (action === 'clear') this.sectorDone();
    else if (action === 'hit') {
      if (!this.damage(1)) this.ctx.push();
    } else {
      this.step.cancel();
      if (action === 'win') {
        this.sector = SECTORS.length - 1;
        this.sectorDone();
      } else this.damage(this.hull);
    }
  }

  presence(player: Player) {
    if (this.phase !== 'fly') return;
    if (player.connected) {
      if (!this.orders.has(player)) this.giveOrder(player);
      return;
    }
    this.dropOrder(player);
    const lost = this.panels.get(player)!;
    for (const [owner, order] of [...this.orders]) if (lost.includes(order.control)) this.giveOrder(owner);
    if (this.taps && this.crew.length && this.crew.every((p) => this.shielded(p))) this.meteorsPassed();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'clear';
  }

  skip() {
    this.step.fire();
  }

  dispose() {
    this.stopFlying();
    this.step.cancel();
  }

  private common(): ShipCommon {
    return {
      sector: this.sector + 1,
      sectors: SECTORS.length,
      hull: this.hull,
      maxHull: MAX_HULL,
      twist: this.rules.twist,
      meteor: this.taps && this.meteorStep.view(),
    };
  }

  private scene() {
    return this.phase === 'intro' ? 'intro' : `${this.phase}-${this.sector}-${this.attempt}`;
  }

  tvView(): SceneView<ShipTv> {
    return {
      scene: this.scene(),
      data: {
        ...this.common(),
        progress: this.progress,
        goal: this.goal,
        hits: this.hits,
        shields: this.crew.filter((p) => this.shielded(p)).map((p) => p.id),
        stars: this.hull >= 8 ? 3 : this.hull >= 4 ? 2 : 1,
      },
    };
  }

  playerView(player: Player): SceneView<ShipPhone> {
    const order = this.orders.get(player);
    const endsIn = order && (this.taps ? order.left : Math.max(0, order.endsAt - this.ctx.clock.now()));
    return {
      scene: this.scene(),
      data: {
        ...this.common(),
        controls: this.panels.get(player) ?? [],
        order: order && { id: order.id, text: order.text, timer: { endsIn: endsIn!, total: order.total } },
        taps: this.taps?.get(player) ?? 0,
        tapsNeeded: this.tapsNeeded(player),
        lastResult: this.results.get(player),
      },
    };
  }
}

export const ship: GameDefinition = {
  id: 'ship',
  name: 'Ship Happens',
  tagline: 'Shout orders. Save the spaceship.',
  inspiredBy: 'Spaceteam',
  min: 2,
  max: 4,
  minutes: 10,
  party: 'together',
  tags: ['kids', 'quick'],
  intro: 'shipIntro',
  create: (ctx) => new ShipGame(ctx),
};
