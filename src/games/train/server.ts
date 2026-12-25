import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import type { LineKey } from '../../narration/lines.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import {
  HORSES, needsWay, PIE_BONUS, RUN, SLOTS,
  type BanditView, type Card, type EventId, type HandCard, type LootKind, type Planned, type Slot, type StepView,
  type TrainPhase, type TrainPhone, type TrainTv, type Way,
} from './view.ts';

const PLAN_MS = 75_000;
const SWAP_MS = 25_000;
const REACH_MS = 8000;
const HAND = 7;
const BAG: Card[] = [
  'walk', 'walk', 'walk', 'climb', 'climb', 'grab', 'grab', 'grab', 'punch', 'punch', 'pie', 'pie', 'sheriff',
];
/** With more of them, a hand could be nothing but cream. */
const MOST_MESS = 4;
const PURSES = [200, 200, 300, 300, 400, 500];
const JEWEL = 600;
const BOX = 1000;
const TUNNELS: Slot[][] = ['ototo', 'ootot', 'otoot', 'ottoo', 'tooto', 'otott', 'ootto']
  .map((s) => [...s].map((c) => (c === 't' ? 'tunnel' : 'open')));
const COMMON: EventId[] = ['brake', 'cow', 'angry', 'grannies', 'bridge', 'lucky'];
const EVENT_LINES: Record<EventId, LineKey> = {
  brake: 'trainBrake', cow: 'trainCow', angry: 'trainAngry', grannies: 'trainGrannies', bridge: 'trainBridge',
  lucky: 'trainLucky', rich: 'trainRich', horses: 'trainHorses',
};
const EVENT_SOUNDS: Record<EventId, Sfx> = {
  brake: 'tram', cow: 'crash', angry: 'alarm', grannies: 'boo', bridge: 'whistle', lucky: 'ding', rich: 'door', horses: 'whistle',
};

interface Loot { id: number; kind: LootKind; value: number }
interface Placed extends Loot { car: number; roof: boolean }
interface Bandit {
  player: Player;
  car: number;
  roof: boolean;
  mess: number;
  pies: number;
  loot: Loot[];
  hand: HandCard[];
  /** What the phone shows so far, in case the time is up. */
  draft: Planned[];
  plan?: Planned[];
  late: boolean;
  settled: boolean;
}
type Place = Pick<Bandit, 'car' | 'roof'>;

const together = (a: Place, b: Place) => a.car === b.car && a.roof === b.roof;
const best = <T extends Loot>(loot: T[]) => loot.reduce<T | undefined>((top, l) => (top && top.value >= l.value ? top : l), undefined);

class TrainGame extends TurnGame implements Game {
  private phase: 'intro' | TrainPhase | 'final' = 'intro';
  private round = 0;
  private rounds: number;
  private cars: number;
  private seats: Bandit[];
  private order: Bandit[];
  private events: EventId[];
  private slots: Slot[] = [];
  private sheriff: number;
  private loot: Placed[] = [];
  private lastLoot = 0;
  /** Counts the cards of all plans in the order of play. */
  private cursor = -1;
  private announced = -1;
  private now?: StepView;
  private steps = 0;
  private reach?: { bandit: Bandit; most: number; way: Way; card: Planned };
  private scores: Scoreboard;

  constructor(ctx: GameContext) {
    super(ctx);
    const count = ctx.players.length;
    this.cars = Math.max(3, count);
    this.rounds = count === 3 ? 6 : 5;
    this.sheriff = this.cars;
    this.scores = new Scoreboard(ctx.players);
    this.seats = shuffle(ctx.players).map((player, i) => ({
      player, car: i % 2, roof: false, mess: 0, pies: 0, loot: [], hand: [], draft: [], late: false, settled: false,
    }));
    this.order = this.seats;
    this.events = shuffle(COMMON).slice(0, this.rounds - 2);
    this.events.splice(1, 0, 'rich');
    this.events.push('horses');
    for (let car = 0; car < this.cars; car++) {
      this.addLoot('purse', car);
      this.addLoot('purse', car);
      if (car % 2 || car === this.cars - 1) this.addLoot('jewel', car);
    }
    this.addLoot('box', this.cars);
  }

  private addLoot(kind: LootKind, car: number) {
    const value = kind === 'box' ? BOX : kind === 'jewel' ? JEWEL : pick(PURSES);
    this.loot.push({ id: ++this.lastLoot, kind, value, car, roof: false });
  }

  private banditOf = (player: Player) => this.seats.find((b) => b.player === player)!;
  private money = (b: Bandit) => this.scores.of(b.player);
  private others = (b: Bandit) => this.order.filter((o) => o !== b);
  private richest = (list: Bandit[]) => list.reduce((top, b) => (this.money(b) > this.money(top) ? b : top));

  /** With few players there is more to see in every step. */
  private get pace() {
    return this.order.length < 5 ? 2300 : 1900;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('whistle');
    this.ctx.say('trainIntro');
    this.step.hold(() => this.nextRound());
  }

  private nextRound() {
    this.round++;
    const first = (this.round - 1) % this.seats.length;
    this.order = [...this.seats.slice(first), ...this.seats.slice(0, first)];
    this.slots = pick(TUNNELS);
    this.cursor = -1;
    this.announced = -1;
    this.now = undefined;
    this.scores.newRound();
    for (const b of this.seats) this.deal(b);
    this.phase = 'plan';
    this.ctx.music('west');
    this.ctx.sfx('whistle');
    this.collect(PLAN_MS + this.ctx.say(this.round === this.rounds ? 'trainLast' : 'trainRound'), () => this.showOpen());
  }

  private deal(b: Bandit) {
    const bag = [...BAG, ...Array<Card>(b.mess).fill('messy')].map((card, i) => ({ id: `${card}${i}`, card }));
    do b.hand = shuffle(bag).slice(0, HAND);
    while (!['walk', 'grab'].every((card) => b.hand.some((c) => c.card === card)));
    const rank = (c: HandCard) => (c.card === 'messy' ? BAG.length : BAG.indexOf(c.card));
    b.hand.sort((x, y) => rank(x) - rank(y));
    b.draft = [];
    b.plan = undefined;
    b.late = false;
    b.settled = false;
  }

  private showOpen() {
    this.stop();
    for (const b of this.seats) {
      if (b.plan) continue;
      b.late = true;
      b.plan = this.advice(b, b.draft, 30);
    }
    this.phase = 'swap';
    this.ctx.sfx('card');
    this.collect(SWAP_MS + this.ctx.say('trainSwap'), () => this.depart());
  }

  private depart() {
    this.stop();
    this.phase = 'play';
    this.ctx.sfx('whistle');
    this.show({ kind: 'ready' }, Math.max(1800, this.ctx.say('trainDepart') + 200));
  }

  /** Shows what has just happened, and then goes on. */
  private show(step: Omit<StepView, 'n'>, ms: number, next = () => this.goOn()) {
    this.stop();
    this.now = { n: ++this.steps, ...step };
    this.step.after(ms, next);
    this.ctx.push();
  }

  private quip(chance: number, key: LineKey, ...about: Bandit[]) {
    if (!this.ctx.talking() && Math.random() < chance) this.ctx.say(key, ...about.map((b) => nameOf(b.player)));
  }

  private get slot() {
    return Math.floor(this.cursor / this.order.length);
  }

  private goOn() {
    this.stop();
    const caught = this.seats.filter((b) => !b.roof && b.car === this.sheriff);
    if (caught.length) {
      this.catch(caught);
      return;
    }
    if (this.phase === 'event') {
      this.endRound();
      return;
    }
    const next = Math.floor((this.cursor + 1) / this.order.length);
    if (next >= SLOTS) {
      this.startEvent();
      return;
    }
    if (next > this.announced) {
      this.announced = next;
      const tunnel = this.slots[next] === 'tunnel';
      this.ctx.sfx(tunnel ? 'tram' : 'card');
      this.show({ kind: 'slot', slot: next, tunnel }, tunnel ? 1500 : 1200);
      return;
    }
    this.cursor++;
    const b = this.order[this.cursor % this.order.length];
    this.play(b, b.plan![this.slot]);
  }

  private catch(caught: Bandit[]) {
    for (const b of caught) {
      b.roof = true;
      this.smear(b);
      this.ctx.buzz(b.player, 400);
    }
    this.ctx.sfx('splash');
    this.quip(0.8, 'trainCaught', caught[0]);
    this.show({ kind: 'caught', ids: caught.map((b) => b.player.id), car: this.sheriff }, this.pace + 200);
  }

  private smear(b: Bandit) {
    b.mess = Math.min(MOST_MESS, b.mess + 1);
  }

  private play(b: Bandit, card: Planned) {
    const base = { id: b.player.id, card, car: b.car, roof: b.roof };
    const nothing = (kind: 'grabNothing' | 'punchNothing' | 'pieMiss' | 'bump') => {
      this.ctx.sfx(kind === 'bump' ? 'clang' : pick<Sfx>(['trombone', 'whoosh', 'pop']));
      this.quip(0.6, kind === 'bump' ? 'trainBump' : 'trainNothing');
      this.show({ ...base, kind }, this.pace);
    };
    switch (card.card) {
      case 'walk': {
        const way = card.way!;
        const most = Math.min(b.roof ? RUN : 1, way > 0 ? this.cars - b.car : b.car);
        if (!most) nothing('bump');
        else if (most === 1) this.walk(b, card, 1);
        else this.askReach(b, card, most, way);
        return;
      }
      case 'climb':
        b.roof = !b.roof;
        this.ctx.sfx('rattle');
        this.show({ ...base, kind: 'climb', roof: b.roof }, this.pace - 300);
        return;
      case 'grab': {
        const found = best(this.loot.filter((l) => together(l, b)));
        if (!found) {
          nothing('grabNothing');
          return;
        }
        this.take(b, found);
        this.ctx.sfx(found.kind === 'box' ? 'good' : 'coin');
        if (found.kind === 'box') this.ctx.say('trainBox', nameOf(b.player));
        else this.quip(0.45, 'trainGrab', b);
        this.show({ ...base, kind: 'grab', loot: { kind: found.kind, value: found.value } }, this.pace + (found.kind === 'box' ? 1200 : 0));
        return;
      }
      case 'punch': {
        const near = this.others(b).filter((o) => together(o, b));
        if (!near.length) {
          nothing('punchNothing');
          return;
        }
        const victim = this.richest(near);
        const loot = best(victim.loot);
        if (loot) this.drop(victim, loot);
        victim.car += victim.car ? -1 : 1;
        this.ctx.sfx('punch');
        this.ctx.buzz(victim.player, 400);
        this.quip(0.7, 'trainPunch', victim);
        this.show({ ...base, kind: 'punch', ids: [victim.player.id], loot, car: victim.car }, this.pace + 400);
        return;
      }
      case 'pie': {
        const gap = (o: Bandit) => Math.abs(o.car - b.car);
        const seen = this.others(b).filter((o) => o.roof === b.roof && gap(o) && (b.roof || gap(o) === 1));
        if (!seen.length) {
          nothing('pieMiss');
          return;
        }
        const nearest = Math.min(...seen.map(gap));
        const victim = this.richest(seen.filter((o) => gap(o) === nearest));
        b.pies++;
        this.smear(victim);
        this.ctx.sfx('splash');
        this.ctx.buzz(victim.player, 400);
        this.quip(0.7, 'trainPie', victim);
        this.show({ ...base, kind: 'pie', ids: [victim.player.id] }, this.pace + 200);
        return;
      }
      case 'sheriff': {
        const wanted = this.sheriff + card.way!;
        const turned = wanted < 0 || wanted > this.cars;
        this.sheriff = turned ? this.sheriff - card.way! : wanted;
        this.ctx.sfx('stomp');
        this.quip(0.6, 'trainSheriff');
        this.show({ ...base, kind: 'sheriff', car: this.sheriff, turned }, this.pace);
        return;
      }
      case 'messy':
        b.mess = Math.max(0, b.mess - 1);
        this.ctx.sfx('slime');
        this.quip(0.6, 'trainWipe');
        this.show({ ...base, kind: 'wipe' }, this.pace - 300);
    }
  }

  private take(b: Bandit, found: Placed) {
    this.loot = this.loot.filter((l) => l !== found);
    b.loot.push({ id: found.id, kind: found.kind, value: found.value });
    this.scores.award(b.player, found.value);
  }

  /** Leaves it where the bandit is now. */
  private drop(b: Bandit, loot: Loot) {
    b.loot = b.loot.filter((l) => l !== loot);
    this.loot.push({ ...loot, car: b.car, roof: b.roof });
    this.scores.award(b.player, -loot.value);
  }

  private walk(b: Bandit, card: Planned, far: number) {
    b.car += card.way! * far;
    this.reach = undefined;
    this.ctx.sfx(b.roof ? 'whoosh' : 'door');
    this.show({ kind: 'walk', id: b.player.id, card, car: b.car, roof: b.roof }, this.pace - 300 + (far - 1) * 250);
  }

  private askReach(b: Bandit, card: Planned, most: number, way: Way) {
    this.reach = { bandit: b, most, way, card };
    this.now = { n: ++this.steps, kind: 'choose', id: b.player.id, card, car: b.car, roof: true };
    this.quip(0.35, 'trainReach', b);
    this.waitFor(b.player, REACH_MS, () => this.walk(b, card, this.bestReach()));
  }

  private bestReach() {
    const { bandit, most, way } = this.reach!;
    const worth = (far: number) => (best(this.loot.filter((l) => l.roof && l.car === bandit.car + way * far))?.value ?? 0) + Math.random();
    return Array.from({ length: most }, (_, i) => i + 1).reduce((top, far) => (worth(far) > worth(top) ? far : top));
  }

  private get event() {
    return this.events[this.round - 1];
  }

  private startEvent() {
    this.phase = 'event';
    this.cursor = SLOTS * this.order.length;
    this.ctx.sfx(EVENT_SOUNDS[this.event]);
    this.show({ kind: 'event', event: this.event }, Math.max(3200, this.ctx.say(EVENT_LINES[this.event]) + 300), () => this.applyEvent());
  }

  private applyEvent() {
    const { event, seats } = this;
    const up = seats.filter((b) => b.roof);
    let hit: Bandit[] = [];
    let sound: Sfx = 'pop';
    switch (event) {
      case 'brake':
        hit = up.filter((b) => b.car < this.cars);
        for (const b of hit) b.car++;
        sound = 'whoosh';
        break;
      case 'cow':
        hit = seats.filter((b) => b.loot.length);
        for (const b of hit) this.drop(b, b.loot.reduce((low, l) => (l.value < low.value ? l : low)));
        sound = 'coin';
        break;
      case 'angry':
      case 'grannies':
        hit = event === 'angry' ? seats.filter((b) => Math.abs(b.car - this.sheriff) <= 1) : seats.filter((b) => !b.roof);
        for (const b of hit) this.smear(b);
        sound = hit.length ? 'splash' : 'trombone';
        break;
      case 'bridge':
        hit = up;
        for (const b of hit) b.roof = false;
        sound = 'stomp';
        break;
      case 'lucky':
        hit = seats.filter((b) => !seats.some((o) => o !== b && together(o, b)) && this.loot.some((l) => together(l, b)));
        for (const b of hit) this.take(b, best(this.loot.filter((l) => together(l, b)))!);
        sound = 'coin';
        break;
      case 'rich':
        for (let car = 0; car < this.cars; car++) this.addLoot(car % 2 ? 'purse' : 'jewel', car);
        for (let car = 0; car < this.cars; car++) this.addLoot('purse', car);
        sound = 'coin';
        break;
      case 'horses':
        hit = seats.filter((b) => !b.car);
        for (const b of hit) this.scores.award(b.player, HORSES);
        sound = hit.length ? 'coin' : 'trombone';
    }
    for (const b of hit) this.ctx.buzz(b.player, 200);
    this.ctx.sfx(sound);
    this.show({ kind: 'after', event, ids: hit.map((b) => b.player.id) }, 3600);
  }

  private endRound() {
    if (this.round >= this.rounds) this.showBonus();
    else this.step.after(this.ctx.talking() + 300, () => this.nextRound());
  }

  private showBonus() {
    this.phase = 'bonus';
    this.ctx.music('none');
    const hits = Math.max(...this.seats.map((b) => b.pies));
    const winners = hits ? this.seats.filter((b) => b.pies === hits) : [];
    for (const b of winners) this.scores.award(b.player, PIE_BONUS);
    this.ctx.sfx(hits ? 'applause' : 'boo');
    const spoken = hits ? this.ctx.say('trainBonus', ...winners.map((b) => nameOf(b.player))) : this.ctx.say('trainNoPies');
    this.show({ kind: 'bonus', ids: winners.map((b) => b.player.id), hits }, Math.max(4500, spoken + 800), () => this.showFinal());
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'trainWinner', 'trainLoser');
  }

  /** The best of a few random plans, as far as this bandit can know. Keeps what is planned already. */
  private advice(b: Bandit, start: Planned[], tries: number): Planned[] {
    let top: Planned[] = [];
    let most = -Infinity;
    for (let i = 0; i < tries; i++) {
      const rest = shuffle(b.hand.filter((c) => !start.some((s) => s.id === c.id)));
      const plan = [...start, ...rest.map((c): Planned => (needsWay(c.card) ? { ...c, way: Math.random() < 0.5 ? 1 : -1 } : c))].slice(0, SLOTS);
      const worth = this.worth(b, plan);
      if (worth > most) [top, most] = [plan, worth];
    }
    return top;
  }

  private worth(b: Bandit, plan: Planned[]) {
    const me: Place = { car: b.car, roof: b.roof };
    let loot = [...this.loot];
    let { sheriff } = this;
    let sum = 0;
    plan.forEach(({ card, way }, i) => {
      const doubt = 1 - i * 0.12;
      if (card === 'walk') {
        const most = Math.min(me.roof ? RUN : 1, way! > 0 ? this.cars - me.car : me.car);
        me.car += way! * (most && 1 + Math.floor(Math.random() * most));
        if (!most) sum -= 100;
      } else if (card === 'climb') me.roof = !me.roof;
      else if (card === 'grab') {
        const found = best(loot.filter((l) => together(l, me)));
        sum += found ? found.value * doubt : -100;
        loot = loot.filter((l) => l !== found);
      } else if (card === 'punch') sum += this.others(b).some((o) => together(o, me)) ? 350 * doubt : -50;
      else if (card === 'pie') sum += this.others(b).some((o) => o.roof === me.roof && Math.abs(o.car - me.car) === 1) ? 250 * doubt : -50;
      else if (card === 'sheriff') sheriff = Math.max(0, Math.min(this.cars, sheriff + way!));
      else sum += 80;
      if (!me.roof && me.car === sheriff) {
        me.roof = true;
        sum -= 200;
      }
    });
    return sum + (this.round === this.rounds && !me.car ? HORSES : 0);
  }

  protected isDone(player: Player) {
    if (this.phase === 'plan') return !!this.banditOf(player).plan;
    if (this.phase === 'swap') return this.banditOf(player).settled;
    return super.isDone(player);
  }

  /** Undefined if it isn't a plan with cards that this bandit has. */
  private read(b: Bandit, value: unknown): Planned[] | undefined {
    if (!Array.isArray(value) || value.length > SLOTS) return;
    const plan: Planned[] = [];
    for (const item of value) {
      const card = b.hand.find((c) => c.id === item?.id);
      if (!card || plan.some((p) => p.id === card.id)) return;
      if (!needsWay(card.card)) plan.push(card);
      else if (item.way === 1 || item.way === -1) plan.push({ ...card, way: item.way });
      else return;
    }
    return plan;
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'intro' || this.phase === 'final' || !this.timer()) return;
    const b = this.banditOf(player);
    if (this.phase === 'plan' && !b.plan && (action === 'plan' || action === 'draft')) {
      const plan = this.read(b, value);
      if (!plan) return;
      if (action === 'draft') b.draft = plan;
      else if (plan.length === SLOTS) {
        b.plan = plan;
        this.submitted();
      }
    }
    if (this.phase === 'swap' && !b.settled) {
      if (action === 'swap') {
        const slot = (value as { slot?: number } | undefined)?.slot;
        const [card] = this.read(b, [(value as { card?: unknown } | undefined)?.card]) ?? [];
        if (!card || this.slots[slot as number] !== 'tunnel' || b.plan!.some((p) => p.id === card.id)) return;
        b.plan![slot as number] = card;
      } else if (action !== 'keep') return;
      b.settled = true;
      this.submitted();
    }
    if (action === 'run' && this.reach && this.mayAct(player)) {
      const { bandit, card, most } = this.reach;
      if (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= most) this.walk(bandit, card, value as number);
    }
  }

  autoplay(player: Player) {
    if (this.phase === 'intro' || this.phase === 'final') return;
    const b = this.banditOf(player);
    if (this.phase === 'plan' && Math.random() < 0.08) this.action(player, 'plan', this.advice(b, [], 12));
    else if (this.phase === 'swap' && Math.random() < 0.2) {
      const spare = b.hand.find((c) => c.card !== 'messy' && !b.plan!.some((p) => p.id === c.id));
      if (spare && Math.random() < 0.3) this.action(player, 'swap', { slot: this.slots.indexOf('tunnel'), card: { ...spare, way: pick([1, -1]) } });
      else this.action(player, 'keep', undefined);
    } else if (this.reach?.bandit === b && Math.random() < 0.5) this.action(player, 'run', this.bestReach());
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'plan' || this.phase === 'swap' || this.phase === 'play' ? [
        { id: 'round', label: 'Ends the round' },
        { id: 'last', label: 'Ends the last round' },
        { id: 'box', label: 'Has the strongbox', player: true },
        { id: 'messy', label: 'Gets a pie', player: true },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    const b = player && this.banditOf(player);
    if (action === 'game' && player) {
      this.scores.putFirst(player, 100);
      this.showFinal();
    }
    if (this.phase === 'intro' || this.phase === 'event' || this.phase === 'bonus') return;
    if (action === 'round' || action === 'last') {
      if (action === 'last') this.round = this.rounds;
      this.reach = undefined;
      this.startEvent();
    }
    if (action === 'messy' && b) this.smear(b);
    if (action === 'box' && b) {
      const box = this.loot.find((l) => l.kind === 'box');
      if (box) this.take(b, box);
    }
    this.ctx.push();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private banditView(b: Bandit): BanditView {
    const at = this.order.indexOf(b);
    const played = (slot: number) => slot * this.order.length + at <= this.cursor;
    return {
      id: b.player.id,
      car: b.car,
      roof: b.roof,
      money: this.money(b),
      mess: b.mess,
      pies: b.pies,
      ready: this.phase === 'plan' ? !!b.plan : this.phase === 'swap' && b.settled,
      plan: this.phase === 'plan' || !b.plan ? [] : b.plan.map((c, slot) => (this.slots[slot] === 'open' || played(slot) ? c : 'hidden')),
    };
  }

  tvView(): SceneView<TrainTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.scores.tv() };
    const turn = this.phase === 'play' && this.cursor >= 0 && this.announced === this.slot ? this.order[this.cursor % this.order.length] : undefined;
    return {
      scene: 'train',
      timer: this.timer(),
      data: {
        ...this.scores.tv(),
        phase: this.phase,
        kind: this.now?.kind,
        round: this.round,
        rounds: this.rounds,
        event: this.event,
        slots: this.slots,
        cars: this.cars,
        sheriff: this.sheriff,
        bandits: this.order.map((b) => this.banditView(b)),
        loot: this.loot,
        step: this.now,
        now: turn && { id: turn.player.id, slot: this.slot },
      } satisfies TrainTv,
    };
  }

  playerView(player: Player): SceneView<TrainPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.scores.phone(player) };
    const b = this.banditOf(player);
    const reach = this.reach?.bandit === b ? this.reach : undefined;
    return {
      scene: this.phase === 'plan' ? `plan-${this.round}` : this.phase === 'swap' ? `swap-${this.round}` : 'watch',
      timer: this.phase === 'plan' || this.phase === 'swap' || reach ? this.timer() : undefined,
      data: {
        ...this.scores.phone(player),
        phase: this.phase,
        kind: this.now?.kind,
        round: this.round,
        event: this.event,
        slots: this.slots,
        cars: this.cars,
        sheriff: this.sheriff,
        car: b.car,
        roof: b.roof,
        mess: b.mess,
        pies: b.pies,
        turn: this.order.indexOf(b) + 1,
        hand: b.hand,
        plan: b.plan,
        late: b.late,
        maySwap: this.phase === 'swap' && !b.settled,
        reach: reach && { most: reach.most, way: reach.way },
        step: this.now,
        slot: this.phase === 'play' && this.announced >= 0 ? this.announced : undefined,
      } satisfies TrainPhone,
    };
  }
}

export const train: GameDefinition = {
  id: 'train',
  name: 'The Worst Train Robbery',
  tagline: 'A perfect plan. Several, in fact.',
  inspiredBy: 'Colt Express',
  min: 3,
  max: 6,
  minutes: 15,
  party: 'rivals',
  tags: ['kids', 'board', 'cards'],
  intro: 'trainIntro',
  create: (ctx) => new TrainGame(ctx),
};
