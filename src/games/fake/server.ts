import { Purses } from '../../server/deals.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { ScorePhone, ScoresTv } from '../common/view.ts';
import { ARTISTS, KINDS, PAINTINGS, type AuctionKind, type Painting } from './paintings.ts';
import {
  PAYS, SETUP, START_MONEY,
  type CountTv, type FakePhase, type FakePhone, type FakeTv, type HungView, type Lot, type SaleView, type SeasonStep,
  type SeasonTv,
} from './view.ts';

const CHOOSE_MS = 25_000;
/** The first choices, when everything on the phone is new. */
const FIRST_MS = 40_000;
const PITCH_MS = 25_000;
const SECRET_MS = 25_000;
const ANSWER_MS = 15_000;
const DOUBT_MS = 15_000;
const OPEN_MS = 18_000;
const REBID_MS = 9000;
/** After this long, every new bid only adds a moment. */
const LONG_MS = 35_000;
const HASTY_MS = 5000;
const FALL_MS = 1400;
const FALLS = 13;

/** Enough of each artist for the biggest deal. */
const EACH = 6;
const EXPLAIN = { open: 'fakeOpen', sealed: 'fakeSealed', clock: 'fakeClock', fixed: 'fakeFixed' } as const;
const titled = ({ title }: Painting) => ({ text: `${title}.` });
const called = (artist: number) => ({ text: `${ARTISTS[artist].name}.` });

interface Card extends Lot { forged: boolean }
interface Hung { card: Card; owner: Player; seller: Player; price: number; exposed?: boolean }
interface Moved { player: Player; amount: number }

export function deal(players: Player[], paintings: Painting[]) {
  const { hand, forged } = SETUP[players.length];
  const byArtist = ARTISTS.map((_, artist) => shuffle(paintings.filter((p) => p.artist === artist)));
  const order = Array.from({ length: EACH }, (_, i) => shuffle(byArtist.map((list) => list[i]))).flat();
  const kinds: AuctionKind[] = [];
  while (kinds.length < order.length) kinds.push(...shuffle(KINDS));
  return new Map(players.map((player, at) => {
    const mine = Array.from({ length: hand }, (_, i) => i * players.length + at);
    const fakes = new Set(shuffle(mine).slice(0, forged));
    return [player, mine.map((i): Card => ({ ...order[i], kind: kinds[i], forged: fakes.has(i) }))];
  }));
}

class FakeGame extends TurnGame implements Game {
  private phase: 'intro' | FakePhase | 'season' | 'count' | 'final' = 'intro';
  private purses: Purses;
  private scores: Scoreboard;
  private hands: Map<Player, Card[]>;
  private plan: number[];
  private season = 0;
  private lot = 0;
  private sales = 0;
  private seller: Player;
  private card?: Card;
  /** What each artist has paid in earlier seasons. */
  private values = ARTISTS.map(() => 0);
  private hung: Hung[] = [];
  private bids = new Map<Player, number>();
  private high?: Player;
  private price?: number;
  private fall = 0;
  private bidSince = 0;
  private answers = new Map<Player, number>();
  private out = new Set<Player>();
  private sale?: SaleView;
  private stake?: number;
  private verdict?: 'real' | 'forged';
  private moved: Moved[] = [];
  private seasonStep: SeasonStep = 'hang';
  private announced = 0;
  private found?: Hung;
  private gains = new Map<Player, number>();
  private counted: Player[] = [];
  /** What each bot thinks this painting is worth. */
  private moods = new Map<Player, number>();
  private forceCall = false;

  constructor(ctx: GameContext, paintings: Painting[]) {
    super(ctx);
    this.purses = new Purses(ctx.players, START_MONEY);
    this.scores = new Scoreboard(ctx.players);
    this.hands = deal(ctx.players, paintings);
    this.plan = SETUP[ctx.players.length].seasons;
    this.seller = pick(ctx.players);
    markUsed('fake', [...this.hands.values()].flat());
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('fakeIntro');
    this.step.hold(() => this.nextSeason());
  }

  private nextSeason() {
    this.season++;
    this.lot = 0;
    this.hung = [];
    this.found = undefined;
    this.gains.clear();
    this.ctx.music('swing');
    this.ctx.say(this.season === 1 ? 'fakeFirst' : this.season === this.plan.length ? 'fakeLast' : 'fakeSeason');
    this.nextLot();
  }

  private nextLot() {
    this.stop();
    if (this.lot === this.plan[this.season - 1]) return this.endSeason();
    if (this.sales) this.seller = this.after(this.seller)!;
    this.lot++;
    this.sales++;
    this.phase = 'choose';
    this.card = undefined;
    this.bids.clear();
    this.answers.clear();
    this.out.clear();
    this.moods.clear();
    this.high = undefined;
    this.price = undefined;
    this.sale = undefined;
    this.stake = undefined;
    this.verdict = undefined;
    this.moved = [];
    if (this.lot > 1 && this.ctx.talking() < 500) this.ctx.say('fakeChoose', nameOf(this.seller));
    this.waitFor(this.seller, this.sales <= this.ctx.players.length ? FIRST_MS : CHOOSE_MS, () => this.putUp(pick(this.hands.get(this.seller)!)));
  }

  private putUp(card: Card) {
    this.stop();
    this.card = card;
    this.hands.set(this.seller, this.hands.get(this.seller)!.filter((c) => c.id !== card.id));
    this.phase = 'pitch';
    this.ctx.sfx('whoosh');
    this.ctx.say('fakeTitle', titled(card));
    this.ctx.say(EXPLAIN[card.kind]);
    this.waitFor(this.seller, PITCH_MS, () => this.openBids(this.fairPrice()));
  }

  /** What the seller asks after falling asleep. */
  private fairPrice() {
    const money = this.purses.of(this.seller);
    return Math.max(Math.min(1, money), Math.min(money, Math.round(this.worth(this.card!.artist) * 0.6)));
  }

  private openBids(asked?: number) {
    this.stop();
    this.phase = 'bid';
    this.bidSince = this.ctx.clock.now();
    const { kind, artist } = this.card!;
    if (kind === 'open') {
      this.ctx.sfx('ding');
      this.step.after(OPEN_MS + this.ctx.talking(), () => this.hammer());
      this.ctx.push();
      this.settle();
    } else if (kind === 'sealed') {
      this.ctx.sfx('paper');
      this.collect(SECRET_MS + this.ctx.talking(), () => this.showAnswers());
    } else if (kind === 'fixed') {
      this.price = asked ?? 0;
      this.ctx.sfx('till');
      this.collect(ANSWER_MS + this.ctx.talking(), () => this.showAnswers());
    } else {
      this.price = this.values[artist] + PAYS[0] + 10;
      this.fall = Math.ceil(this.price / FALLS);
      this.ctx.sfx('ding');
      this.step.after(FALL_MS * 2 + this.ctx.talking(), () => this.lower());
      this.ctx.push();
    }
  }

  private lower() {
    this.price = this.price! - this.fall;
    if (this.price <= 0) return this.sell(this.seller, 0);
    this.ctx.sfx('tock');
    this.step.after(FALL_MS, () => this.lower());
    this.ctx.push();
  }

  /** Ends an open auction early when nobody else can or wants to bid. */
  private settle() {
    if (this.phase !== 'bid' || this.card?.kind !== 'open') return;
    const left = this.ctx.players.filter((p) => p !== this.high && p.connected && !this.out.has(p) && this.purses.of(p) > (this.price ?? 0));
    if (!left.length) this.step.after(1500, () => this.hammer());
  }

  private hammer() {
    this.sell(this.high ?? this.seller, this.price ?? 0);
  }

  /** In the order in which they come after the seller, who is always last. */
  private line() {
    const at = this.ctx.players.indexOf(this.seller);
    return [...this.ctx.players.slice(at + 1), ...this.ctx.players.slice(0, at + 1)];
  }

  private showAnswers() {
    this.stop();
    this.phase = 'show';
    this.ctx.sfx('drumroll');
    this.ctx.push();
    this.step.after(3200, () => {
      const line = this.line();
      if (this.card!.kind === 'fixed') return this.sell(line.find((p) => this.answers.get(p)) ?? this.seller, this.price!);
      const best = Math.max(0, ...this.answers.values());
      this.sell(best ? line.find((p) => this.answers.get(p) === best)! : this.seller, best);
    });
  }

  private pay(from: Player, to: Player | undefined, amount: number) {
    const paid = this.purses.pay(from, to, amount);
    this.moved.push({ player: from, amount: -paid });
    if (to) this.moved.push({ player: to, amount: paid });
    return paid;
  }

  private sell(buyer: Player, price: number) {
    this.stop();
    const { seller } = this;
    const card = this.card!;
    const own = buyer === seller;
    const usual = this.worth(card.artist) || PAYS[2];
    this.phase = 'sold';
    this.moved = [];
    this.pay(buyer, own ? undefined : seller, price);
    this.price = price;
    this.high = buyer;
    this.hung.push({ card, owner: buyer, seller, price });
    this.sale = { buyer: buyer.id, price, own };
    this.ctx.sfx('hammer');
    this.ctx.buzz(buyer, 300);
    const spoken = !price ? this.ctx.say('fakeFree', nameOf(seller))
      : own ? this.ctx.say('fakeOwn', nameOf(seller))
        : this.ctx.say(price >= usual * 1.1 ? 'fakeDear' : price <= usual * 0.35 ? 'fakeCheap' : 'fakeSold', nameOf(buyer));
    this.step.after(own ? Math.max(3200, spoken + 300) : 1800, () => (own ? this.nextLot() : this.doubt(buyer, price)));
    this.ctx.push();
  }

  private doubt(buyer: Player, price: number) {
    this.phase = 'doubt';
    this.moved = [];
    this.stake = Math.min(price, this.purses.of(buyer));
    if (!this.stake) {
      this.step.after(2000, () => this.nextLot());
      return this.ctx.push();
    }
    this.waitFor(buyer, DOUBT_MS, () => this.nextLot());
  }

  private callExpert() {
    this.stop();
    this.phase = 'expert';
    this.ctx.music('tense');
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(3800, this.ctx.say('fakeExpert') + 700), () => this.judge());
    this.ctx.push();
  }

  private judge() {
    const sold = this.hung[this.hung.length - 1];
    const { owner, seller, card, price } = sold;
    this.phase = 'verdict';
    this.verdict = card.forged ? 'forged' : 'real';
    this.moved = [];
    if (card.forged) {
      this.pay(seller, owner, price + this.stake!);
      this.hung.pop();
      this.ctx.sfx('alarm');
    } else {
      this.pay(owner, seller, this.stake!);
      this.ctx.sfx('truth');
    }
    this.ctx.buzz(seller, 400);
    const spoken = card.forged ? this.ctx.say('fakeCaught', nameOf(seller)) : this.ctx.say('fakeReal', nameOf(owner));
    this.step.after(Math.max(4500, spoken + 800), () => {
      this.ctx.music('swing');
      this.nextLot();
    });
    this.ctx.push();
  }

  /** The most sold first. In a tie, whoever was sold last. */
  private fashion(extra?: number) {
    const sold = [...this.hung.map((s) => s.card.artist), ...(extra === undefined ? [] : [extra])];
    const count = (artist: number) => sold.filter((a) => a === artist).length;
    return [...new Set(sold)].sort((a, b) => count(b) - count(a) || sold.lastIndexOf(b) - sold.lastIndexOf(a)).slice(0, PAYS.length);
  }

  private paysNow(artist: number, order = this.fashion()) {
    const place = order.indexOf(artist);
    return place < 0 ? 0 : this.values[artist] + PAYS[place];
  }

  /** What a painting of this artist pays if it's the next one sold, and the season ends after it. */
  private worth = (artist: number) => this.paysNow(artist, this.fashion(artist));

  private soldBy = (artist: number) => this.hung.filter((s) => s.card.artist === artist).length;

  private endSeason() {
    this.phase = 'season';
    this.seasonStep = 'hang';
    this.announced = 0;
    this.moved = [];
    this.sale = undefined;
    this.card = undefined;
    this.ctx.music('lounge');
    this.ctx.sfx('applause');
    this.step.after(this.ctx.say('fakeSeasonEnd') + 700, () => this.announce());
    this.ctx.push();
  }

  /** The third place first. */
  private announce() {
    const order = this.fashion();
    this.seasonStep = 'fashion';
    this.announced++;
    const place = order.length - this.announced;
    if (place < 0) return this.expose();
    this.ctx.sfx(place ? 'pop' : 'fanfare');
    const wait = place ? 1700 : Math.max(3000, this.ctx.say('fakeTop', called(order[0])) + 500);
    this.step.after(wait, () => this.announce());
    this.ctx.push();
  }

  private expose() {
    const next = this.hung.find((s) => s.card.forged && !s.exposed);
    const first = this.seasonStep !== 'forged';
    this.seasonStep = 'forged';
    if (first) {
      this.ctx.sfx('drumroll');
      const spoken = this.ctx.say(next ? 'fakeCheck' : 'fakeClean');
      this.step.after(Math.max(2500, spoken + 400), () => (next ? this.expose() : this.payOut()));
      return this.ctx.push();
    }
    if (!next) return this.payOut();
    next.exposed = true;
    this.found = next;
    this.ctx.sfx('stamp');
    this.ctx.buzz(next.owner, 400);
    const spoken = this.ctx.talking() < 300 ? this.ctx.say('fakeFound', nameOf(next.seller)) : 0;
    this.step.after(Math.max(2600, spoken + 300), () => this.expose());
    this.ctx.push();
  }

  private paysFor = ({ card }: Hung) => (card.forged ? 0 : this.paysNow(card.artist));

  private payOut() {
    this.seasonStep = 'pay';
    this.found = undefined;
    for (const p of this.ctx.players) {
      const amount = this.hung.filter((s) => s.owner === p).reduce((sum, s) => sum + this.paysFor(s), 0);
      this.gains.set(p, amount);
      this.purses.add(p, amount);
    }
    const best = Math.max(...this.gains.values());
    const lucky = this.ctx.players.filter((p) => this.gains.get(p) === best);
    this.ctx.sfx('till');
    const spoken = best && lucky.length === 1 ? this.ctx.say('fakeRich', nameOf(lucky[0])) : this.ctx.say('fakePaid');
    this.step.after(Math.max(7500, spoken + 1500), () => {
      const pays = ARTISTS.map((_, artist) => this.paysNow(artist));
      this.values = this.values.map((v, artist) => pays[artist] || v);
      if (this.season < this.plan.length) this.nextSeason();
      else this.startCount();
    });
    this.ctx.push();
  }

  private startCount() {
    this.stop();
    this.phase = 'count';
    this.counted = [];
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(this.ctx.say('fakeCount') + 500, () => this.openSafe());
    this.ctx.push();
  }

  /** The poorest player first. */
  private openSafe() {
    const next = this.ctx.players.filter((p) => !this.counted.includes(p)).sort((a, b) => this.purses.of(a) - this.purses.of(b))[0];
    if (!next) return this.showFinal();
    this.counted.push(next);
    this.ctx.sfx('latch');
    this.step.after(this.counted.length === this.ctx.players.length ? 3200 : 2300, () => this.openSafe());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    for (const p of this.ctx.players) this.scores.award(p, this.purses.of(p));
    this.scores.newRound();
    this.scores.finale(this.ctx, this.step, 'fakeWinner', 'fakeLoser');
  }

  protected isDone(player: Player) {
    if (this.phase !== 'bid') return super.isDone(player);
    return this.answers.has(player) || (this.card!.kind === 'fixed' && player === this.seller);
  }

  protected timer() {
    return this.phase === 'bid' && this.card!.kind === 'open' ? this.step.view() : super.timer();
  }

  presence(player: Player) {
    super.presence(player);
    this.settle();
  }

  action(player: Player, action: string, value: unknown) {
    const amount = value as number;
    const money = this.purses.of(player);
    const affordable = Number.isInteger(amount) && amount >= 0 && amount <= money;
    if (this.phase === 'choose' && action === 'sell' && this.mayAct(player)) {
      const card = this.hands.get(player)!.find((c) => c.id === value);
      if (card) this.putUp(card);
    } else if (this.phase === 'pitch' && action === 'go' && this.mayAct(player)) {
      if (this.card!.kind !== 'fixed') this.openBids();
      else if (affordable && amount >= Math.min(1, money)) this.openBids(amount);
    } else if (this.phase === 'doubt' && this.mayAct(player)) {
      if (action === 'trust') this.nextLot();
      if (action === 'expert') this.callExpert();
    } else if (this.phase === 'bid') this.bid(player, action, amount, affordable);
  }

  private bid(player: Player, action: string, amount: number, affordable: boolean) {
    const { kind } = this.card!;
    if (kind === 'open') {
      if (player === this.high || this.out.has(player)) return;
      if (action === 'out') {
        this.out.add(player);
        this.ctx.push();
        this.settle();
      } else if (action === 'bid' && affordable) {
        if (amount <= (this.price ?? 0)) return void this.ctx.reject(player, 'Somebody was faster. Bid more.');
        this.price = amount;
        this.high = player;
        this.bids.set(player, amount);
        this.ctx.sfx('coin');
        this.step.after(this.ctx.clock.now() - this.bidSince > LONG_MS ? HASTY_MS : REBID_MS, () => this.hammer());
        this.ctx.push();
        this.settle();
      }
    } else if (kind === 'clock') {
      if (action === 'take' && this.purses.of(player) >= this.price!) this.sell(player, this.price!);
    } else if (action === 'answer' && !this.isDone(player)) {
      if (kind === 'sealed' ? !affordable : amount !== 0 && (amount !== 1 || this.purses.of(player) < this.price!)) return;
      this.answers.set(player, amount);
      this.submitted();
    }
  }

  autoplay(player: Player) {
    const act = (name: string, value?: unknown) => this.action(player, name, value);
    if (this.phase === 'choose' && this.mayAct(player) && Math.random() < 0.3) {
      const hand = this.hands.get(player)!;
      const appeal = (c: Card) => (this.worth(c.artist) + 5) * (c.forged ? 0.8 : 1) * (0.5 + Math.random());
      act('sell', hand.reduce((a, b) => (appeal(b) > appeal(a) ? b : a)).id);
    } else if (this.phase === 'pitch' && this.mayAct(player) && Math.random() < 0.12) {
      act('go', Math.max(1, Math.min(this.purses.of(player), Math.round(this.worth(this.card!.artist) * (0.4 + Math.random() * 0.3)))));
    } else if (this.phase === 'doubt' && this.mayAct(player) && Math.random() < 0.3) {
      act(this.forceCall || Math.random() < 0.15 + this.stake! / 100 ? 'expert' : 'trust');
      this.forceCall = false;
    } else if (this.phase === 'bid') this.playBid(player, act);
  }

  private playBid(player: Player, act: (name: string, value?: unknown) => void) {
    const { artist, kind, forged } = this.card!;
    if (!this.moods.has(player)) {
      const hope = player === this.seller ? (forged ? 0 : 0.5 + Math.random() * 0.2) : 0.35 + Math.random() * 0.5;
      this.moods.set(player, Math.min(this.purses.of(player), Math.round((this.worth(artist) + 4) * hope)));
    }
    const limit = this.moods.get(player)!;
    const price = this.price ?? 0;
    if (kind === 'clock') {
      if (price <= limit && Math.random() < 0.6) act('take');
    } else if (Math.random() > 0.3 || this.isDone(player)) return;
    else if (kind === 'open') act(limit > price ? 'bid' : 'out', Math.min(limit, price + pick([1, 2, 5])));
    else act('answer', kind === 'sealed' ? limit : Number(price <= limit));
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'choose' ? [
        { id: 'forged', label: 'Sells a forgery, and somebody notices' },
        { id: 'real', label: 'Calls the expert for nothing' },
        ...KINDS.map((kind) => ({ id: `kind-${kind}`, label: `Next: ${kind}` })),
        { id: 'season', label: 'Ends the season' },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    if (action === 'game' && player) {
      const best = Math.max(...this.ctx.players.filter((p) => p !== player).map((p) => this.purses.of(p)));
      this.purses.add(player, Math.max(0, best + 1 - this.purses.of(player)));
      this.startCount();
    }
    if (this.phase !== 'choose') return;
    const hand = this.hands.get(this.seller)!;
    if (action.startsWith('kind-')) this.putUp({ ...hand[0], kind: action.slice(5) as AuctionKind });
    if (action === 'forged' || action === 'real') {
      const buyer = this.after(this.seller, (p) => this.purses.of(p) > 0);
      const card = hand.find((c) => c.forged === (action === 'forged')) ?? { ...hand[0], forged: action === 'forged' };
      if (!buyer || buyer === this.seller) return;
      this.hands.set(this.seller, hand.filter((c) => c.id !== card.id));
      this.card = card;
      this.sell(buyer, Math.ceil(this.purses.of(buyer) / 3));
      this.doubt(buyer, this.sale!.price);
      if (this.stake) this.callExpert();
    }
    if (action === 'season') {
      const cards = [...this.hands.values()].flatMap((cards) => cards.slice(0, 1));
      for (const p of this.ctx.players) this.hands.set(p, this.hands.get(p)!.slice(1));
      cards.forEach((card, i) => {
        const { players } = this.ctx;
        this.hung.push({ card, seller: players[i], owner: players[(i + 1) % players.length], price: 10 });
      });
      this.lot = this.plan[this.season - 1];
      this.nextLot();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private boughtBy = (player: Player) => this.hung.filter((s) => s.owner === player);

  private lotView(): Lot | undefined {
    if (!this.card) return undefined;
    const { id, artist, title, art, kind } = this.card;
    return { id, artist, title, art, kind };
  }

  private paintingOf = ({ card: { id, artist, title, art } }: Hung): Painting => ({ id, artist, title, art });

  private floorView(): FakeTv {
    const shown = this.phase === 'show';
    const fixed = this.card?.kind === 'fixed';
    const order = this.fashion();
    return {
      phase: this.phase as FakePhase,
      season: this.season,
      seasons: this.plan.length,
      lot: this.lot,
      lots: this.plan[this.season - 1],
      seller: this.seller.id,
      painting: this.lotView(),
      artists: ARTISTS.map((_, i) => ({ sold: this.soldBy(i), before: this.values[i], pays: this.paysNow(i, order) })),
      bidders: this.ctx.players.map((p) => ({
        id: p.id,
        out: this.phase === 'bid' && this.out.has(p),
        ready: this.phase === 'bid' && this.answers.has(p),
        bid: shown && !fixed ? this.answers.get(p) ?? 0 : this.phase === 'bid' ? this.bids.get(p) : undefined,
        yes: shown && fixed && p !== this.seller ? this.answers.get(p) === 1 : undefined,
        bought: this.boughtBy(p).map(this.paintingOf),
        moved: this.moved.filter((m) => m.player === p).reduce((sum, m) => sum + m.amount, 0) || undefined,
      })),
      price: this.price,
      sale: this.sale,
      stake: this.stake,
      verdict: this.verdict,
    };
  }

  private seasonView(): SeasonTv {
    const order = this.fashion();
    const paying = this.seasonStep === 'pay';
    const known = this.seasonStep === 'hang' ? [] : order.slice(Math.max(0, order.length - this.announced));
    return {
      season: this.season,
      seasons: this.plan.length,
      step: this.seasonStep,
      artists: ARTISTS.map((_, i) => ({
        sold: this.soldBy(i),
        before: this.values[i],
        ...(known.includes(i) ? { place: order.indexOf(i), pays: this.paysNow(i, order) } : {}),
      })),
      hung: this.hung.map((s): HungView => ({
        painting: this.paintingOf(s),
        owner: s.owner.id,
        seller: s.seller.id,
        price: s.price,
        ...(s.exposed ? { forged: true } : {}),
        ...(paying ? { pays: this.paysFor(s) } : {}),
      })),
      found: this.found?.card.id,
      gains: paying ? this.ctx.players.map((p) => ({ id: p.id, amount: this.gains.get(p) ?? 0 })) : undefined,
    };
  }

  tvView(): SceneView<FakeTv | SeasonTv | CountTv | ScoresTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.scores.tv() };
    if (this.phase === 'season') return { scene: `season-${this.season}`, data: this.seasonView() };
    if (this.phase === 'count') {
      const safes = this.ctx.players.map((p) => ({ id: p.id, money: this.counted.includes(p) ? this.purses.of(p) : undefined }));
      return { scene: 'count', data: { safes, open: this.counted[this.counted.length - 1]?.id } satisfies CountTv };
    }
    return { scene: `floor-${this.season}`, timer: this.timer(), data: this.floorView() };
  }

  playerView(player: Player): SceneView<FakePhone | ScorePhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.scores.phone(player) };
    const { card } = this;
    return {
      scene: 'floor',
      timer: this.timer(),
      data: {
        phase: this.phase,
        season: this.season,
        seasons: this.plan.length,
        lot: this.lot,
        seller: this.seller.id,
        money: this.purses.of(player),
        hand: this.hands.get(player)!.map((c) => ({ ...c, worth: this.worth(c.artist) })),
        painting: this.lotView(),
        forged: card && player === this.seller ? card.forged : undefined,
        worth: card && !this.sale ? this.worth(card.artist) : 0,
        price: this.price,
        high: this.high?.id,
        out: this.out.has(player),
        answer: this.answers.get(player),
        sale: this.sale,
        stake: this.stake,
        verdict: this.verdict,
        bought: this.boughtBy(player).map((s) => ({ painting: this.paintingOf(s), worth: this.paysNow(s.card.artist) })),
        gained: this.phase === 'season' && this.seasonStep === 'pay' ? this.gains.get(player) : undefined,
      } satisfies FakePhone,
    };
  }
}

const allLines = [...ARTISTS.map((_, i) => called(i).text), ...PAINTINGS.map((p) => titled(p).text)];

export const fake: GameDefinition<Painting[]> = {
  id: 'fake',
  name: 'Fake Masterpiece',
  tagline: 'It is awful. What does it cost?',
  inspiredBy: 'Modern Art',
  min: 3,
  max: 5,
  minutes: 15,
  party: 'rivals',
  tags: ['money', 'lies', 'cards'],
  intro: 'fakeIntro',
  lines: allLines,
  prepare: () => {
    const content = ARTISTS.flatMap((_, artist) => pickUnused('fake', PAINTINGS.filter((p) => p.artist === artist), EACH));
    return { content, lines: [...ARTISTS.map((_, i) => called(i).text), ...content.map((p) => titled(p).text)] };
  },
  create: (ctx, content) => new FakeGame(ctx, content),
};
