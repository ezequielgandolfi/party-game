import type { LineKey } from '../../narration/lines.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TurnGame } from '../../server/turns.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import { countOf, GIFTS, LOSES, NAMES, worstOf, type Gift, type GiftsPhase, type GiftsPhone, type GiftsTv, type Pile } from './view.ts';

const COPIES = 8;
/** Fewer kinds with more players, so it doesn't take longer than 20 minutes. */
const kindsFor = (players: number) => (players === 3 ? 8 : players === 4 ? 7 : 6);
const TURN_MS = 50_000;
const JUDGE_MS = 40_000;
const PASS_MS = 40_000;

const CLAIMS: Record<Gift, LineKey> = {
  fish: 'giftsClaimFish', cover: 'giftsClaimCover', doll: 'giftsClaimDoll', sock: 'giftsClaimSock',
  cake: 'giftsClaimCake', clown: 'giftsClaimClown', jumper: 'giftsClaimJumper', gnome: 'giftsClaimGnome',
};

const add = (pile: Pile, gift: Gift, by: number) => void (pile[gift] = (pile[gift] ?? 0) + by);

interface Seat {
  hand: Pile;
  kept: Pile;
}

interface Offer {
  gift: Gift;
  claim: Gift;
  giver: Player;
  receiver: Player;
  seen: Player[];
  verdict?: 'true' | 'lie';
  keeper?: Player;
}

class GiftsGame extends TurnGame implements Game {
  private phase: 'intro' | GiftsPhase | 'final' = 'intro';
  private seats = new Map<Player, Seat>();
  /** The kinds in this game, always in the same order. */
  private kinds: Gift[];
  private number = 0;
  private starter: Player;
  private offer?: Offer;
  private podium?: Podium;

  constructor(ctx: GameContext) {
    super(ctx);
    for (const p of ctx.players) this.seats.set(p, { hand: {}, kept: {} });
    const used = shuffle(GIFTS).slice(0, kindsFor(ctx.players.length));
    this.kinds = GIFTS.filter((g) => used.includes(g));
    const deck = shuffle(this.kinds.flatMap((gift) => Array<Gift>(COPIES).fill(gift)));
    const order = shuffle([...ctx.players]);
    deck.forEach((gift, i) => add(this.seat(order[i % order.length]).hand, gift, 1));
    // Whoever has one card more than others goes first.
    this.starter = order[0];
  }

  private seat = (player: Player) => this.seats.get(player)!;

  private isKind = (value: unknown): value is Gift => this.kinds.includes(value as Gift);

  private get targets() {
    const holder = this.offer?.receiver ?? this.starter;
    return this.ctx.players.filter((p) => p !== holder && !this.offer?.seen.includes(p));
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('giftsIntro');
    this.step.hold(() => this.startTurn(this.starter));
  }

  private startTurn(player: Player) {
    this.stop();
    this.offer = undefined;
    this.starter = player;
    if (!countOf(this.seat(player).hand)) {
      this.lose(player, 'empty');
      return;
    }
    this.number++;
    this.phase = 'turn';
    this.ctx.music('tense');
    this.ctx.say('giftsTurn', nameOf(player));
    this.waitFor(player, TURN_MS, () => {
      const { hand } = this.seat(player);
      const gift = pick(this.kinds.filter((g) => hand[g]));
      this.give(player, gift, pick(this.targets), pick([gift, pick(this.kinds)]));
    });
  }

  private give(player: Player, gift: Gift, to: Player, claim: Gift) {
    this.stop();
    add(this.seat(player).hand, gift, -1);
    this.offer = { gift, claim, giver: player, receiver: to, seen: [player] };
    this.present();
  }

  private passOn(to: Player, claim: Gift) {
    this.stop();
    const offer = this.offer!;
    this.offer = { ...offer, claim, giver: offer.receiver, receiver: to };
    this.present();
  }

  private present() {
    const { receiver, claim } = this.offer!;
    this.phase = 'judge';
    this.ctx.sfx('whoosh');
    this.ctx.say(CLAIMS[claim], nameOf(receiver));
    this.waitFor(receiver, JUDGE_MS, () => this.judge(pick(['true', 'lie'])));
  }

  private peek(player: Player) {
    this.stop();
    this.offer!.seen.push(player);
    this.phase = 'peek';
    this.ctx.sfx('rattle');
    if (!this.ctx.talking()) this.ctx.say('giftsPeek', nameOf(player));
    this.waitFor(player, PASS_MS, () => this.passOn(pick(this.targets), pick([this.offer!.gift, this.offer!.claim])));
  }

  private judge(verdict: 'true' | 'lie') {
    this.stop();
    this.offer!.verdict = verdict;
    this.phase = 'unwrap';
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(Math.max(2000, this.ctx.say(verdict === 'true' ? 'giftsTrust' : 'giftsDoubt') + 200), () => this.open());
    this.ctx.push();
  }

  private open() {
    this.phase = 'open';
    this.ctx.sfx('paper');
    this.step.after(1300, () => this.reveal());
    this.ctx.push();
  }

  private reveal() {
    const offer = this.offer!;
    const honest = offer.gift === offer.claim;
    const right = honest === (offer.verdict === 'true');
    offer.keeper = right ? offer.giver : offer.receiver;
    this.phase = 'reveal';
    this.ctx.sfx(right ? 'good' : 'damage');
    this.ctx.buzz(offer.keeper, 400);
    const line = right ? (honest ? 'giftsBelieved' : 'giftsCaught') : honest ? 'giftsParanoid' : 'giftsFooled';
    this.step.after(Math.max(4000, this.ctx.say(line, nameOf(offer.keeper)) + 600), () => this.keep());
    this.ctx.push();
  }

  private keep() {
    const { keeper, gift } = this.offer!;
    const { kept } = this.seat(keeper!);
    add(kept, gift, 1);
    this.phase = 'keep';
    this.ctx.sfx('card');
    const lost = kept[gift]! >= LOSES;
    const danger = kept[gift] === LOSES - 1;
    const spoken = danger ? this.ctx.say('giftsDanger', nameOf(keeper!)) + 500 : 0;
    this.step.after(Math.max(2200, spoken), () => (lost ? this.lose(keeper!, 'four') : this.startTurn(keeper!)));
    this.ctx.push();
  }

  private lose(player: Player, how: 'four' | 'empty') {
    this.starter = player;
    this.phase = how;
    this.ctx.music('none');
    this.ctx.sfx('trombone');
    const spoken = this.ctx.say(how === 'four' ? 'giftsFour' : 'giftsEmpty', nameOf(player));
    this.step.after(Math.max(5000, spoken + 1000), () => this.showFinal(player));
    this.ctx.push();
  }

  /** The others are ranked by fewest presents, then by their biggest set. Equals share a place. */
  private showFinal(loser: Player, winner?: Player) {
    this.stop();
    this.phase = 'final';
    const kept = (p: Player) => this.seat(p).kept;
    const rank = (p: Player) => (p === winner ? -1 : countOf(kept(p)) * 10 + worstOf(kept(p)));
    const others = this.ctx.players.filter((p) => p !== loser).sort((a, b) => rank(a) - rank(b));
    const presents = (n: number) => `${n || 'No'} present${n === 1 ? '' : 's'}`;
    const set = GIFTS.find((g) => (kept(loser)[g] ?? 0) >= LOSES);
    const places = others.map((player) => ({ player, place: 1 + others.findIndex((p) => rank(p) === rank(player)), note: presents(countOf(kept(player))) }));
    this.podium = new Podium(
      [...places, { player: loser, place: places.length + 1, note: set ? `${LOSES} the same` : presents(countOf(kept(loser))) }],
      set ? `${loser.name} may keep all ${LOSES} ${NAMES[set].many}. There are no returns.` : 'The fewest horrible presents win.',
    );
    this.podium.start(this.ctx, this.step, 'giftsWinner', 'giftsLoser');
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.mayAct(player)) return;
    const { gift, claim, to } = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
    const target = this.targets.find((p) => p.id === to);
    if (this.phase === 'turn' && action === 'give' && this.isKind(gift) && this.seat(player).hand[gift] && target && this.isKind(claim)) {
      this.give(player, gift, target, claim);
    } else if (this.phase === 'judge' && action === 'judge' && (value === 'true' || value === 'lie')) this.judge(value);
    else if (this.phase === 'judge' && action === 'peek' && this.targets.length) this.peek(player);
    else if (this.phase === 'peek' && action === 'pass' && target && this.isKind(claim)) this.passOn(target, claim);
  }

  autoplay(player: Player) {
    if (!this.mayAct(player) || Math.random() > 0.25) return;
    const { hand, kept } = this.seat(player);
    const has = (p: Player, g: Gift) => this.seat(p).kept[g] ?? 0;
    /** Mostly to somebody who already has some of them. */
    const send = (gift: Gift) => {
      const to = Math.random() < 0.6 ? [...shuffle(this.targets)].sort((a, b) => has(b, gift) - has(a, gift))[0] : pick(this.targets);
      return { gift, to: to.id, claim: Math.random() < 0.5 ? gift : pick(this.kinds) };
    };
    if (this.phase === 'turn') {
      const held = shuffle(this.kinds.filter((g) => hand[g]));
      const nasty = held.sort((a, b) => Math.max(...this.targets.map((p) => has(p, b))) - Math.max(...this.targets.map((p) => has(p, a))));
      this.action(player, 'give', send(Math.random() < 0.6 ? nasty[0] : pick(held)));
    } else if (this.phase === 'peek') this.action(player, 'pass', send(this.offer!.gift));
    else if (this.targets.length && Math.random() < 0.4) this.action(player, 'peek', undefined);
    else {
      // Doubting is what gives them the fourth.
      const trust = (kept[this.offer!.claim] ?? 0) >= LOSES - 1 ? 0.7 : 0.5;
      this.action(player, 'judge', Math.random() < trust ? 'true' : 'lie');
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      { id: 'three', label: 'Has 3 of a kind', player: true },
      { id: 'four', label: 'Gets 4 of a kind', player: true },
      { id: 'empty', label: 'Has no cards left', player: true },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!player || this.phase === 'final') return;
    const { kept } = this.seat(player);
    const set = [...this.kinds].sort((a, b) => (kept[b] ?? 0) - (kept[a] ?? 0))[0];
    if (action === 'three') {
      kept[set] = LOSES - 1;
      this.ctx.push();
      return;
    }
    this.stop();
    if (action === 'four') {
      kept[set] = LOSES;
      this.offer = { gift: set, claim: set, giver: player, receiver: player, seen: [], keeper: player };
      this.lose(player, 'four');
    } else if (action === 'empty') {
      this.seat(player).hand = {};
      this.startTurn(player);
    } else if (action === 'game') {
      const others = this.ctx.players.filter((p) => p !== player);
      this.showFinal(others.sort((a, b) => countOf(this.seat(b).kept) - countOf(this.seat(a).kept))[0], player);
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private shared(): GiftsTv {
    const { offer } = this;
    const opened = this.phase !== 'judge' && this.phase !== 'peek' && this.phase !== 'unwrap';
    return {
      phase: this.phase as GiftsPhase,
      number: this.number,
      kinds: this.kinds,
      seats: this.ctx.players.map((p) => ({ id: p.id, hand: countOf(this.seat(p).hand), kept: this.seat(p).kept })),
      giver: (offer?.giver ?? this.starter).id,
      receiver: offer?.receiver.id,
      claim: offer?.claim,
      seen: offer?.seen.map((p) => p.id) ?? [],
      last: this.phase === 'judge' && !this.targets.length,
      verdict: offer?.verdict,
      present: opened ? offer?.gift : undefined,
      keeper: this.phase === 'empty' ? this.starter.id : offer?.keeper?.id,
    };
  }

  tvView(): SceneView<GiftsTv | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    return { scene: 'table', timer: this.timer(), data: this.shared() };
  }

  playerView(player: Player): SceneView<GiftsPhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    return {
      scene: 'table',
      timer: this.timer(),
      data: {
        ...this.shared(),
        hand: this.seat(player).hand,
        secret: this.offer?.seen.includes(player) ? this.offer.gift : undefined,
        targets: this.mayAct(player) ? this.targets.map((p) => p.id) : [],
      } satisfies GiftsPhone,
    };
  }
}

export const gifts: GameDefinition = {
  id: 'gifts',
  name: 'Regifting',
  tagline: 'A present for you. It is lovely. Honestly.',
  inspiredBy: 'Cockroach Poker',
  min: 3,
  max: 6,
  minutes: 20,
  party: 'rivals',
  tags: ['lies', 'cards'],
  intro: 'giftsIntro',
  create: (ctx) => new GiftsGame(ctx),
};
