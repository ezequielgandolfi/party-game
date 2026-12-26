import type { LineKey } from '../../narration/lines.ts';
import { Offers, Purses } from '../../server/deals.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { ScorePhone, ScoresTv } from '../common/view.ts';
import {
  CONTRABAND, FINE, GUESS_PAYS, HAND, isLegal, LEGAL, MOST_BONUS, MOST_PACKED, MOST_SWAPS, SORRY, sorted, START_COINS, WANTED_REWARD, worthOf,
  type Contraband, type CustomsCard, type CustomsPhase, type CustomsPhone, type CustomsTv, type Good, type Guess, type Legal, type Move, type Verdict,
} from './view.ts';

const PACK_MS = 75_000;
/** Shorter with more suitcases per round, so it doesn't take longer than 20 minutes. */
const deskMs = (players: number) => [45_000, 45_000, 30_000, 22_000][players - 3];
/** The passenger gets this long to talk before the officer can decide without a bribe. */
const LISTEN_MS = 5000;
const LEGAL_CHANCE = 0.68;

const CLAIMS: Record<Legal, LineKey> = { sock: 'customsSock', duck: 'customsDuck', cheese: 'customsCheese', gnome: 'customsGnome' };
const VERDICTS: Record<Verdict, LineKey> = { open: 'customsOpen', free: 'customsFree', bribe: 'customsBribe', late: 'customsLate' };

const draw = (): Good => pick<Good>(Math.random() < LEGAL_CHANCE ? LEGAL : CONTRABAND);

interface Packed {
  kind: Legal;
  items: Good[];
}

interface Seat {
  hand: CustomsCard[];
  swapped: boolean;
  packed?: Packed;
  /** Suitcases that went through without being opened. */
  closed: Packed[];
  seen: Good[];
}

interface Desk extends Packed {
  player: Player;
  peeker: Player;
  saw: Good;
  /** The order in which they come out. */
  order: Good[];
  out: number;
  guesses: Map<Player, Guess>;
  verdict?: Verdict;
}

class CustomsGame extends TurnGame implements Game {
  private phase: 'intro' | CustomsPhase | 'final' = 'intro';
  private seats = new Map<Player, Seat>();
  private purses: Purses;
  private offers: Offers;
  private officers: Player[];
  private round = 0;
  private wanted?: Contraband;
  private desk?: Desk;
  private queue: Player[] = [];
  private heard = false;
  private unlock = new Step(this.ctx.clock);
  private moves: Move[] = [];
  private settled = false;
  private stall?: { player: Player; open: boolean };
  private most?: Legal;
  private scoreboard: Scoreboard;
  private cardId = 0;

  constructor(ctx: GameContext) {
    super(ctx);
    this.purses = new Purses(ctx.players, START_COINS);
    this.offers = new Offers(this.purses);
    this.scoreboard = new Scoreboard(ctx.players);
    for (const p of ctx.players) this.seats.set(p, { hand: this.cards(HAND), swapped: false, closed: [], seen: [] });
    const order = shuffle([...ctx.players]);
    this.officers = ctx.players.length === 3 ? [...order, ...order] : order;
  }

  private cards = (count: number): CustomsCard[] => Array.from({ length: count }, () => ({ id: this.cardId++, good: draw() }));
  private seat = (player: Player) => this.seats.get(player)!;
  private get officer() { return this.officers[Math.max(0, this.round - 1)]; }
  private stock = (player: Player) => {
    const { closed, seen } = this.seat(player);
    return sorted([...seen, ...closed.flatMap((b) => b.items)]);
  };

  protected isDone(player: Player) {
    if (this.phase !== 'pack') return super.isDone(player);
    return player === this.officer ? !!this.wanted : !!this.seat(player).packed;
  }

  protected stop() {
    super.stop();
    this.unlock.cancel();
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('customsIntro');
    this.step.hold(() => this.startRound());
  }

  private startRound() {
    this.stop();
    this.round++;
    this.phase = 'pack';
    this.wanted = this.desk = undefined;
    this.moves = [];
    for (const seat of this.seats.values()) {
      seat.swapped = false;
      seat.packed = undefined;
      seat.hand.push(...this.cards(HAND - seat.hand.length));
    }
    this.ctx.music('lounge');
    this.ctx.sfx('ding');
    const spoken = this.ctx.say('customsOfficer', nameOf(this.officer));
    this.collect(PACK_MS + spoken, () => this.showWanted());
  }

  private pack(player: Player, ids: number[], kind: Legal) {
    const seat = this.seat(player);
    seat.packed = { kind, items: seat.hand.filter((c) => ids.includes(c.id)).map((c) => c.good) };
    seat.hand = seat.hand.filter((c) => !ids.includes(c.id));
  }

  /** For whoever didn't: the biggest honest suitcase, if there is one. */
  private packFor(player: Player) {
    const { hand } = this.seat(player);
    const of = (kind: Legal) => hand.filter((c) => c.good === kind);
    const kind = [...LEGAL].sort((a, b) => of(b).length - of(a).length)[0];
    this.pack(player, (of(kind).length ? of(kind) : hand.slice(0, 1)).slice(0, MOST_PACKED).map((c) => c.id), kind);
  }

  private showWanted() {
    const { players } = this.ctx;
    this.wanted ??= pick(CONTRABAND);
    const at = players.indexOf(this.officer);
    this.queue = [...players.slice(at + 1), ...players.slice(0, at)];
    for (const p of this.queue) if (!this.seat(p).packed) this.packFor(p);
    this.phase = 'wanted';
    this.ctx.music('sneak');
    this.ctx.sfx('stamp');
    this.step.after(Math.max(3500, this.ctx.say('customsWanted') + 500), () => this.nextBag());
    this.ctx.push();
  }

  private nextBag() {
    this.stop();
    this.moves = [];
    this.offers.clear();
    const line = this.ctx.players.filter((p) => p !== this.officer);
    const player = this.queue.shift();
    if (!player) {
      if (this.round < this.officers.length) this.startRound();
      else this.startStalls();
      return;
    }
    const packed = this.seat(player).packed!;
    const hidden = packed.items.filter((g) => g !== packed.kind);
    this.desk = {
      ...packed, player, saw: pick(packed.items), out: 0, guesses: new Map(),
      peeker: line[(line.indexOf(player) + 1) % line.length],
      order: [...packed.items.filter((g) => g === packed.kind), ...sorted(hidden)],
    };
    this.phase = 'desk';
    this.heard = this.settled = false;
    this.ctx.music('sneak');
    this.ctx.sfx('whoosh');
    const spoken = this.ctx.say(CLAIMS[packed.kind], nameOf(player));
    this.waitFor(this.officer, deskMs(this.ctx.players.length), () => this.decide('late'));
    this.unlock.after(spoken + LISTEN_MS, () => {
      this.heard = true;
      this.ctx.push();
    });
  }

  /** Runs the steps one by one. Each changes something, and returns how long to look at it. */
  private play(steps: (() => number)[], then: () => void) {
    const [first, ...rest] = steps;
    if (!first) {
      then();
      return;
    }
    this.moves = [];
    const ms = first();
    this.step.after(ms, () => this.play(rest, then));
    this.ctx.push();
  }

  private pay(from: Player | undefined, to: Player | undefined, amount: number) {
    const paid = from ? this.purses.pay(from, to, amount) : amount;
    if (!from && to) this.purses.add(to, paid);
    this.moves.push({ from: from?.id, to: to?.id, amount: paid });
  }

  private decide(verdict: Verdict, bribe = 0) {
    this.stop();
    this.offers.clear();
    const desk = this.desk!;
    const { player, kind, items, order } = desk;
    const seat = this.seat(player);
    const { officer } = this;
    const hidden = items.filter((g) => g !== kind);
    const opened = verdict === 'open';
    desk.verdict = verdict;
    seat.packed = undefined;

    const announce = () => {
      this.phase = 'verdict';
      if (opened) this.ctx.sfx('drumroll');
      else {
        this.ctx.sfx(verdict === 'bribe' ? 'till' : 'stamp');
        seat.closed.push({ kind, items });
      }
      // The money of a bribe has already moved.
      if (verdict === 'bribe') this.moves = [{ from: player.id, to: officer.id, amount: bribe }];
      const spoken = this.ctx.say(VERDICTS[verdict]) + 300;
      if (opened) return Math.max(2200, spoken);
      return desk.guesses.size ? 2000 : Math.max(3000, spoken);
    };
    const unlatch = () => {
      this.phase = 'open';
      this.ctx.music('none');
      this.ctx.sfx('latch');
      return 1300;
    };
    const comesOut = (good: Good, i: number) => () => {
      desk.out = i + 1;
      this.ctx.sfx(good === kind ? 'pop' : i === order.length - 1 ? 'alarm' : 'boo');
      // The last one takes longer whatever it is, so that the wait says nothing.
      return i === order.length - 1 ? 1400 : i === order.length - 2 ? 1900 : 900;
    };
    const result = () => {
      this.phase = 'result';
      seat.seen.push(...items.filter((g) => g === kind));
      if (hidden.length) this.pay(player, officer, FINE * hidden.length);
      else this.pay(officer, player, SORRY * items.length);
      this.ctx.sfx(hidden.length ? 'damage' : 'applause');
      this.ctx.buzz(hidden.length ? player : officer, 400);
      return Math.max(3800, this.ctx.say(hidden.length ? 'customsCaught' : 'customsHonest', nameOf(hidden.length ? player : officer)) + 500);
    };
    const reward = () => {
      this.phase = 'reward';
      this.pay(undefined, officer, WANTED_REWARD);
      this.ctx.sfx('till');
      return Math.max(3000, this.ctx.say('customsFound') + 300);
    };
    const settle = () => {
      this.phase = 'guesses';
      this.settled = true;
      const answer: Guess = opened && hidden.length ? 'yes' : 'no';
      const right = [...desk.guesses].filter(([, guess]) => guess === answer);
      for (const [p] of right) this.pay(undefined, p, GUESS_PAYS[answer]);
      if (right.length) this.ctx.sfx('coin');
      return Math.max(2000, this.ctx.talking() + 300);
    };
    this.play([
      announce,
      ...(opened ? [unlatch, ...order.map(comesOut), result] : []),
      ...(opened && hidden.includes(this.wanted!) ? [reward] : []),
      ...(desk.guesses.size ? [settle] : []),
    ], () => this.nextBag());
  }

  /** The end: what really was in the suitcases that nobody opened, starting with the least. */
  private startStalls() {
    this.desk = undefined;
    this.ctx.music('swing');
    const hiddenWorth = (p: Player) => worthOf(this.seat(p).closed.flatMap((b) => b.items.filter((g) => g !== b.kind)));
    const order = [...this.ctx.players].sort((a, b) => hiddenWorth(a) - hiddenWorth(b));
    const steps = order.flatMap((player, i) => [() => {
      this.phase = 'stall';
      this.stall = { player, open: false };
      this.ctx.sfx('drumroll');
      return i ? 1800 : Math.max(2500, this.ctx.say('customsStalls') + 300);
    }, () => {
      this.stall = { player, open: true };
      this.pay(undefined, player, worthOf(this.stock(player)));
      this.ctx.sfx('latch');
      const line = hiddenWorth(player) ? 'customsSmuggler' : 'customsSaint';
      return Math.max(5500, this.ctx.say(line, nameOf(player)) + 1200);
    }]);
    const bonuses = LEGAL.map((good, i) => () => {
      this.phase = 'most';
      this.stall = undefined;
      this.most = good;
      const counts = this.countsOf(good);
      const top = Math.max(...counts.map((c) => c.count));
      if (top) for (const c of counts) if (c.count === top) this.pay(undefined, c.player, MOST_BONUS);
      this.ctx.sfx('till');
      return Math.max(3200, (i ? 0 : this.ctx.say('customsMost')) + 500);
    });
    this.play([...steps, ...bonuses], () => this.showFinal());
  }

  private countsOf = (good: Legal) =>
    this.ctx.players.map((player) => ({ player, count: this.stock(player).filter((g) => g === good).length })).sort((a, b) => b.count - a.count);

  private showFinal() {
    this.stop();
    this.moves = [];
    this.phase = 'final';
    for (const p of this.ctx.players) this.scoreboard.award(p, this.purses.of(p));
    this.scoreboard.newRound();
    this.scoreboard.finale(this.ctx, this.step, 'customsWinner', 'customsLoser');
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'pack' && this.timer()) this.packing(player, action, value);
    else if (this.phase === 'desk' && this.timer()) this.talking(player, action, value);
  }

  private packing(player: Player, action: string, value: unknown) {
    const seat = this.seat(player);
    if (this.isDone(player)) return;
    if (player === this.officer) {
      if (action !== 'wanted' || !CONTRABAND.includes(value as Contraband)) return;
      this.wanted = value as Contraband;
      this.submitted();
      return;
    }
    const { cards, kind } = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
    if (!Array.isArray(cards) || new Set(cards).size !== cards.length || !cards.every((id) => seat.hand.some((c) => c.id === id))) return;
    if (action === 'swap' && !seat.swapped && cards.length <= MOST_SWAPS) {
      seat.swapped = true;
      seat.hand = [...seat.hand.filter((c) => !cards.includes(c.id)), ...this.cards(cards.length)];
      this.ctx.push();
    } else if (action === 'pack' && cards.length && cards.length <= MOST_PACKED && LEGAL.includes(kind as Legal)) {
      this.pack(player, cards, kind as Legal);
      this.submitted();
    }
  }

  private talking(player: Player, action: string, value: unknown) {
    const desk = this.desk!;
    if (player === desk.player) {
      if (action !== 'offer') return;
      if (value === 0) this.offers.withdraw(player);
      else if (!this.offers.make(player, this.officer, value)) return;
      this.ctx.push();
    } else if (player === this.officer) {
      if (action === 'open' && this.heard) this.decide('open');
      else if (action === 'free' && this.heard) this.decide('free');
      else if (action === 'take' || action === 'refuse') {
        const offer = this.offers.answer(player, value, action === 'take');
        if (offer?.state === 'taken') this.decide('bribe', offer.amount);
        else if (offer) this.ctx.push();
      }
    } else if (action === 'guess' && (value === 'yes' || value === 'no')) {
      desk.guesses.set(player, value);
      this.ctx.push();
    }
  }

  autoplay(player: Player) {
    if (!this.timer()) return;
    if (this.phase === 'pack') this.autoPack(player);
    else if (this.phase === 'desk') this.autoTalk(player);
  }

  private autoPack(player: Player) {
    if (this.isDone(player) || Math.random() > 0.15) return;
    if (player === this.officer) {
      this.action(player, 'wanted', pick(CONTRABAND));
      return;
    }
    const { hand, swapped } = this.seat(player);
    const of = (kind: Legal) => hand.filter((c) => c.good === kind);
    const kind = [...LEGAL].sort((a, b) => worthOf(of(b).map((c) => c.good)) - worthOf(of(a).map((c) => c.good)))[0];
    const illegal = hand.filter((c) => !isLegal(c.good));
    if (!swapped) {
      const cards = hand.filter((c) => isLegal(c.good) && c.good !== kind).slice(0, MOST_SWAPS).map((c) => c.id);
      this.action(player, 'swap', { cards });
      return;
    }
    const honest = of(kind).length > 0 && (!illegal.length || Math.random() < 0.45);
    const chosen = honest ? of(kind) : [...illegal.slice(0, pick([1, 2, 3])), ...of(kind)];
    this.action(player, 'pack', { kind, cards: (chosen.length ? chosen : hand).slice(0, MOST_PACKED).map((c) => c.id) });
  }

  private autoTalk(player: Player) {
    const desk = this.desk!;
    if (Math.random() > 0.2) return;
    if (player === desk.player) {
      const lies = desk.items.some((g) => g !== desk.kind);
      const already = this.offers.open()[0]?.amount ?? 0;
      const amount = Math.min(this.offers.free(player, this.officer), already + pick(lies ? [2, 3, 4] : [0, 0, 1, 2]));
      if (amount > already && amount < 10) this.action(player, 'offer', amount);
    } else if (player === this.officer) {
      const [offer] = this.offers.open();
      if (!this.heard) return;
      if (offer && Math.random() < 0.3 + offer.amount / 15) this.action(player, 'take', offer.id);
      else if (offer && Math.random() < 0.4) this.action(player, 'refuse', offer.id);
      else if (Math.random() < 0.5) this.action(player, Math.random() < 0.65 ? 'open' : 'free', undefined);
    } else if (!desk.guesses.has(player)) {
      const sure = player === desk.peeker && desk.saw !== desk.kind;
      this.action(player, 'guess', sure || Math.random() < 0.3 ? 'yes' : 'no');
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const actions: DevAction[] = [];
    if (this.phase === 'pack') actions.push({ id: 'packed', label: 'Everybody packs' });
    if (this.phase === 'desk') {
      actions.push({ id: 'honest', label: 'Opened, and honest' }, { id: 'caught', label: 'Opened, and caught' }, { id: 'bribe', label: 'Takes 5 coins' });
    }
    return [...actions, { id: 'stalls', label: 'Go to the end' }, { id: 'game', label: 'Wins the game', player: true }];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    if (action === 'packed' && this.phase === 'pack') this.step.fire();
    else if (this.phase === 'desk' && ['honest', 'caught', 'bribe'].includes(action)) {
      const desk = this.desk!;
      if (action === 'bribe') {
        this.decide('bribe', this.purses.pay(desk.player, this.officer, 5));
        return;
      }
      desk.items = action === 'honest' ? [desk.kind, desk.kind, desk.kind] : [desk.kind, desk.kind, this.wanted!];
      desk.order = desk.items;
      this.decide('open');
    } else if (action === 'stalls') {
      this.stop();
      this.moves = [];
      this.startStalls();
    } else if (action === 'game' && player) {
      this.stop();
      const best = Math.max(...this.ctx.players.map(this.purses.of));
      this.purses.add(player, best - this.purses.of(player) + 5);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private shared(): CustomsTv {
    const { desk, phase, stall, most } = this;
    return {
      phase: phase as CustomsPhase,
      round: this.round,
      rounds: this.officers.length,
      officer: this.officer.id,
      seats: this.ctx.players.map((p) => ({ id: p.id, coins: this.purses.of(p), closed: this.seat(p).closed.length, seen: sorted(this.seat(p).seen) })),
      ready: phase === 'pack' ? this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id) : [],
      wanted: phase === 'pack' ? undefined : this.wanted,
      bag: desk && {
        id: desk.player.id, kind: desk.kind, count: desk.items.length, items: desk.order.slice(0, desk.out),
        peeker: desk.peeker.id, guessed: [...desk.guesses.keys()].map((p) => p.id),
      },
      queue: this.queue.map((p) => p.id),
      heard: this.heard,
      verdict: desk?.verdict,
      moves: this.moves,
      guesses: desk && this.settled ? Object.fromEntries([...desk.guesses].map(([p, guess]) => [p.id, guess])) : undefined,
      stall: stall && {
        id: stall.player.id,
        bags: this.seat(stall.player).closed.map(({ kind, items }) => ({ kind, count: items.length, items: stall.open ? sorted(items) : undefined })),
        seen: sorted(this.seat(stall.player).seen),
        worth: stall.open ? worthOf(this.stock(stall.player)) : undefined,
      },
      most: phase === 'most' && most ? { good: most, counts: this.countsOf(most).map(({ player, count }) => ({ id: player.id, count })) } : undefined,
    };
  }

  tvView(): SceneView<CustomsTv | ScoresTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.scoreboard.tv() };
    return { scene: 'hall', timer: this.timer(), data: this.shared() };
  }

  playerView(player: Player): SceneView<CustomsPhone | ScorePhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.scoreboard.phone(player) };
    const { desk } = this;
    const seat = this.seat(player);
    const role = player === this.officer ? 'officer' : player === desk?.player ? 'passenger' : player === desk?.peeker ? 'peeker' : 'other';
    const deciding = this.phase === 'desk';
    return {
      scene: 'hall',
      timer: this.timer(),
      data: {
        ...this.shared(),
        role,
        hand: seat.hand,
        swapped: seat.swapped,
        packed: seat.packed && { ...seat.packed, items: sorted(seat.packed.items) },
        chosen: role === 'officer' ? this.wanted : undefined,
        saw: deciding && role === 'peeker' ? desk!.saw : undefined,
        guess: desk?.guesses.get(player),
        offers: deciding && (role === 'officer' || role === 'passenger') ? this.offers.phone(player) : undefined,
        stock: this.stock(player),
      } satisfies CustomsPhone,
    };
  }
}

export const customs: GameDefinition = {
  id: 'customs',
  name: 'Nothing to Declare',
  tagline: 'Just cheese, officer. Heavy cheese.',
  inspiredBy: 'Sheriff of Nottingham',
  min: 3,
  max: 6,
  minutes: 15,
  party: 'rivals',
  tags: ['lies', 'money', 'cards'],
  intro: 'customsIntro',
  create: (ctx) => new CustomsGame(ctx),
};
