import type { LineKey } from '../../narration/lines.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { type Place, Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TurnGame } from '../../server/turns.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import {
  BET, diamondsWorth, EMPTY, HAUNT, KIT_SALE, money, NOTES, paintingsWorth, PRIDE, REAL, ROBBED, WOUNDS,
  type AuditTv, type GangView, type HeistPhase, type HeistPhone, type HeistTv, type LootKind, type LootView, type OfferedLoot,
  type Pile, type StepView,
} from './view.ts';

const PLAN_MS = 45_000;
const ORDER_MS = 18_000;
const NERVE_MS = 25_000;
const PICK_MS = 10_000;
/** When nobody is left standing, the loot waits for the next round, but the table is only so big. */
const TABLE = 14;
const ROUNDS: Record<number, number> = { 4: 7, 5: 7, 6: 6, 7: 6, 8: 5, 9: 5, 10: 5 };
const PIECES: Record<number, number> = { 4: 8, 5: 8, 6: 9, 7: 10, 8: 11, 9: 12, 10: 12 };
const BAG: Partial<Record<LootKind, number>> = { note5: 6, note10: 8, note20: 6, diamond: 9, painting: 9 };
const PARTS: AuditTv['part'][] = ['cash', 'diamonds', 'paintings', 'pride'];

type Load = 'real' | 'empty';

interface Crook {
  player: Player;
  shots: Record<Load, number>;
  /** All real shots this player ever had. Everybody knows this number. */
  reals: number;
  fired: number;
  wounds: number;
  out: boolean;
  ducks: number;
  pile: Pile;
  loaded?: Load;
  target?: Crook;
  nerve?: 'duck' | 'stay';
  hit: boolean;
  shot: boolean;
  /** Of a ghost: who gets the most guns, and later whose gun to haunt. */
  bet?: Crook;
  haunt?: Crook;
}

const total = ({ pile, ducks }: Crook) => pile.cash + diamondsWorth(pile.diamonds) + paintingsWorth(pile.paintings) - ducks * PRIDE;

class HeistGame extends TurnGame implements Game {
  private phase: 'intro' | HeistPhase | 'audit' | 'final' = 'intro';
  private crooks: Crook[];
  private boss: Crook;
  private nextBoss?: Crook;
  private round = 0;
  private rounds: number;
  private bag: LootKind[] = [];
  private loot: LootView[] = [];
  private lastLoot = 0;
  private now!: StepView;
  private steps = 0;
  private part = 0;
  /** Who takes loot, the next one first. */
  private queue: Crook[] = [];
  private podium?: Podium;

  constructor(ctx: GameContext) {
    super(ctx);
    this.rounds = ROUNDS[ctx.players.length];
    this.crooks = shuffle(ctx.players).map((player) => ({
      player, shots: { real: REAL, empty: EMPTY }, reals: REAL, fired: 0, wounds: 0, out: false, ducks: 0,
      pile: { cash: 0, diamonds: 0, paintings: 0 }, hit: false, shot: false,
    }));
    this.boss = this.crooks[0];
  }

  private of = (player: Player) => this.crooks.find((c) => c.player === player)!;
  private byId = (id: unknown) => this.crooks.find((c) => c.player.id === id);
  private get alive() { return this.crooks.filter((c) => !c.out); }
  private get ghosts() { return this.crooks.filter((c) => c.out); }
  /** Everybody in turn, from the boss on. */
  private get inTurn() {
    const at = this.crooks.indexOf(this.boss);
    return [...this.crooks.slice(at), ...this.crooks.slice(0, at)];
  }
  private threats = (c: Crook) => this.alive.filter((o) => o.target === c && o.nerve !== 'duck');
  private get crowd() { return this.crooks.length > 6; }

  /** The clock of a short turn would make Norbert complain at once. */
  protected collect(ms: number, next: () => void, hurry = ms > 22_000) {
    super.collect(ms, next, hurry);
  }

  private show(step: Omit<StepView, 'n'>, ms: number, next: () => void) {
    this.stop();
    this.now = { n: ++this.steps, ...step };
    this.step.after(ms, next);
    this.ctx.push();
  }

  private quip(chance: number, key: LineKey, ...about: Crook[]) {
    if (!this.ctx.talking() && Math.random() < chance) this.ctx.say(key, ...about.map((c) => nameOf(c.player)));
    return this.ctx.talking();
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('door');
    this.ctx.say('heistIntro');
    this.step.hold(() => this.nextRound());
  }

  private nextRound() {
    this.stop();
    if (this.round >= this.rounds || this.alive.length < 2) {
      this.startAudit();
      return;
    }
    if (this.round) this.boss = this.nextBoss && !this.nextBoss.out ? this.nextBoss : this.inTurn.slice(1).find((c) => !c.out)!;
    this.nextBoss = undefined;
    this.round++;
    for (const c of this.crooks) {
      c.loaded = c.target = c.nerve = c.bet = c.haunt = undefined;
      c.hit = c.shot = false;
    }
    this.unpack();
    this.phase = 'plan';
    this.ctx.music('swing');
    this.ctx.sfx('latch');
    const spoken = this.ctx.say(this.round === this.rounds ? 'heistLast' : 'heistRound');
    this.now = { n: ++this.steps, kind: 'arrive' };
    for (const c of this.crooks) this.ctx.buzz(c.player, 100);
    this.collect(PLAN_MS + spoken, () => this.countDown(3));
  }

  private unpack() {
    const wanted = PIECES[this.crooks.length];
    const kinds: LootKind[] = this.loot.some((l) => l.kind === 'hat') ? [] : ['hat'];
    if (this.round > 1 && Math.random() < 0.6) kinds.push('kit');
    if (Math.random() < 0.4) kinds.push('bullet');
    while (kinds.length < wanted) {
      if (!this.bag.length) this.bag = shuffle(Object.entries(BAG).flatMap(([kind, count]) => Array<LootKind>(count!).fill(kind as LootKind)));
      kinds.push(this.bag.pop()!);
    }
    const room = TABLE - this.loot.length;
    this.loot.push(...kinds.slice(0, room).map((kind) => ({ id: ++this.lastLoot, kind })));
  }

  protected isDone(player: Player) {
    const c = this.of(player);
    if (this.phase === 'plan') return c.out ? !!c.bet : !!c.target;
    if (this.phase === 'nerve') return c.out ? !!c.haunt : !!c.nerve;
    return super.isDone(player);
  }

  private countDown(count: number) {
    if (count === 3) {
      this.stop();
      for (const c of this.alive) {
        c.loaded ??= c.shots.empty ? 'empty' : 'real';
        if (!c.shots[c.loaded]) c.loaded = c.loaded === 'real' ? 'empty' : 'real';
        c.target ??= pick(this.alive.filter((o) => o !== c));
        c.shots[c.loaded]--;
      }
      this.phase = 'count';
      this.ctx.music('none');
      const spoken = this.ctx.say('heistCount');
      this.show({ kind: 'count' }, spoken + 200, () => this.beat(3));
    } else this.beat(count);
  }

  private beat(count: number) {
    if (!count) {
      this.aimed();
      return;
    }
    this.ctx.sfx(count % 2 ? 'tick' : 'tock');
    this.show({ kind: 'count', count }, 750, () => this.beat(count - 1));
  }

  private aimed() {
    this.phase = 'order';
    this.ctx.sfx('rattle');
    this.ctx.music('tense');
    for (const c of this.crooks) this.ctx.buzz(c.player, 300);
    const guns = (c: Crook) => this.threats(c).length;
    const most = Math.max(...this.alive.map(guns));
    const popular = this.alive.filter((c) => guns(c) === most);
    const duel = this.alive.find((c) => c.target!.target === c);
    const spoken = most > 1 ? this.ctx.say('heistCrowd', nameOf(pick(popular).player))
      : duel ? this.ctx.say('heistDuel', nameOf(duel.player), nameOf(duel.target!.player)) : this.ctx.say('heistAimed');
    this.show({ kind: 'aimed' }, Math.max(this.crowd ? 5500 : 4000, spoken + 500), () => this.payBets(popular));
  }

  private payBets(popular: Crook[]) {
    const winners = this.ghosts.filter((g) => g.bet && popular.includes(g.bet));
    if (!winners.length) {
      this.askBoss();
      return;
    }
    for (const g of winners) g.pile.cash += BET;
    this.ctx.sfx('till');
    this.show({ kind: 'bets', ids: winners.map((g) => g.player.id), note: `+${money(BET)}` }, 2400, () => this.askBoss());
  }

  private get orders() {
    const others = this.alive.filter((c) => c !== this.boss);
    return this.threats(this.boss).map((who) => ({ who, to: others.filter((c) => c !== who) })).filter((o) => o.to.length);
  }

  private askBoss() {
    this.stop();
    if (!this.orders.length) {
      this.startNerve();
      return;
    }
    this.now = { n: ++this.steps, kind: 'ask', id: this.boss.player.id };
    this.ctx.say('heistBoss', nameOf(this.boss.player));
    this.waitFor(this.boss.player, ORDER_MS, () => this.startNerve());
  }

  private command(who: Crook, to: Crook) {
    who.target = to;
    this.ctx.sfx('whistle');
    this.ctx.buzz(who.player, 400);
    this.ctx.buzz(to.player, 400);
    const step = { id: who.player.id, to: to.player.id };
    this.show({ kind: 'obey', ...step }, Math.max(2800, this.ctx.say('heistOrdered', nameOf(who.player)) + 300), () => this.startNerve());
  }

  private startNerve() {
    this.stop();
    this.phase = 'nerve';
    for (const c of this.alive) if (!this.threats(c).length) c.nerve = 'stay';
    this.now = { n: ++this.steps, kind: 'nerve' };
    this.ctx.sfx('creak');
    this.collect(NERVE_MS + this.ctx.say('heistNerve'), () => this.shoot(this.alive.filter((c) => c.nerve !== 'duck')));
  }

  private shoot(shooters: Crook[]) {
    this.stop();
    if (this.phase === 'nerve') {
      this.phase = 'shots';
      this.ctx.music('none');
      for (const c of this.alive) {
        c.nerve ??= 'stay';
        // Nobody sees what was in the gun of whoever ducks.
        if (c.nerve === 'duck') c.shots[c.loaded!]++;
      }
      const at = this.inTurn;
      shooters.sort((a, b) => at.indexOf(a) - at.indexOf(b));
      if (shooters.length) {
        this.ctx.sfx('drumroll');
        this.show({ kind: 'nerve' }, Math.max(1500, this.ctx.talking() + 300), () => this.shoot(shooters));
        return;
      }
    }
    const [next, ...rest] = shooters;
    if (!next) {
      this.stillStanding();
      return;
    }
    const step = { id: next.player.id, to: next.target!.player.id };
    this.ctx.sfx('latch');
    this.show({ kind: 'draw', ...step }, this.crowd ? 1000 : 1300, () => this.fire(next, rest));
  }

  private fire(c: Crook, rest: Crook[]) {
    const victim = c.target!;
    const step = { id: c.player.id, to: victim.player.id };
    const pace = this.crowd ? 1900 : 2300;
    const real = c.loaded === 'real';
    c.shot = true;
    const next = () => this.shoot(rest);
    if (real) c.fired++;
    const haunters = this.ghosts.filter((g) => g.haunt === c);
    if (real && haunters.length) {
      for (const g of haunters) g.pile.cash += HAUNT;
      this.ctx.sfx('ghost');
      const spoken = this.ctx.say('heistJam', nameOf(haunters[0].player));
      this.show({ kind: 'jam', ...step, ids: haunters.map((g) => g.player.id), note: `+${money(HAUNT)}` }, Math.max(3000, spoken + 300), next);
    } else if (victim.nerve === 'duck') {
      this.ctx.sfx(real ? 'bang' : 'click');
      this.show({ kind: 'miss', ...step, real }, Math.max(pace, this.quip(0.5, 'heistMiss') + 200), next);
    } else if (!real) {
      this.ctx.sfx('click');
      this.show({ kind: 'click', ...step }, Math.max(pace, this.quip(0.6, 'heistClick') + 200), next);
    } else {
      const out = !victim.out && victim.wounds + 1 >= WOUNDS;
      victim.hit = true;
      victim.wounds = Math.min(WOUNDS, victim.wounds + 1);
      if (out) victim.out = true;
      const stolen = Math.min(ROBBED, victim.pile.cash);
      victim.pile.cash -= stolen;
      c.pile.cash += stolen;
      this.ctx.sfx('bang');
      this.ctx.buzz(victim.player, 600);
      const spoken = out ? this.ctx.say('heistOut', nameOf(victim.player)) : this.quip(0.8, 'heistBang', victim);
      this.show({ kind: 'bang', ...step, out, note: stolen ? `+${money(stolen)}` : undefined }, Math.max(pace + 200, spoken + 300), next);
    }
  }

  private stillStanding() {
    this.phase = 'loot';
    for (const c of this.crooks) c.target = undefined;
    const standing = this.inTurn.filter((c) => !c.out && !c.hit && c.nerve !== 'duck');
    const ids = standing.map((c) => c.player.id);
    if (!standing.length) {
      this.ctx.sfx('trombone');
      this.show({ kind: 'nobody' }, Math.max(3500, this.ctx.say('heistNobody') + 500), () => this.nextRound());
      return;
    }
    this.ctx.music('lounge');
    if (standing.length === 1) {
      const [only] = standing;
      const all = this.loot;
      this.loot = [];
      const before = total(only);
      for (const l of all) this.give(only, l.kind);
      this.ctx.sfx('till');
      const spoken = this.ctx.say('heistAlone', nameOf(only.player));
      this.show({ kind: 'all', id: ids[0], loot: all, note: `+${money(total(only) - before)}` }, Math.max(4500, spoken + 500), () => this.nextRound());
      return;
    }
    const spoken = this.ctx.talking();
    this.show({ kind: 'standing', ids }, Math.max(2200, spoken + 300), () => this.nextTurn(standing));
  }

  private nextTurn(queue: Crook[]) {
    this.stop();
    if (!this.loot.length) {
      this.step.after(this.ctx.talking() + 500, () => this.nextRound());
      return;
    }
    const [c, ...rest] = queue;
    this.queue = [...rest, c];
    if (this.loot.length === 1) {
      this.take(c, this.loot[0].kind);
      return;
    }
    this.now = { n: ++this.steps, kind: 'turn', id: c.player.id };
    this.waitFor(c.player, PICK_MS, () => this.take(c, this.advice(c)));
  }

  /** What a piece is worth to this player now, in money. */
  private worth(c: Crook, kind: LootKind) {
    const { pile } = c;
    if (NOTES[kind]) return NOTES[kind]!;
    if (kind === 'diamond') return diamondsWorth(pile.diamonds + 1) - diamondsWorth(pile.diamonds);
    if (kind === 'painting') return paintingsWorth(pile.paintings + 1) - paintingsWorth(pile.paintings);
    return kind === 'kit' && !c.wounds ? KIT_SALE : 0;
  }

  private noteFor(c: Crook, kind: LootKind) {
    if (kind === 'hat') return 'Boss next round';
    if (kind === 'bullet') return '1 more real shot';
    return kind === 'kit' && c.wounds ? 'Heals 1 wound' : `+${money(this.worth(c, kind))}`;
  }

  /** The best piece for whoever does not choose. */
  private advice(c: Crook) {
    const last = this.round === this.rounds;
    const value = (kind: LootKind) => {
      if (kind === 'painting' && !last) return this.worth(c, kind) + 5;
      if (kind === 'diamond' && !last) return this.worth(c, kind) + 3;
      if (kind === 'kit' && c.wounds) return last ? 0 : c.wounds * 9;
      return kind === 'hat' || kind === 'bullet' ? (last ? 0 : 6) : this.worth(c, kind);
    };
    return this.loot.map((l) => l.kind).reduce((top, kind) => (value(kind) > value(top) ? kind : top));
  }

  private give(c: Crook, kind: LootKind) {
    const { pile } = c;
    if (kind === 'diamond') pile.diamonds++;
    else if (kind === 'painting') pile.paintings++;
    else if (kind === 'hat') this.nextBoss = c;
    else if (kind === 'bullet') {
      c.shots.real++;
      c.reals++;
    } else if (kind === 'kit' && c.wounds) c.wounds--;
    else pile.cash += this.worth(c, kind);
  }

  private take(c: Crook, kind: LootKind) {
    this.stop();
    const taken = this.loot.find((l) => l.kind === kind)!;
    this.loot = this.loot.filter((l) => l !== taken);
    const note = this.noteFor(c, kind);
    const healed = kind === 'kit' && c.wounds > 0;
    this.give(c, kind);
    this.ctx.sfx(NOTES[kind] ? 'till' : kind === 'diamond' ? 'ding' : kind === 'painting' ? 'paper' : kind === 'bullet' ? 'latch' : 'good');
    const spoken = kind === 'hat' ? this.quip(0.8, 'heistHat', c) : healed ? this.quip(0.9, 'heistHeal', c) : this.quip(0.3, 'heistPick');
    this.show({ kind: 'take', id: c.player.id, loot: [taken], note }, Math.max(1500, Math.min(spoken, 2600)), () => this.nextTurn(this.queue));
  }

  private startAudit() {
    this.phase = 'audit';
    this.part = -1;
    this.ctx.music('lounge');
    this.audit(this.ctx.say('heistAudit'));
  }

  /** Counts one part after the other, without the parts that nobody has. */
  private audit(spoken = 0) {
    do this.part++;
    while (this.part && this.part < PARTS.length && this.crooks.every((c) => !this.counted(c, PARTS[this.part])[0]));
    if (this.part >= PARTS.length) {
      this.part = PARTS.length - 1;
      this.ctx.music('none');
      this.ctx.sfx('drumroll');
      this.step.after(2200, () => this.showFinal());
      return;
    }
    const sounds = { cash: 'till', diamonds: 'ding', paintings: 'paper', pride: 'boo' } as const;
    this.ctx.sfx(sounds[PARTS[this.part]]);
    this.step.after(Math.max(3800, spoken + 600), () => this.audit());
    this.ctx.push();
  }

  private counted({ pile, ducks }: Crook, part: AuditTv['part']): [count: number, change: number] {
    if (part === 'cash') return [pile.cash, pile.cash];
    if (part === 'diamonds') return [pile.diamonds, diamondsWorth(pile.diamonds)];
    return part === 'paintings' ? [pile.paintings, paintingsWorth(pile.paintings)] : [ducks, -ducks * PRIDE];
  }

  /** The survivors first, and then the ghosts. */
  private places(): Place[] {
    const before = (a: Crook, b: Crook) => Number(a.out) - Number(b.out) || total(b) - total(a);
    return [...this.crooks].sort(before).map((c) => ({
      player: c.player,
      place: 1 + this.crooks.filter((o) => before(o, c) < 0).length,
      note: `${c.out ? 'Ghost, ' : ''}${money(total(c))}`,
    }));
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const survivors = this.alive.length;
    this.podium = new Podium(this.places(), survivors > 1 ? 'The richest survivor of the warehouse' : survivors ? 'The only survivor of the warehouse' : 'Nobody survived. The richest ghost wins');
    this.podium.start(this.ctx, this.step, survivors ? 'heistWinner' : 'heistGhostWinner', 'heistLoser');
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'intro' || this.phase === 'final' || !this.timer()) return;
    const c = this.of(player);
    const who = this.byId(value);
    const living = who && !who.out && who !== c ? who : undefined;
    if (this.phase === 'plan' && !this.isDone(player)) {
      if (c.out && action === 'bet' && living) {
        c.bet = living;
        this.submitted();
      } else if (!c.out && action === 'load' && (value === 'real' || value === 'empty') && c.shots[value]) {
        c.loaded = value;
        this.ctx.push();
      } else if (!c.out && action === 'unload') {
        c.loaded = undefined;
        this.ctx.push();
      } else if (!c.out && action === 'aim' && living && c.loaded) {
        c.target = living;
        this.submitted();
      }
    } else if (this.phase === 'nerve' && !this.isDone(player)) {
      if (c.out && action === 'haunt' && living) {
        c.haunt = living;
        this.submitted();
      } else if (!c.out && action === 'stay') {
        c.nerve = 'stay';
        this.submitted();
      } else if (!c.out && action === 'duck') {
        c.nerve = 'duck';
        c.ducks++;
        this.quip(0.8, 'heistDuck', c);
        this.ctx.sfx('whoosh');
        this.ctx.push();
        this.advance();
      }
    } else if (this.phase === 'order' && c === this.boss && this.mayAct(player)) {
      if (action === 'pass') this.startNerve();
      const { who: from, to } = (value ?? {}) as { who?: unknown; to?: unknown };
      const order = this.orders.find((o) => o.who === this.byId(from));
      const target = order?.to.find((o) => o === this.byId(to));
      if (action === 'order' && order && target) this.command(order.who, target);
    } else if (this.phase === 'loot' && action === 'take' && this.mayAct(player)) {
      const wanted = this.loot.find((l) => l.kind === value);
      if (wanted) this.take(c, wanted.kind);
    }
  }

  /** How likely it is that at least one of these guns works, for whoever only knows what everybody has seen. */
  private danger(c: Crook) {
    return 1 - this.threats(c).reduce((safe, o) => {
      const real = Math.max(0, o.reals - o.fired);
      return safe * (1 - real / Math.max(1, o.shots.real + o.shots.empty + 1));
    }, 1);
  }

  autoplay(player: Player) {
    if (this.phase === 'intro' || this.phase === 'final' || !this.timer() || this.isDone(player)) return;
    const c = this.of(player);
    const others = this.alive.filter((o) => o !== c);
    if (this.phase === 'plan' && Math.random() < 0.15) {
      if (c.out) this.action(player, 'bet', pick(others).player.id);
      else if (!c.loaded) this.action(player, 'load', c.shots.real && (!c.shots.empty || Math.random() < 0.42) ? 'real' : 'empty');
      else this.action(player, 'aim', (Math.random() < 0.4 ? others.reduce((top, o) => (total(o) > total(top) ? o : top)) : pick(others)).player.id);
    } else if (this.phase === 'nerve' && Math.random() < 0.12) {
      const limit = [0.75, 0.55, 0.25][c.wounds];
      if (c.out) this.action(player, 'haunt', pick(others).player.id);
      else this.action(player, this.danger(c) > limit ? 'duck' : 'stay', undefined);
    } else if (this.phase === 'order' && this.mayAct(player) && Math.random() < 0.25) {
      const order = pick(this.orders);
      this.action(player, 'order', { who: order.who.player.id, to: pick(order.to).player.id });
    } else if (this.phase === 'loot' && this.mayAct(player) && Math.random() < 0.35) this.action(player, 'take', this.advice(c));
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const playing = this.phase !== 'intro' && this.phase !== 'audit';
    return [
      ...(playing ? [
        { id: 'loot', label: 'Skips to the loot' },
        { id: 'audit', label: 'Counts the loot' },
        { id: 'wound', label: 'Gets a wound', player: true },
        { id: 'ghost', label: 'Is a ghost', player: true },
        { id: 'boss', label: 'Is the boss next', player: true },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    const c = player && this.of(player);
    if (action === 'game' && c) {
      c.out = false;
      c.pile.cash += Math.max(0, ...this.alive.filter((o) => o !== c).map((o) => total(o) - total(c) + 10));
      this.showFinal();
      return;
    }
    if (this.phase === 'intro' || this.phase === 'audit') return;
    if (action === 'audit') this.startAudit();
    if (action === 'loot') this.stillStanding();
    if (action === 'boss' && c && !c.out) this.nextBoss = c;
    if (action === 'wound' && c && !c.out && c.wounds < WOUNDS - 1) c.wounds++;
    if (action === 'ghost' && c && !c.out && this.alive.length > 2) {
      c.wounds = WOUNDS;
      c.out = true;
      this.nextRound();
    }
    this.ctx.push();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  /** Before the count ends, a target is a secret. */
  private get pointing() {
    return this.phase === 'order' || this.phase === 'nerve' || this.phase === 'shots';
  }

  private gangView(c: Crook): GangView {
    return {
      id: c.player.id,
      wounds: c.wounds,
      out: c.out,
      ducks: c.ducks,
      pile: { ...c.pile },
      fired: c.fired,
      reals: c.reals,
      ready: (this.phase === 'plan' || this.phase === 'nerve') && this.isDone(c.player),
      target: this.pointing && c.nerve !== 'duck' && !c.shot ? c.target?.player.id : undefined,
      nerve: this.phase === 'nerve' || this.phase === 'shots' || this.phase === 'loot' ? c.nerve : undefined,
      hit: c.hit,
    };
  }

  tvView(): SceneView<HeistTv | AuditTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    if (this.phase === 'audit') {
      const upTo = PARTS.slice(0, this.part + 1);
      const part = PARTS[this.part];
      return {
        scene: 'audit',
        data: {
          part,
          people: this.crooks.map((c) => ({
            id: c.player.id, out: c.out, count: this.counted(c, part)[0], change: this.counted(c, part)[1],
            total: upTo.reduce((sum, p) => sum + this.counted(c, p)[1], 0),
          })),
        } satisfies AuditTv,
      };
    }
    return {
      scene: 'table',
      timer: this.timer(),
      data: {
        phase: this.phase,
        kind: this.now.kind,
        round: this.round,
        rounds: this.rounds,
        boss: this.boss.player.id,
        gang: this.crooks.map((c) => this.gangView(c)),
        loot: this.loot,
        step: this.now,
      } satisfies HeistTv,
    };
  }

  private offer(c: Crook): OfferedLoot[] {
    const kinds = [...new Set(this.loot.map((l) => l.kind))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
    return kinds.map((kind) => ({ kind, count: this.loot.filter((l) => l.kind === kind).length, note: this.noteFor(c, kind) }));
  }

  playerView(player: Player): SceneView<HeistPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    const c = this.of(player);
    const { phase } = this;
    const ids = (list: Crook[]) => list.map((o) => o.player.id);
    const acts = this.active ? this.mayAct(player) : phase === 'plan' || phase === 'nerve';
    const choosing = (phase === 'plan' && (c.out || !!c.loaded)) || (phase === 'nerve' && c.out);
    return {
      scene: `${phase === 'plan' || phase === 'nerve' || (acts && this.active) ? `act-${this.round}-${phase}` : 'watch'}`,
      timer: acts ? this.timer() : undefined,
      data: {
        phase,
        kind: phase === 'audit' ? undefined : this.now.kind,
        round: this.round,
        out: c.out,
        wounds: c.wounds,
        pile: { ...c.pile },
        ducks: c.ducks,
        total: total(c),
        shots: { ...c.shots },
        loaded: c.loaded,
        target: c.target?.player.id,
        people: choosing ? ids(this.alive.filter((o) => o !== c)) : undefined,
        chosen: (phase === 'plan' ? c.bet : c.haunt)?.player.id,
        threats: this.pointing ? ids(this.threats(c)) : undefined,
        nerve: c.nerve,
        order: phase === 'order' && acts && this.active ? this.orders.map((o) => ({ who: o.who.player.id, to: ids(o.to) })) : undefined,
        boss: this.boss === c,
        offer: phase === 'loot' && acts && this.active ? this.offer(c) : undefined,
        hit: c.hit,
        step: phase === 'audit' ? undefined : this.now,
      } satisfies HeistPhone,
    };
  }
}

const ORDER: LootKind[] = ['note20', 'note10', 'note5', 'diamond', 'painting', 'kit', 'bullet', 'hat'];

export const heist: GameDefinition = {
  id: 'heist',
  name: 'The Heist',
  tagline: 'The robbery went well. The sharing will not.',
  inspiredBy: 'Cash \'n Guns',
  min: 4,
  max: 10,
  minutes: 15,
  party: 'rivals',
  tags: ['dark', 'lies', 'money', 'risk'],
  intro: 'heistIntro',
  create: (ctx) => new HeistGame(ctx),
};
