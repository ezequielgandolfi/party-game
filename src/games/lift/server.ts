import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TurnGame } from '../../server/turns.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import { complaints, complaintsIn, liftFor, type BlameView, type LiftPhase, type LiftPhone, type LiftTv } from './view.ts';

const HAND = 8;
const CHOOSE_MS = 30_000;
/** For the first turn of a round, with a whole new hand to read. */
const STUDY_MS = 45_000;
const PICK_MS = 20_000;

const liftsFor = (players: number) => (players < 4 ? 3 : 4);
/** For 2 to 10 players. By simulation, so that a lift is overloaded 0.5 to 0.8 times per turn at every size. */
const PLACES = [2, 3, 4, 5, 5, 6, 7, 8, 8];
const roundsFor = (players: number) => (players < 5 ? 3 : 2);
const highestFor = (players: number) => players * 10 + 4;

interface Entry { player: Player; card: number; lift?: number }

class LiftGame extends TurnGame implements Game {
  private phase: 'intro' | LiftPhase | 'final' = 'intro';
  private round = 0;
  private rounds: number;
  private places: number;
  /** Complaints that make a lift a terrible one to take. */
  private heavy: number;
  private faces = Math.floor(Math.random() * 1000);
  private lifts: number[][] = [];
  private hands = new Map<Player, number[]>();
  private totals = new Map<Player, number>();
  private chosen = new Map<Player, number>();
  private late = new Set<Player>();
  /** This turn's passengers, from the lowest to the highest. */
  private entries: Entry[] = [];
  private now?: Entry;
  private blame?: BlameView;
  private calm = false;
  private podium?: Podium;

  constructor(ctx: GameContext) {
    super(ctx);
    this.rounds = roundsFor(ctx.players.length);
    this.places = PLACES[ctx.players.length - 2];
    this.heavy = Math.max(6, this.places * 2);
    for (const p of ctx.players) this.totals.set(p, 0);
  }

  private hand = (player: Player) => this.hands.get(player)!;

  private get lasts() {
    return this.lifts.map((people) => people[people.length - 1]);
  }

  /** How long a passenger needs to walk in. Many players means many passengers. */
  private get stride() {
    return this.ctx.players.length > 6 ? 950 : 1250;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('liftIntro');
    this.step.hold(() => this.nextRound());
  }

  private nextRound() {
    const { players } = this.ctx;
    this.round++;
    this.faces++;
    const deck = shuffle(Array.from({ length: highestFor(players.length) }, (_, i) => i + 1));
    this.lifts = deck.splice(0, liftsFor(players.length)).sort((a, b) => a - b).map((n) => [n]);
    for (const p of players) this.hands.set(p, deck.splice(0, HAND).sort((a, b) => a - b));
    this.ctx.sfx('lift');
    this.ctx.say(this.round === this.rounds ? 'liftLast' : 'liftRound');
    this.nextTurn(STUDY_MS);
  }

  private nextTurn(ms = CHOOSE_MS) {
    this.stop();
    this.entries = [];
    this.now = undefined;
    this.blame = undefined;
    this.chosen.clear();
    this.late.clear();
    const { players } = this.ctx;
    if (!this.hand(players[0]).length) {
      this.endRound();
      return;
    }
    this.phase = 'choose';
    this.ctx.music('calm');
    if (this.hand(players[0]).length === 1) {
      this.reveal();
      return;
    }
    if (ms === CHOOSE_MS && !this.ctx.talking() && Math.random() < 0.5) this.ctx.say(this.calm ? 'liftCalm' : 'liftChoose');
    this.calm = true;
    this.collect(ms + this.ctx.talking(), () => {
      for (const p of players) if (!this.chosen.has(p)) this.late.add(p);
      this.reveal();
    });
  }

  private reveal() {
    this.stop();
    for (const p of this.ctx.players) {
      const hand = this.hand(p);
      const card = this.chosen.get(p) ?? this.advice(hand);
      hand.splice(hand.indexOf(card), 1);
      this.entries.push({ player: p, card });
    }
    this.entries.sort((a, b) => a.card - b.card);
    this.phase = 'reveal';
    this.ctx.sfx('whoosh');
    this.step.after(1900, () => this.nextPassenger());
    this.ctx.push();
  }

  private nextPassenger() {
    this.blame = undefined;
    const entry = this.entries.find((e) => e.lift === undefined);
    if (!entry) {
      this.nextTurn();
      return;
    }
    this.now = entry;
    const { player, card } = entry;
    const lift = liftFor(this.lasts, card);
    if (lift < 0) {
      this.phase = 'pick';
      this.calm = false;
      this.ctx.sfx('ding');
      this.ctx.say('liftLow', nameOf(player));
      this.waitFor(player, PICK_MS, () => this.take(entry, this.cheapest(), 'low'));
      return;
    }
    entry.lift = lift;
    const people = this.lifts[lift];
    if (people.length === this.places) {
      this.phase = 'overload';
      this.calm = false;
      this.ctx.sfx('overload');
      this.ctx.buzz(player, 500);
      this.ctx.say(complaintsIn(people) >= this.heavy ? 'liftHeavy' : 'liftOver', nameOf(player));
      this.step.after(1900, () => this.take(entry, lift, 'full'));
    } else {
      people.push(card);
      this.phase = 'enter';
      const full = people.length === this.places;
      this.ctx.sfx(full ? 'rattle' : 'pop');
      const quiet = !this.ctx.talking();
      if (quiet && card === 55) this.ctx.say('liftKing');
      else if (quiet && full && Math.random() < 0.4) this.ctx.say('liftFull');
      this.step.after(this.stride, () => this.nextPassenger());
    }
    this.ctx.push();
  }

  /** The passenger starts the lift again, and its owner answers for those who were inside. */
  private take(entry: Entry, lift: number, why: BlameView['why']) {
    this.stop();
    const { player, card } = entry;
    const points = complaintsIn(this.lifts[lift]);
    entry.lift = lift;
    this.lifts[lift] = [card];
    this.totals.set(player, this.totals.get(player)! + points);
    this.blame = { id: player.id, lift, points, why };
    this.phase = 'blame';
    this.ctx.sfx(points >= this.heavy ? 'trombone' : 'damage');
    this.step.after(Math.max(2300, this.ctx.talking() + 300), () => this.nextPassenger());
    this.ctx.push();
  }

  private cheapest() {
    const costs = this.lifts.map(complaintsIn);
    return costs.indexOf(Math.min(...costs));
  }

  /** The passenger that looks the least dangerous right now. */
  private advice(hand: number[]) {
    const { lasts } = this;
    const others = this.ctx.players.length - 1;
    const risk = (n: number) => {
      const lift = liftFor(lasts, n);
      if (lift < 0) return complaintsIn(this.lifts[this.cheapest()]) + 0.5;
      const free = this.places - this.lifts[lift].length;
      const gap = n - lasts[lift] - 1;
      const before = (gap * others * 1.6) / highestFor(others + 1);
      const chance = free ? Math.max(0, Math.min(1, (before - free + 1) / 2)) : 1;
      return complaintsIn(this.lifts[lift]) * chance + gap / 100;
    };
    return hand.reduce((best, n) => (risk(n) < risk(best) ? n : best));
  }

  private ranking() {
    return [...this.ctx.players].sort((a, b) => this.totals.get(a)! - this.totals.get(b)!);
  }

  private endRound() {
    if (this.round >= this.rounds) {
      this.showFinal();
      return;
    }
    this.phase = 'end';
    this.ctx.music('none');
    this.ctx.sfx('good');
    this.step.after(Math.max(4500, this.ctx.say('liftEnd', nameOf(this.ranking()[0])) + 800), () => this.nextRound());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const order = this.ranking();
    const total = (p: Player) => this.totals.get(p)!;
    this.podium = new Podium(order.map((player) => ({
      player, place: 1 + order.filter((p) => total(p) < total(player)).length, note: complaints(total(player)),
    })), 'The fewest complaints win');
    this.podium.start(this.ctx, this.step, 'liftWinner', 'liftLoser');
  }

  protected isDone(player: Player) {
    return this.phase === 'choose' ? this.chosen.has(player) : super.isDone(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'choose' && action === 'send') {
      if (!this.timer() || this.chosen.has(player) || !this.hand(player).includes(value as number)) return;
      this.chosen.set(player, value as number);
      this.submitted();
    }
    if (this.phase === 'pick' && action === 'take' && this.mayAct(player) && this.lifts[value as number]) this.take(this.now!, value as number, 'low');
  }

  autoplay(player: Player) {
    if (Math.random() > 0.3) return;
    if (this.phase === 'choose' && this.hand(player).length) {
      this.action(player, 'send', Math.random() < 0.6 ? this.advice(this.hand(player)) : pick(this.hand(player)));
    } else if (this.phase === 'pick') {
      this.action(player, 'take', Math.random() < 0.8 ? this.cheapest() : Math.floor(Math.random() * this.lifts.length));
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'choose' ? [
        { id: 'low', label: 'Has to pick a lift', player: true },
        { id: 'over', label: 'Overloads a lift', player: true },
        { id: 'round', label: 'Ends the rush hour' },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    if (action === 'round' && this.phase === 'choose') {
      this.stop();
      this.endRound();
    }
    if (!player) return;
    if (action === 'game') {
      const best = Math.min(...this.totals.values());
      this.totals.set(player, Math.max(0, best - 1));
      for (const [p, total] of this.totals) if (p !== player && total <= this.totals.get(player)!) this.totals.set(p, total + 1);
      this.showFinal();
    }
    if (this.phase !== 'choose' || (action !== 'low' && action !== 'over')) return;
    const mine = this.hand(player);
    if (action === 'low') {
      for (const list of [...this.hands.values(), ...this.lifts]) if (list.includes(1)) list[list.indexOf(1)] = mine[0];
      mine[0] = 1;
      this.chosen.set(player, 1);
    } else {
      const card = mine[mine.length - 1];
      const used = [...this.lifts.flat(), ...[...this.hands.values()].flat()];
      const free = Array.from({ length: card }, (_, i) => i + 1).filter((n) => !used.includes(n));
      const lift = Math.max(0, liftFor(this.lasts, card));
      this.lifts[lift] = [...this.lifts[lift], ...free].slice(-this.places).sort((a, b) => a - b);
      this.chosen.set(player, card);
    }
    this.reveal();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  tvView(): SceneView<LiftTv | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: { places: this.places } };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    const order = this.phase === 'end' ? this.ranking() : this.entries.length ? this.entries.map((e) => e.player) : this.ctx.players;
    return {
      scene: `table-${this.round}`,
      timer: this.timer(),
      data: {
        phase: this.phase,
        round: this.round,
        rounds: this.rounds,
        left: this.hand(this.ctx.players[0]).length,
        faces: this.faces,
        lifts: this.lifts,
        places: this.places,
        rows: order.map((p) => {
          const entry = this.entries.find((e) => e.player === p);
          return { id: p.id, total: this.totals.get(p)!, ready: this.chosen.has(p), card: entry?.card, lift: entry?.lift };
        }),
        now: this.now && { id: this.now.player.id, card: this.now.card, lift: this.now.lift },
        blame: this.blame,
      } satisfies LiftTv,
    };
  }

  playerView(player: Player): SceneView<LiftPhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.phone(player) };
    const entry = this.entries.find((e) => e.player === player);
    return {
      scene: `table-${this.round}`,
      timer: this.phase === 'choose' || player === this.active ? this.timer() : undefined,
      data: {
        phase: this.phase,
        faces: this.faces,
        lifts: this.lifts,
        places: this.places,
        hand: this.hand(player),
        total: this.totals.get(player)!,
        sent: this.chosen.get(player) ?? entry?.card,
        late: this.late.has(player),
        lift: entry?.lift,
        now: this.now && { id: this.now.player.id, card: this.now.card },
        mustPick: this.phase === 'pick' && this.active === player,
        blame: this.blame,
      } satisfies LiftPhone,
    };
  }
}

export const lift: GameDefinition = {
  id: 'lift',
  name: 'Full Lift',
  tagline: 'Going up. Unless you get in.',
  inspiredBy: '6 nimmt!',
  min: 2,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'cards', 'risk'],
  intro: 'liftIntro',
  create: (ctx) => new LiftGame(ctx),
};
