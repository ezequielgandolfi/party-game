import type { LineKey } from '../../narration/lines.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, Music, SceneView, Sfx } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import { SHOUTS } from '../five/challenges.ts';
import { ahead, BOARDS, distance, stepFrom, type Board, type BoardEvent, type BoardId, type SpaceType } from './boards.ts';
import { FORMATS, itemOf, ITEMS, PULL, STEAL, WHEEL, type AwardId, type FormatId, type ItemId, type Slice } from './content.ts';
import { Contest, RACE_MS } from './contest.ts';
import {
  COINS, DOUBLE_ROUNDS, LOSS, MOST_ITEMS, NORBERT_TRAP, PRICE, roundsFor, SIDES, SLIP, STAKE, START_COINS, TRAP_PAYS, TRAP_REACH,
  type AwardsPhone, type AwardsTv, type BoardPhone, type BoardState, type BoardTv, type Choice, type ContestPhone, type ContestTv, type Laid,
  type Now, type Plan,
} from './view.ts';

const ROLL_MS = 35_000;
const CHOOSE_MS = 25_000;
const BET_MS = 20_000;
/** Results travel over the network, so they may arrive a bit late. */
const GRACE_MS = 500;
const READY_MS = 1500;
const RESULT_MS = 1700;
const SPIN_MS = 3000;
const OFFERS = 4;
const GIFTS: ItemId[] = ['ticket', 'ticket', 'double', 'remote', 'magnet', 'glove', 'swap'];

const WELCOME: Record<BoardId, LineKey> = { ship: 'boardShip', market: 'boardMarket', volcano: 'boardVolcano' };
const MUSIC: Record<BoardId, Music> = { ship: 'ship', market: 'spooky', volcano: 'farm' };
const EVENT_LINES: Record<string, { line: LineKey; sound: Sfx }> = {
  float: { line: 'boardFloat', sound: 'warp' },
  airlock: { line: 'boardAirlock', sound: 'whoosh' },
  captain: { line: 'boardCaptain', sound: 'whistle' },
  meteor: { line: 'boardMeteor', sound: 'boom' },
  cashier: { line: 'boardCashier', sound: 'ghost' },
  sample: { line: 'boardSample', sound: 'splash' },
  trolley: { line: 'boardTrolley', sound: 'tram' },
  shelf: { line: 'boardShelf', sound: 'rattle' },
  erupt: { line: 'boardErupt', sound: 'boom' },
  tourists: { line: 'boardTourists', sound: 'shutter' },
  wave: { line: 'boardWave', sound: 'splash' },
  parrot: { line: 'boardParrot', sound: 'whistle' },
};
const FORMAT_LINES: Record<FormatId, LineKey> = {
  race: 'boardRace', survive: 'boardSurvive', best: 'boardBest', fastest: 'boardFastest', bet: 'boardBet', one: 'boardOne', teams: 'boardTeams',
};
const AWARD_LINES: Record<AwardId, LineKey> = {
  champion: 'boardChampion', unlucky: 'boardUnlucky', walker: 'boardWalker', spender: 'boardSpender',
};

interface Seat {
  at: number;
  coins: number;
  trophies: number;
  items: ItemId[];
  lost: number;
  walked: number;
  spent: number;
  /** Challenges where nobody was better. */
  bests: number;
}

/** Shows something and returns the ms until the next one. */
type Beat = () => number;

const coins = (n: number) => `${n} ${n === 1 ? 'coin' : 'coins'}`;

class BoardGame extends TimedGame implements Game {
  private phase: 'intro' | 'board' | 'contest' | 'awards' | 'final' = 'intro';
  private mode: 'show' | 'roll' | 'choose' = 'show';
  private round = 0;
  private rounds: number;
  private seats = new Map<Player, Seat>();
  private trophy = 0;
  private bananas: Laid[] = [];
  private traps: Laid[] = [];
  private plans = new Map<Player, Plan>();
  private choices = new Map<Player, Choice>();
  private now?: Now;
  private shown = 0;
  private beats: Beat[] = [];
  private then?: () => void;
  private duels: { by: Player; rival: Player; stake: number }[] = [];
  private formats: FormatId[] = [];
  private contest!: Contest;
  private events: BoardEvent[] = [];
  private awards: AwardId[] = [];
  private award = 0;
  private awarded?: Player;
  private podium?: Podium;

  constructor(ctx: GameContext, private board: Board) {
    super(ctx);
    this.rounds = roundsFor(ctx.players.length);
    for (const p of ctx.players) this.seats.set(p, { at: 0, coins: START_COINS, trophies: 0, items: [], lost: 0, walked: 0, spent: 0, bests: 0 });
    this.trophy = this.newPlace(0);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('boardIntro');
    this.step.hold(() => {
      markUsed('board', [this.board]);
      this.toBoard();
      this.play([
        () => this.show({ kind: 'round', text: this.board.name, more: `A trophy costs ${PRICE} coins. The most trophies win.` }, Math.max(4500, this.ctx.say(WELCOME[this.board.id]))),
      ], () => this.startRound());
    });
  }

  // Helpers

  private seat(p: Player) {
    return this.seats.get(p)!;
  }

  private byId(id: string | undefined) {
    return this.ctx.players.find((p) => p.id === id);
  }

  private get double() {
    return this.round > this.rounds - DOUBLE_ROUNDS;
  }

  private get times() {
    return this.double ? 2 : 1;
  }

  /** The more players, the quicker everything is. */
  private get pace() {
    const n = this.ctx.players.length;
    return n <= 3 ? 1.2 : n <= 5 ? 1 : 0.8;
  }

  /** From the winner to the last. */
  private get ranking() {
    const worth = (p: Player) => this.seat(p).trophies * 1000 + this.seat(p).coins;
    return [...this.ctx.players].sort((a, b) => worth(b) - worth(a));
  }

  private play(beats: Beat[], then: () => void) {
    this.stop();
    this.mode = 'show';
    this.beats = beats;
    this.then = then;
    this.nextBeat();
  }

  private nextBeat() {
    const beat = this.beats.shift();
    if (beat) this.step.after(beat(), () => this.nextBeat());
    else {
      const talking = this.ctx.talking();
      this.step.after(talking && talking + 300, () => this.then?.());
    }
  }

  /** These come before everything that was going to happen. */
  private first(...beats: Beat[]) {
    this.beats.unshift(...beats);
  }

  private show(now: Omit<Now, 'n'>, ms: number) {
    this.now = { ...now, n: ++this.shown };
    this.ctx.push();
    return Math.round(ms);
  }

  /** Not every time, and never on top of something else that he is saying. */
  private remark(kind: LineKey, chance: number, ...about: Player[]) {
    if (this.ctx.talking() || Math.random() > chance) return 0;
    return this.ctx.say(kind, ...about.map(nameOf));
  }

  /** Changes the coins, never below 0, and returns what really changed. */
  private change(p: Player, n: number) {
    const seat = this.seat(p);
    const real = Math.max(-seat.coins, n);
    seat.coins += real;
    if (real < 0) seat.lost -= real;
    return { id: p.id, n: real };
  }

  private others(p: Player) {
    return this.ctx.players.filter((x) => x !== p);
  }

  private use(p: Player, item: ItemId) {
    const { items } = this.seat(p);
    const at = items.indexOf(item);
    if (at >= 0) items.splice(at, 1);
    return at >= 0;
  }

  private give(p: Player, item: ItemId) {
    const { items } = this.seat(p);
    if (items.length < MOST_ITEMS) items.push(item);
  }

  private newPlace(old: number) {
    const { spaces } = this.board;
    const far = (from: number, to: number) => distance(this.board, from, to);
    const free = spaces.map((_, i) => i).filter((i) => i !== old && spaces[i].type === 'coins' && !this.traps.some((t) => t.at === i));
    const nearest = (i: number) => Math.min(...[...this.seats.values()].map((s) => far(s.at, i)));
    const good = free.filter((i) => far(old, i) >= 5 && nearest(i) >= 3 && nearest(i) <= 8);
    return pick(good.length ? good : free);
  }

  private toBoard() {
    this.phase = 'board';
    this.ctx.music(MUSIC[this.board.id]);
  }

  // A round

  private startRound() {
    this.round++;
    this.toBoard();
    this.plans.clear();
    this.choices.clear();
    this.duels = [];
    const left = this.rounds - this.round;
    const beats: Beat[] = [() => {
      const starts = this.double && this.rounds - this.round === DOUBLE_ROUNDS - 1;
      this.ctx.sfx(starts ? 'levelup' : 'ding');
      const spoken = starts ? this.ctx.say('boardDouble') : this.round > 1 ? this.remark('boardRound', 0.7) : 0;
      return this.show({
        kind: 'round',
        text: `Round ${this.round} of ${this.rounds}`,
        more: starts ? `The last ${DOUBLE_ROUNDS} rounds! Coins and traps count double.` : left ? '' : 'The last one. Everything counts double.',
      }, starts ? Math.max(3500, spoken) : 1800);
    }];
    const last = this.ranking[this.ctx.players.length - 1];
    const behind = this.ranking[0] !== last && this.seat(this.ranking[0]).trophies > this.seat(last).trophies;
    if (this.round > 2 && behind && this.round % 2 && this.seat(last).items.length < MOST_ITEMS) beats.push(() => this.pity(last));
    this.play(beats, () => this.openRoll());
  }

  private pity(p: Player) {
    const item = pick(GIFTS);
    this.give(p, item);
    this.ctx.sfx('good');
    const spoken = this.ctx.say('boardGift', nameOf(p));
    return this.show({ kind: 'gift', who: p.id, item, text: `A gift for ${p.name}: ${itemOf(item).name}`, more: 'From Norbert, for whoever is last.' }, Math.max(2600, spoken));
  }

  private openRoll() {
    this.mode = 'roll';
    this.now = undefined;
    for (const p of this.ctx.players) this.plans.set(p, {});
    this.collect(ROLL_MS, () => this.move());
  }

  private roll(p: Player) {
    const plan = this.plans.get(p)!;
    const die = () => 1 + Math.floor(Math.random() * SIDES);
    plan.dice = plan.item === 'remote' && plan.number ? [plan.number] : plan.item === 'double' ? [die(), die()] : [die()];
  }

  private move() {
    const { players } = this.ctx;
    for (const p of players) if (!this.plans.get(p)!.dice) this.roll(p);
    const from = (this.round - 1) % players.length;
    const order = [...players.slice(from), ...players.slice(0, from)];
    const tricks = (['sandwich', 'glove', 'swap', 'banana'] as ItemId[])
      .flatMap((item) => order.filter((p) => this.plans.get(p)!.item === item).map((p) => () => this.trick(p, item)));
    this.play([...tricks, ...order.map((p) => () => this.turn(p))], () => this.openChoices());
  }

  /** The umbrella stops one bad thing. */
  private guarded(p: Player, what: string) {
    if (!this.use(p, 'umbrella')) return 0;
    this.ctx.sfx('clang');
    const spoken = this.remark('boardUmbrella', 0.7, p);
    return this.show({ kind: 'saved', who: p.id, item: 'umbrella', text: `${p.name} has an umbrella`, more: what }, Math.max(1900 * this.pace, spoken * 0.6));
  }

  /** Items that are used before anybody moves. */
  private trick(p: Player, item: ItemId): number {
    if (!this.use(p, item)) return 0;
    const seat = this.seat(p);
    if (item === 'banana') {
      this.bananas.push({ at: seat.at, by: p.id });
      this.ctx.sfx('slime');
      return this.show({ kind: 'item', who: p.id, item, text: `${p.name} leaves a banana peel`, more: 'Whoever passes it slips.' }, 1700 * this.pace);
    }
    const target = this.byId(this.plans.get(p)!.target)!;
    const about = { who: p.id, other: target.id, item };
    if (this.seat(target).items.includes('umbrella')) {
      this.first(() => this.guarded(target, `The ${itemOf(item).name.toLowerCase()} does nothing.`));
      this.ctx.sfx('whoosh');
      return this.show({ kind: 'item', ...about, text: `${p.name} tries the ${itemOf(item).name.toLowerCase()} on ${target.name}` }, 1500 * this.pace);
    }
    if (item === 'glove') {
      const lost = this.change(target, -STEAL * this.times);
      this.change(p, -lost.n);
      this.ctx.sfx('coin');
      const spoken = this.remark('boardStolen', 0.8, target);
      return this.show({ kind: 'item', ...about, coins: [lost, { id: p.id, n: -lost.n }], text: `${p.name} steals ${coins(-lost.n)} from ${target.name}` }, Math.max(2000 * this.pace, spoken * 0.6));
    }
    if (item === 'swap') {
      this.ctx.sfx('warp');
      this.remark('boardSwap', 0.8);
      return this.show({ kind: 'warp', ...about, paths: this.exchange(p, target), text: `${p.name} and ${target.name} swap places` }, 2100 * this.pace);
    }
    const plan = this.plans.get(target)!;
    const total = plan.dice!.reduce((a, b) => a + b);
    plan.dice = [Math.ceil(total / 2)];
    this.ctx.sfx('chomp');
    this.remark('boardSandwich', 0.8, target);
    return this.show({ kind: 'item', ...about, text: `${target.name} eats a bad sandwich`, more: `The ${total} becomes a ${plan.dice[0]}.` }, 2100 * this.pace);
  }

  private exchange(a: Player, b: Player) {
    const [from, to] = [this.seat(a).at, this.seat(b).at];
    this.seat(a).at = to;
    this.seat(b).at = from;
    return [{ id: a.id, path: [from, to] }, { id: b.id, path: [to, from] }];
  }

  private turn(p: Player): number {
    const plan = this.plans.get(p)!;
    const total = plan.dice!.reduce((a, b) => a + b);
    const rolls = () => {
      this.ctx.sfx('dice');
      const how = plan.item === 'remote' ? 'chooses' : 'rolls';
      return this.show({ kind: 'roll', who: p.id, dice: plan.dice, text: `${p.name} ${how} ${total}` }, 1250 * this.pace);
    };
    this.first(rolls, () => this.go(p, total));
    if (!plan.item || !['ticket', 'double', 'remote', 'magnet'].includes(plan.item) || !this.use(p, plan.item)) return 0;
    if (plan.item !== 'ticket') return 0;
    const seat = this.seat(p);
    const from = seat.at;
    seat.at = this.trophy;
    this.ctx.sfx('tram');
    this.remark('boardBus', 0.8);
    if (seat.coins >= PRICE) this.first(() => this.buy(p));
    return this.show({ kind: 'warp', who: p.id, item: 'ticket', paths: [{ id: p.id, path: [from, seat.at] }], text: `${p.name} takes the bus to the trophy`, more: seat.coins >= PRICE ? '' : 'Without enough coins for it.' }, 2100 * this.pace);
  }

  private go(p: Player, steps: number): number {
    const seat = this.seat(p);
    const plan = this.plans.get(p)!;
    const path = [seat.at];
    const pulled = new Map<Player, number>();
    let left = steps;
    let slipped = false;
    let buys = false;
    while (left > 0 && !slipped && !buys) {
      seat.at = stepFrom(this.board, seat.at, plan.way);
      path.push(seat.at);
      seat.walked++;
      left--;
      if (plan.item === 'magnet') for (const o of this.others(p)) if (this.seat(o).at === seat.at) pulled.set(o, PULL * this.times);
      slipped = this.bananas.some((b) => b.at === seat.at);
      buys = seat.at === this.trophy && seat.coins >= PRICE;
    }
    const next: Beat[] = [];
    if (pulled.size) next.push(() => this.pull(p, pulled));
    if (buys) next.push(() => this.buy(p));
    if (slipped) next.push(() => this.slip(p, left));
    else next.push(() => (left ? this.go(p, left) : this.land(p)));
    this.first(...next);
    const hop = Math.round((this.ctx.players.length <= 3 ? 300 : this.ctx.players.length <= 5 ? 250 : 210) * (path.length > 9 ? 0.8 : 1));
    return this.show({ kind: 'walk', who: p.id, paths: [{ id: p.id, path }], hop, dice: [steps], text: `${p.name} moves ${steps}` }, (path.length - 1) * hop + 250);
  }

  private pull(p: Player, from: Map<Player, number>) {
    const lost = [...from].map(([o, n]) => this.change(o, -n)).filter((c) => c.n);
    if (!lost.length) return 0;
    const all = -lost.reduce((sum, c) => sum + c.n, 0);
    this.change(p, all);
    this.ctx.sfx('coin');
    this.remark('boardMagnet', 0.8);
    return this.show({ kind: 'item', who: p.id, item: 'magnet', coins: [...lost, { id: p.id, n: all }], text: `The magnet pulls ${coins(all)}`, more: `From ${lost.map((c) => this.byId(c.id)!.name).join(', ')}.` }, 1900 * this.pace);
  }

  private slip(p: Player, left: number): number {
    const seat = this.seat(p);
    this.bananas = this.bananas.filter((b) => b.at !== seat.at);
    const go = () => (left ? this.go(p, left) : this.land(p));
    const saved = this.guarded(p, 'It steps over the banana peel.');
    if (saved) {
      this.first(go);
      return saved;
    }
    this.ctx.sfx('trombone');
    const spoken = this.remark('boardBanana', 0.8, p);
    return this.show({ kind: 'slip', who: p.id, coins: [this.change(p, -SLIP * this.times)], text: `${p.name} slips on a banana peel`, more: left ? `And stops here, ${left} too early.` : 'What a way to arrive.' }, Math.max(2100 * this.pace, spoken * 0.6));
  }

  private buy(p: Player) {
    const seat = this.seat(p);
    const bought = Math.min(this.times, Math.floor(seat.coins / PRICE));
    seat.coins -= PRICE * bought;
    seat.trophies += bought;
    this.ctx.sfx('fanfare');
    const spoken = this.ctx.say('boardBuy', nameOf(p));
    this.first(() => this.relocate());
    return this.show({ kind: 'trophy', who: p.id, coins: [{ id: p.id, n: -PRICE * bought }], text: `${p.name} buys ${bought > 1 ? 'two trophies' : 'a trophy'}!`, more: seat.trophies > bought ? `That makes ${seat.trophies}.` : `For ${PRICE * bought} coins.` }, Math.max(3000, Math.min(4500, spoken * 0.8)));
  }

  private relocate() {
    this.trophy = this.newPlace(this.trophy);
    this.ctx.sfx('whoosh');
    this.remark('boardMoved', 0.5);
    return this.show({ kind: 'moved', text: 'The next trophy is over here' }, 1900);
  }

  // Spaces

  private land(p: Player): number {
    const { at } = this.seat(p);
    const trap = this.traps.find((t) => t.at === at && t.by !== p.id);
    if (trap) return this.caught(p, trap);
    const kinds: Record<SpaceType, () => number> = {
      start: () => this.gain(p, COINS, 'The start. Norbert pays you to go on.'),
      coins: () => this.gain(p, COINS),
      lose: () => this.lose(p),
      trap: () => this.norbertTrap(p),
      shop: () => this.enterShop(p),
      duel: () => this.enterDuel(p),
      event: () => this.happen(p),
      wheel: () => this.spin(p),
      warp: () => this.warp(p),
    };
    return kinds[this.board.spaces[at].type]();
  }

  private gain(p: Player, n: number, more?: string) {
    const got = this.change(p, n * this.times);
    this.ctx.sfx('coin');
    const spoken = this.remark('boardGood', 0.3, p);
    return this.show({ kind: 'coins', who: p.id, coins: [got], text: `${p.name} gets ${coins(got.n)}`, more }, Math.max(1300 * this.pace, spoken * 0.6));
  }

  private lose(p: Player) {
    const lost = this.change(p, -LOSS * this.times);
    this.ctx.sfx('damage');
    const spoken = this.remark('boardBad', 0.5, p);
    return this.show({ kind: 'lose', who: p.id, coins: [lost], text: lost.n ? `${p.name} loses ${coins(-lost.n)}` : `${p.name} has nothing to lose` }, Math.max(1400 * this.pace, spoken * 0.6));
  }

  private caught(p: Player, trap: Laid): number {
    this.traps = this.traps.filter((t) => t !== trap);
    const owner = this.byId(trap.by)!;
    const saved = this.guarded(p, `The trap of ${owner.name} catches nothing.`);
    if (saved) return saved;
    const lost = this.change(p, -TRAP_PAYS * this.times);
    this.change(owner, -lost.n);
    this.ctx.sfx('chomp');
    const spoken = this.remark('boardCaught', 0.8, p);
    return this.show({ kind: 'trap', who: p.id, other: owner.id, coins: [lost, { id: owner.id, n: -lost.n }], text: `A trap! ${p.name} pays ${owner.name} ${coins(-lost.n)}` }, Math.max(2300 * this.pace, spoken * 0.6));
  }

  private norbertTrap(p: Player): number {
    const taken = [...this.traps.map((t) => t.at), this.trophy];
    const places = ahead(this.board, this.seat(p).at, TRAP_REACH).filter((at) => !taken.includes(at));
    if (places.length) this.choices.set(p, { kind: 'trap', places });
    const saved = this.guarded(p, 'Norbert is disappointed.');
    if (saved) return saved;
    const lost = this.change(p, -NORBERT_TRAP * this.times);
    this.ctx.sfx('crash');
    const spoken = this.remark('boardTrap', 0.6, p);
    return this.show({ kind: 'trap', who: p.id, coins: [lost], text: lost.n ? `Norbert's trap takes ${coins(-lost.n)} from ${p.name}` : `Norbert's trap finds nothing on ${p.name}`, more: 'Now you may set one of your own.' }, Math.max(2100 * this.pace, spoken * 0.6));
  }

  private enterShop(p: Player) {
    const seat = this.seat(p);
    const cheap = pick(ITEMS.filter((i) => i.price <= 4));
    const rest = shuffle(ITEMS.filter((i) => i !== cheap && i.id !== 'ticket')).slice(0, OFFERS - 2);
    const offers = [cheap, ...rest, itemOf('ticket')].sort((a, b) => a.price - b.price);
    const full = seat.items.length >= MOST_ITEMS;
    const poor = seat.coins < cheap.price;
    if (!full && !poor) this.choices.set(p, { kind: 'shop', offers: offers.map((i) => i.id) });
    this.ctx.sfx('door');
    const spoken = this.remark('boardShop', 0.5, p);
    return this.show({ kind: 'shop', who: p.id, text: `${p.name} is at the shop`, more: full ? `But already carries ${MOST_ITEMS} items.` : poor ? 'But cannot pay for anything.' : 'Choose in a moment.' }, Math.max(1500 * this.pace, spoken * 0.6));
  }

  private enterDuel(p: Player): number {
    const rivals = this.others(p).filter((o) => this.seat(o).coins > 0);
    if (!this.seat(p).coins || !rivals.length) return this.gain(p, COINS, 'A duel needs coins, so here are some.');
    if (rivals.length === 1) {
      this.challenge(p, rivals[0]);
      return this.announceDuel(p, rivals[0]);
    }
    this.choices.set(p, { kind: 'duel', stake: STAKE * this.times, rivals: rivals.map((r) => r.id) });
    this.ctx.sfx('punch');
    const spoken = this.remark('boardDuel', 0.5, p);
    return this.show({ kind: 'duel', who: p.id, text: `${p.name} wants a duel`, more: 'Against whom? In a moment.' }, Math.max(1500 * this.pace, spoken * 0.6));
  }

  private challenge(by: Player, rival: Player) {
    this.duels.push({ by, rival, stake: STAKE * this.times });
  }

  private announceDuel(by: Player, rival: Player) {
    this.ctx.sfx('clang');
    return this.show({ kind: 'duel', who: by.id, other: rival.id, text: `${by.name} against ${rival.name}, for ${coins(STAKE * this.times)}`, more: 'Whoever is better in the next challenge wins them.' }, 2300 * this.pace);
  }

  private warp(p: Player) {
    const seat = this.seat(p);
    const from = seat.at;
    seat.at = this.board.spaces.findIndex((s, i) => s.type === 'warp' && i !== from);
    this.ctx.sfx('warp');
    this.remark('boardWarp', 0.6, p);
    return this.show({ kind: 'warp', who: p.id, paths: [{ id: p.id, path: [from, seat.at] }], text: `${p.name} comes out somewhere else` }, 1900 * this.pace);
  }

  private spin(p: Player) {
    const wheel = Math.floor(Math.random() * WHEEL.length);
    this.ctx.sfx('drumroll');
    this.remark('boardWheel', 0.6, p);
    this.first(() => this.stopWheel(p, wheel));
    return this.show({ kind: 'wheel', who: p.id, wheel, text: `${p.name} spins the wheel` }, SPIN_MS);
  }

  private stopWheel(p: Player, wheel: number): number {
    const { times } = this;
    const result = (text: string, now: Partial<Now> = {}) => this.show({ kind: 'wheel', who: p.id, wheel, text, ...now }, 1900 * this.pace);
    const win = (n: number) => {
      const got = this.change(p, n * times);
      this.ctx.sfx('levelup');
      return result(`${p.name} wins ${coins(got.n)}`, { coins: [got] });
    };
    const slices: Record<Slice, () => number> = {
      ten: () => win(10),
      five: () => win(5),
      three: () => win(3),
      lose: () => {
        const lost = this.change(p, -5 * times);
        this.ctx.sfx('damage');
        return result(`${p.name} loses ${coins(-lost.n)}`, { coins: [lost] });
      },
      pay: () => {
        const paid = this.others(p).map((o) => {
          const n = this.change(p, -times).n;
          return this.change(o, -n);
        });
        this.ctx.sfx('trombone');
        return result(`${p.name} pays everybody ${coins(times)}`, { coins: [{ id: p.id, n: -paid.reduce((sum, c) => sum + c.n, 0) }, ...paid] });
      },
      swap: () => {
        const other = pick(this.others(p));
        this.ctx.sfx('warp');
        return result(`${p.name} and ${other.name} swap places`, { other: other.id, paths: this.exchange(p, other) });
      },
      item: () => {
        if (this.seat(p).items.length >= MOST_ITEMS) return win(3);
        const item = pick(ITEMS).id;
        this.give(p, item);
        this.ctx.sfx('good');
        return result(`${p.name} wins: ${itemOf(item).name}`, { item });
      },
      nothing: () => {
        this.ctx.sfx('boo');
        return result(`${p.name} wins some fresh air`);
      },
    };
    return slices[WHEEL[wheel].id]();
  }

  private happen(p: Player): number {
    if (!this.events.length) this.events = shuffle(this.board.events);
    const event = this.events.pop()!;
    const { line, sound } = EVENT_LINES[event.id];
    this.ctx.sfx(sound);
    const spoken = this.remark(line, 1);
    this.first(() => this.effect(p, event));
    return this.show({ kind: 'event', who: p.id, event: event.id, text: event.title, more: event.text }, Math.max(2600, spoken * 0.7));
  }

  private effect(p: Player, { id, title, text, effect }: BoardEvent): number {
    const { times } = this;
    const about = { kind: 'event' as const, who: p.id, event: id, text: title, more: text };
    const paid = (changes: { id: string; n: number }[]) => {
      this.ctx.sfx('coin');
      return this.show({ ...about, coins: changes }, 1700);
    };
    const jump = (who: Player[], place: (p: Player) => number) => {
      const paths = who.map((x) => {
        const path = [this.seat(x).at, place(x)];
        this.seat(x).at = path[1];
        return { id: x.id, path };
      });
      return this.show({ ...about, kind: 'jump', paths }, 2000);
    };
    switch (effect.do) {
      case 'gain': return paid([this.change(p, effect.n * times)]);
      case 'everybody': return paid(this.ctx.players.map((x) => this.change(x, effect.n * times)));
      case 'collect': {
        const lost = this.others(p).map((o) => this.change(o, -effect.n * times));
        return paid([...lost, this.change(p, -lost.reduce((sum, c) => sum + c.n, 0))]);
      }
      case 'share': {
        const byCoins = [...this.ctx.players].sort((a, b) => this.seat(b).coins - this.seat(a).coins);
        const lost = this.change(byCoins[0], -effect.n * times);
        return paid([lost, this.change(byCoins[byCoins.length - 1], -lost.n)]);
      }
      case 'item': {
        if (this.seat(p).items.length >= MOST_ITEMS) return paid([this.change(p, 3 * times)]);
        const item = pick(ITEMS).id;
        this.give(p, item);
        return this.show({ ...about, item, more: `${p.name} gets: ${itemOf(item).name}` }, 2000);
      }
      case 'trophy': return this.relocate();
      case 'back': return jump(this.others(p), (x) => this.before(this.seat(x).at, effect.n));
      case 'throw': return jump([p], (x) => pick(this.board.spaces.map((_, i) => i).filter((i) => i !== this.seat(x).at && i !== this.trophy)));
      case 'near': return jump([p], () => this.before(this.trophy, effect.n));
    }
  }

  private before(at: number, steps: number) {
    for (let i = 0; i < steps; i++) at = this.board.spaces.findIndex((s) => s.next.includes(at));
    return at;
  }

  // Choices

  private openChoices() {
    if (!this.choices.size) return this.openContest();
    this.mode = 'choose';
    this.now = undefined;
    for (const p of this.choices.keys()) this.ctx.buzz(p, 200);
    this.collect(CHOOSE_MS, () => this.settleChoices());
  }

  private settleChoices() {
    const beats: Beat[] = [];
    for (const [p, choice] of this.choices) {
      if (choice.kind === 'shop' && choice.picked && choice.picked !== 'nothing') {
        const item = itemOf(choice.picked);
        beats.push(() => {
          this.seat(p).coins -= item.price;
          this.seat(p).spent += item.price;
          this.give(p, item.id);
          this.ctx.sfx('coin');
          return this.show({ kind: 'shop', who: p.id, item: item.id, coins: [{ id: p.id, n: -item.price }], text: `${p.name} buys: ${item.name}`, more: item.does }, 1700 * this.pace);
        });
      } else if (choice.kind === 'trap') {
        const at = choice.picked ?? pick(choice.places);
        beats.push(() => {
          this.traps = [...this.traps.filter((t) => t.at !== at), { at, by: p.id }];
          this.ctx.sfx('stamp');
          return this.show({ kind: 'trap', who: p.id, text: `${p.name} sets a trap`, more: 'Whoever stops there pays.' }, 1500 * this.pace);
        });
      } else if (choice.kind === 'duel') {
        const rival = this.byId(choice.picked ?? pick(choice.rivals))!;
        this.challenge(p, rival);
        beats.push(() => this.announceDuel(p, rival));
      }
    }
    this.play(beats, () => this.openContest());
  }

  // Challenges

  private openContest(wanted?: FormatId) {
    this.stop();
    const { players } = this.ctx;
    if (!this.formats.length) {
      const last = this.contest?.format;
      this.formats = shuffle(FORMATS.filter((f) => f.min <= players.length).map((f) => f.id));
      if (this.formats[this.formats.length - 1] === last) this.formats.reverse();
    }
    const format = wanted ?? this.formats.pop()!;
    this.contest = new Contest({
      clock: this.ctx.clock,
      players, format, leader: this.ranking[0], level: Math.min(3, Math.floor((this.round - 1) / 2)), double: this.double, duels: this.duels, coinsOf: (p) => this.seat(p).coins,
    });
    this.phase = 'contest';
    this.ctx.music('race');
    this.ctx.sfx('whistle');
    const spoken = this.ctx.say(FORMAT_LINES[format]);
    this.step.after(Math.max(5000, spoken + 400), () => {
      if (format === 'bet') this.openBets();
      else if (format === 'race') this.openRace();
      else this.nextChallenge();
    });
    this.ctx.push();
  }

  private openBets() {
    this.contest.stage = 'bet';
    this.collect(BET_MS, () => {
      for (const p of this.ctx.players) this.contest.bet(p, 0);
      this.nextChallenge();
    });
  }

  private openRace() {
    this.contest.begin('race');
    this.ctx.sfx('beep');
    this.collect(RACE_MS, () => this.settleContest(), false);
  }

  private nextChallenge() {
    this.stop();
    const { contest } = this;
    contest.next();
    this.ctx.sfx('whoosh');
    this.step.after(Math.max(READY_MS, this.ctx.say({ text: contest.challenge!.text }) + 100), () => {
      contest.begin('play');
      this.ctx.sfx('beep');
      this.collect(contest.longest + GRACE_MS, () => this.judge(), false);
    });
    this.ctx.push();
  }

  private judge() {
    this.stop();
    const over = this.contest.judge();
    const { seats } = this.contest.tv();
    const won = seats.filter((s) => s.result === 'win').length;
    this.ctx.sfx(!won ? 'boo' : won === seats.length ? 'good' : 'ding');
    this.step.after(RESULT_MS, () => (over ? this.settleContest() : this.nextChallenge()));
    this.ctx.push();
  }

  private settleContest() {
    this.stop();
    const { contest } = this;
    const side = contest.settle();
    const { format, best } = contest;
    for (const [p, n] of contest.gains) this.change(p, n);
    for (const d of contest.duels) {
      if (!d.winner) continue;
      const loser = this.byId(d.winner === d.by ? d.rival : d.by)!;
      const paid = this.change(loser, -d.stake);
      this.change(this.byId(d.winner)!, -paid.n);
      d.stake = -paid.n;
    }
    for (const p of best) this.seat(p).bests++;
    const one = this.byId(contest.tv().seats.find((s) => s.side === 'a')?.id);
    this.ctx.sfx(best.length ? 'applause' : 'trombone');
    let spoken: number;
    if (format === 'one') {
      contest.verdict = side === 'a' ? `${one!.name} beats everybody` : `Everybody beats ${one!.name}`;
      spoken = this.ctx.say(side === 'a' ? 'boardOneWins' : 'boardManyWin', ...(side === 'a' ? [nameOf(one!)] : []));
    } else if (format === 'teams') {
      contest.verdict = side ? `The ${side === 'a' ? 'red' : 'blue'} team wins` : 'Both teams are equally good';
      spoken = this.ctx.say(side ? 'boardTeamWins' : 'boardNobody');
    } else if (best.length) {
      contest.verdict = `${best.map((p) => p.name).join(' and ')} ${best.length > 1 ? 'were' : 'was'} the best`;
      spoken = this.ctx.say('boardWon', ...best.slice(0, 2).map(nameOf));
    } else {
      contest.verdict = 'Nobody won anything';
      spoken = this.ctx.say('boardNobody');
    }
    this.step.after(Math.max(contest.duels.length ? 6500 : 5000, spoken + 600), () => (this.round >= this.rounds ? this.openAwards() : this.startRound()));
    this.ctx.push();
  }

  // The end

  private worth(p: Player, award: AwardId) {
    const seat = this.seat(p);
    return { champion: seat.bests, unlucky: seat.lost, walker: seat.walked, spender: seat.spent }[award];
  }

  private openAwards() {
    this.stop();
    const others = (['unlucky', 'walker', 'spender'] as AwardId[]).filter((a) => this.ctx.players.some((p) => this.worth(p, a)));
    this.awards = ['champion', ...shuffle(others).slice(0, 1)];
    this.phase = 'awards';
    this.award = 0;
    this.ctx.music('tense');
    this.ctx.say('boardAwards');
    this.announceAward();
  }

  /** After a tie, it goes to whoever is further behind. */
  private announceAward() {
    const award = this.awards[this.award];
    this.awarded = undefined;
    const spoken = this.ctx.say(AWARD_LINES[award]);
    this.step.after(spoken + 300, () => {
      this.ctx.sfx('drumroll');
      this.step.after(2200, () => {
        const most = Math.max(...this.ctx.players.map((p) => this.worth(p, award)));
        this.awarded = [...this.ranking].reverse().find((p) => this.worth(p, award) === most)!;
        this.seat(this.awarded).trophies++;
        this.ctx.sfx('fanfare');
        const said = this.ctx.say('boardAwarded', nameOf(this.awarded));
        this.step.after(Math.max(3500, said + 600), () => {
          if (++this.award < this.awards.length) this.announceAward();
          else this.showFinal();
        });
        this.ctx.push();
      });
    });
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const { ranking } = this;
    const better = (a: Player, b: Player) => this.seat(a).trophies > this.seat(b).trophies || (this.seat(a).trophies === this.seat(b).trophies && this.seat(a).coins > this.seat(b).coins);
    const tied = (a: Player) => ranking.some((b) => b !== a && this.seat(a).trophies === this.seat(b).trophies);
    this.podium = new Podium(ranking.map((player) => {
      const { trophies, coins: n } = this.seat(player);
      return { player, place: ranking.filter((p) => better(p, player)).length + 1, note: !trophies && tied(player) ? coins(n) : `${trophies} ${trophies === 1 ? 'trophy' : 'trophies'}${tied(player) ? `, ${coins(n)}` : ''}` };
    }), this.board.name);
    this.podium.start(this.ctx, this.step, 'boardWinner', 'boardLoser');
  }

  // Players

  protected isDone(p: Player) {
    if (this.phase === 'contest') return this.contest.isDone(p);
    if (this.mode === 'roll') return !!this.plans.get(p)?.dice;
    const choice = this.choices.get(p);
    return !choice || choice.picked !== undefined;
  }

  action(p: Player, action: string, value: unknown) {
    if (!this.timer()) return;
    if (this.phase === 'contest') {
      const { stage } = this.contest;
      if (action === 'bet' && this.contest.bet(p, value)) this.submitted();
      else if (action === 'result' && this.contest.finish(p, value)) {
        this.ctx.sfx(this.contest.phone(p).me.result === 'win' ? 'pop' : 'tock');
        this.ctx.push();
        if (stage !== 'race' || !this.raceDecided()) this.advance();
      }
    } else if (this.phase !== 'board' || this.isDone(p)) return;
    else if (this.mode === 'roll') this.plan(p, action, value);
    else if (this.mode === 'choose' && action === 'choose') this.choose(p, value);
  }

  /** Once only one player is still racing, there is nothing left to win. */
  private raceDecided() {
    const racing = this.ctx.players.filter((p) => p.connected && !this.contest.isDone(p));
    if (racing.length !== 1) return false;
    this.settleContest();
    return true;
  }

  private plan(p: Player, action: string, value: unknown) {
    const plan = this.plans.get(p)!;
    if (action === 'roll') {
      this.roll(p);
      this.submitted();
      return;
    }
    if (action === 'way') {
      if (!Object.keys(this.board.forks).some((at) => this.board.spaces[Number(at)].next.includes(value as number))) return;
      plan.way = value as number;
    } else if (action === 'use') {
      const { item, target, number } = (value ?? {}) as Plan;
      plan.item = plan.target = plan.number = undefined;
      if (item && this.seat(p).items.includes(item) && !itemOf(item).passive) {
        const valid = itemOf(item).aimed ? this.others(p).some((o) => o.id === target)
          : item !== 'remote' || (Number.isInteger(number) && number! >= 1 && number! <= SIDES);
        if (valid) Object.assign(plan, { item, target: itemOf(item).aimed ? target : undefined, number: item === 'remote' ? number : undefined });
      }
    } else return;
    this.ctx.push();
  }

  private choose(p: Player, value: unknown) {
    const choice = this.choices.get(p);
    if (!choice) return;
    if (choice.kind === 'shop') {
      if (value !== 'nothing' && !(choice.offers.includes(value as ItemId) && itemOf(value as ItemId).price <= this.seat(p).coins)) return;
      choice.picked = value as ItemId | 'nothing';
    } else if (choice.kind === 'duel') {
      if (!choice.rivals.includes(value as string)) return;
      choice.picked = value as string;
    } else {
      if (!choice.places.includes(value as number)) return;
      choice.picked = value as number;
    }
    this.submitted();
  }

  autoplay(p: Player) {
    if (!this.timer() || this.isDone(p) || Math.random() < 0.4) return;
    if (this.phase === 'contest') {
      const { stage } = this.contest;
      const result = Math.random() < 0.75 ? 'win' : 'fail';
      if (stage === 'bet') this.action(p, 'bet', pick(this.contest.betsOf(p)));
      else if (stage !== 'race') this.action(p, 'result', result);
      else if (Math.random() < 0.6) this.action(p, 'result', { at: this.contest.phone(p).race!.at, result });
      return;
    }
    if (this.mode === 'roll') {
      const plan = this.plans.get(p)!;
      const { at, coins: mine, items } = this.seat(p);
      const usable = items.filter((i) => !itemOf(i).passive && (i !== 'ticket' || mine >= PRICE));
      if (!plan.item && usable.length && Math.random() < 0.6) {
        const far = distance(this.board, at, this.trophy);
        this.action(p, 'use', { item: pick(usable), target: this.ranking.find((o) => o !== p)!.id, number: mine >= PRICE && far >= 1 && far <= SIDES ? far : SIDES });
        return;
      }
      const fork = [at, ...ahead(this.board, at, SIDES)].find((i) => this.board.spaces[i].next.length > 1);
      if (fork !== undefined && plan.way === undefined) {
        const ways = this.board.spaces[fork].next;
        const nearest = [...ways].sort((a, b) => distance(this.board, a, this.trophy) - distance(this.board, b, this.trophy))[0];
        this.action(p, 'way', mine >= PRICE ? nearest : pick(ways));
        return;
      }
      this.action(p, 'roll', undefined);
      return;
    }
    const choice = this.choices.get(p)!;
    if (choice.kind === 'shop') this.action(p, 'choose', Math.random() < 0.8 ? pick(choice.offers) : 'nothing');
    else this.action(p, 'choose', choice.kind === 'duel' ? pick(choice.rivals) : pick(choice.places));
  }

  canSkip() {
    return this.phase === 'intro';
  }

  devActions(): DevAction[] {
    if (this.phase === 'intro' || this.phase === 'final') return [];
    const rolling = this.phase === 'board' && this.mode === 'roll';
    return [
      ...(rolling ? (['shop', 'duel', 'trap', 'event', 'wheel', 'warp'] as const).map((t) => ({ id: `to:${t}`, label: `Lands on: ${t}`, player: true })) : []),
      ...(this.phase === 'board' ? FORMATS.filter((f) => f.min <= this.ctx.players.length).map((f) => ({ id: `contest:${f.id}`, label: f.name })) : []),
      ...(this.phase !== 'awards' ? [{ id: 'last', label: 'Last round' }, { id: 'awards', label: 'Awards' }] : []),
      { id: 'trophy', label: 'Gets a trophy', player: true },
      { id: 'coins', label: 'Gets 20 coins', player: true },
      { id: 'items', label: 'Gets items', player: true },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.devActions().some((a) => a.id === action)) return;
    const [kind, what] = action.split(':');
    if (kind === 'contest') return this.openContest(what as FormatId);
    if (kind === 'last') {
      this.round = this.rounds - 1;
      return this.startRound();
    }
    if (kind === 'awards') return this.openAwards();
    if (!player) return;
    const seat = this.seat(player);
    if (kind === 'to') {
      if (this.isDone(player)) return;
      const steps = ahead(this.board, seat.at, SIDES).findIndex((at) => this.board.spaces[at].type === what) + 1;
      if (!steps) return this.ctx.reject(player, 'There is none within 10 spaces.');
      this.plans.get(player)!.dice = [steps];
      this.submitted();
      return;
    }
    if (kind === 'trophy') seat.trophies++;
    if (kind === 'coins') seat.coins += 20;
    if (kind === 'items') seat.items = shuffle(ITEMS).slice(0, MOST_ITEMS).map((i) => i.id);
    if (kind === 'game') {
      seat.trophies = Math.max(...[...this.seats.values()].map((s) => s.trophies)) + 1;
      return this.showFinal();
    }
    this.ctx.push();
  }

  // Views

  private state(): BoardState {
    return {
      board: this.board.id,
      round: this.round,
      rounds: this.rounds,
      double: this.double,
      seats: this.ctx.players.map((p) => {
        const { at, coins: n, trophies, items } = this.seat(p);
        return { id: p.id, at, coins: n, trophies, items: [...items], done: this.mode !== 'show' && this.isDone(p) };
      }),
      trophy: this.trophy,
      bananas: this.bananas,
      traps: this.traps,
    };
  }

  tvView(): SceneView<BoardTv | ContestTv | AwardsTv | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    if (this.phase === 'contest') return { scene: `contest-${this.round}`, timer: this.timer(), data: this.contest.tv() };
    if (this.phase === 'awards') {
      const data: AwardsTv = {
        seats: this.ctx.players.map((p) => ({ id: p.id, coins: this.seat(p).coins, trophies: this.seat(p).trophies })),
        award: this.awards[this.award], winner: this.awarded?.id, which: this.award + 1,
      };
      return { scene: `awards-${this.award}`, data };
    }
    const choosing = [...this.choices].map(([p, c]) => ({ id: p.id, what: c.kind }));
    const data: BoardTv = { ...this.state(), step: this.mode, mode: this.mode === 'show' ? this.now?.kind ?? 'rest' : this.mode, now: this.now, choosing: this.mode === 'choose' ? choosing : undefined };
    return { scene: 'play', timer: this.timer(), data };
  }

  playerView(p: Player): SceneView<BoardPhone | ContestPhone | AwardsPhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(p) };
    if (this.phase === 'contest') {
      const { stage, game } = this.contest;
      return { scene: `${stage === 'race' ? 'race' : 'contest'}-${this.round}-${game}-${stage}`, timer: this.timer(), data: this.contest.phone(p) };
    }
    if (this.phase === 'awards') return { scene: `awards-${this.award}`, data: { award: this.awards[this.award], mine: this.awarded === p, shown: !!this.awarded } };
    const plan = this.plans.get(p) ?? {};
    const choice = this.mode === 'choose' ? this.choices.get(p) : undefined;
    const data: BoardPhone = {
      ...this.state(),
      step: this.mode,
      mode: this.mode === 'roll' ? (plan.dice ? 'rolled' : 'plan') : choice && choice.picked === undefined ? choice.kind : 'wait',
      plan, choice, text: this.now?.text,
    };
    return { scene: `play-${this.round}-${this.mode}`, timer: this.timer(), data };
  }
}

export const board: GameDefinition<Board> = {
  id: 'board',
  name: "Norbert's Board Game",
  tagline: 'Roll, move, regret.',
  inspiredBy: 'Mario Party',
  min: 2,
  max: 8,
  minutes: 20,
  party: 'rivals',
  tags: ['kids', 'board', 'dice', 'quick'],
  intro: 'boardIntro',
  lines: SHOUTS,
  prepare: () => ({ content: pickUnused('board', BOARDS, 1)[0], lines: SHOUTS }),
  create: (ctx, content) => new BoardGame(ctx, content ?? pick(BOARDS)),
};
