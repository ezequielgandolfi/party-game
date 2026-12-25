import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { ScorePhone, ScoresTv } from '../common/view.ts';
import { carry, chances, emptyTrack, isOver, push, ranking, roll, spaceOf, type Track } from './race.ts';
import {
  CRAWL_MS, ENVELOPES, freeSpaces, PIECE_PAYS, PRICES, RACE_PAYS, RACES, SECOND, SNAILS, START_COINS, TRACK, WAIT_PAYS,
  WRONG,
  type Choice, type FinishTv, type MoveView, type Piece, type RaceBet, type SnailsPhase, type SnailsPhone, type SnailsTv,
  type Ticket,
} from './view.ts';

const CHOOSE_MS = 20_000;
/** The first choices, when everything on the phone is new. */
const FIRST_MS = 35_000;
const LEARNING = 3;

const ALL = SNAILS.map((_, i) => i);
const NEXT = ['snailsRocket', 'snailsBrenda', 'snailsKevin', 'snailsDuchess', 'snailsPickle'] as const;
const called = (snail: number) => ({ text: `${SNAILS[snail]}.` });

interface Envelope { player: Player; bet: RaceBet; index: number }

class SnailsGame extends TimedGame implements Game {
  private phase: 'intro' | SnailsPhase | 'finish' | 'final' = 'intro';
  private race = 0;
  private leg = 0;
  private turn = 0;
  private track: Track = emptyTrack();
  private waiting: number[] = [];
  private sold = ALL.map(() => 0);
  private pieces: Piece[] = [];
  private tickets = new Map<Player, Ticket[]>();
  private bets = new Map<Player, RaceBet[]>();
  private chosen = new Map<Player, Choice>();
  private late = new Set<Player>();
  private gained = new Map<Player, number>();
  private now?: MoveView;
  private hit?: Piece;
  private envelopes: Envelope[] = [];
  private opened = 0;
  private scores: Scoreboard;
  /** For dev mode: what happens next instead of a surprise. */
  private planned?: { snail: number; steps: number };

  constructor(ctx: GameContext) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    for (const p of ctx.players) {
      this.scores.award(p, START_COINS);
      this.tickets.set(p, []);
    }
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('snailsIntro');
    this.step.hold(() => this.nextRace());
  }

  private nextRace() {
    this.race++;
    this.leg = 0;
    this.track = emptyTrack();
    for (const snail of shuffle(ALL)) this.track[roll()].push(snail);
    for (const p of this.ctx.players) this.bets.set(p, []);
    this.nextLeg();
  }

  private pay(player: Player, coins: number) {
    this.scores.award(player, Math.max(coins, -this.scores.of(player)));
  }

  private get racePays() {
    return RACE_PAYS[Math.min(this.leg, RACE_PAYS.length) - 1];
  }

  private nextLeg() {
    this.leg++;
    this.waiting = [...ALL];
    this.sold = ALL.map(() => 0);
    this.pieces = [];
    for (const p of this.ctx.players) this.tickets.set(p, []);
    this.gained.clear();
    this.ctx.music('race');
    this.ctx.sfx('whistle');
    this.ctx.say(this.leg > 1 ? 'snailsLeg' : this.race > 1 ? 'snailsSecond' : 'snailsFirst');
    this.choose();
  }

  private choose() {
    this.phase = 'choose';
    this.turn++;
    this.now = undefined;
    this.hit = undefined;
    this.chosen.clear();
    this.late.clear();
    this.gained.clear();
    if (!this.ctx.talking() && Math.random() < 0.35) this.ctx.say('snailsChoose');
    const ms = this.turn <= LEARNING ? FIRST_MS : CHOOSE_MS;
    this.collect(ms + this.ctx.talking(), () => this.showChoices(), this.turn <= LEARNING);
  }

  /** Everybody who takes the same ticket at once gets the same price, and it falls once for all of them. */
  private showChoices() {
    this.stop();
    this.phase = 'choices';
    const taken = new Set<number>();
    for (const p of this.ctx.players) {
      const choice = this.chosen.get(p);
      if (!choice) this.late.add(p);
      else if (choice.do === 'ticket') {
        this.tickets.get(p)!.push({ snail: choice.snail, pays: PRICES[this.sold[choice.snail]] });
        taken.add(choice.snail);
      } else if (choice.do === 'race') this.bets.get(p)!.push({ snail: choice.snail, on: choice.on, pays: this.racePays });
      else if (choice.do === 'wait') this.pay(p, WAIT_PAYS);
    }
    for (const snail of taken) this.sold[snail]++;
    this.ctx.sfx(taken.size ? 'card' : 'coin');
    this.step.after(2300, () => this.draw());
    this.ctx.push();
  }

  private draw() {
    this.phase = 'draw';
    this.ctx.sfx('rattle');
    this.step.after(1200, () => this.showDrawn());
    this.ctx.push();
  }

  private showDrawn() {
    const { snail, steps } = this.planned ?? { snail: pick(this.waiting), steps: roll() };
    this.planned = undefined;
    const stack = this.track[spaceOf(this.track, snail)];
    this.now = { snail, steps, riders: stack.slice(stack.indexOf(snail) + 1), passed: [] };
    this.phase = 'drawn';
    this.ctx.sfx('ding');
    if (this.ctx.talking() < 500) this.ctx.say(NEXT[snail]);
    this.step.after(1700, () => this.crawl());
    this.ctx.push();
  }

  /** Moves the current snail, and notes whom it has overtaken. */
  private advanceSnail(steps: number) {
    const now = this.now!;
    const before = ranking(this.track);
    const { to } = carry(this.track, now.snail, steps);
    const after = ranking(this.track);
    const ahead = (order: number[], snail: number) => order.indexOf(snail) < order.indexOf(now.snail);
    const stack = this.track[to];
    this.now = {
      ...now,
      passed: ALL.filter((s) => !now.riders.includes(s) && ahead(before, s) && !ahead(after, s)),
      under: stack[stack.indexOf(now.snail) - 1],
    };
    return { to, leads: before[0] !== after[0] };
  }

  private crawl() {
    const { snail, steps, riders } = this.now!;
    this.phase = 'crawl';
    this.waiting = this.waiting.filter((s) => s !== snail);
    const from = spaceOf(this.track, snail);
    const { to, leads } = this.advanceSnail(steps);
    this.ctx.sfx('slime');
    const ms = (to - from) * CRAWL_MS;
    const piece = this.pieces.find((p) => p.space === to);
    if (isOver(this.track)) this.step.after(ms + 500, () => this.finishLine());
    else if (piece) this.step.after(ms + 350, () => this.land(piece));
    else this.step.after(ms + 900, () => {
      this.comment(leads, riders.length, steps);
      this.proceed();
    });
    this.ctx.push();
  }

  private comment(leads: boolean, riders: number, steps: number) {
    if (leads) this.ctx.say('snailsLead', called(ranking(this.track)[0]));
    else if (this.ctx.talking() > 300 || Math.random() < 0.4) return;
    else if (this.now!.under !== undefined && this.track[spaceOf(this.track, this.now!.snail)].length > 3) this.ctx.say('snailsStack');
    else if (riders) this.ctx.say('snailsRide');
    else if (steps !== 2) this.ctx.say(steps === 1 ? 'snailsShort' : 'snailsFar');
  }

  private land(piece: Piece) {
    this.phase = 'garden';
    this.hit = piece;
    const owner = this.ctx.players.find((p) => p.id === piece.by)!;
    this.pay(owner, PIECE_PAYS);
    this.gained.set(owner, PIECE_PAYS);
    this.ctx.sfx(piece.kind === 'lettuce' ? 'chomp' : 'trombone');
    this.ctx.buzz(owner, 200);
    this.advanceSnail(push(piece));
    const spoken = this.ctx.say(piece.kind === 'lettuce' ? 'snailsLettuce' : 'snailsSalt', nameOf(owner));
    this.step.after(Math.max(2600, spoken - 1500), () => {
      if (isOver(this.track)) this.finishLine();
      else this.proceed();
    });
    this.ctx.push();
  }

  private proceed() {
    if (this.waiting.length) this.choose();
    else this.payLeg();
  }

  private finishLine() {
    this.phase = 'over';
    this.ctx.music('none');
    this.ctx.sfx('applause');
    this.step.after(Math.max(4500, this.ctx.say('snailsFinish', called(ranking(this.track)[0])) + 500), () => this.payLeg());
    this.ctx.push();
  }

  private payLeg() {
    this.stop();
    this.phase = 'pay';
    this.now = undefined;
    this.hit = undefined;
    this.gained.clear();
    const [first, second] = ranking(this.track);
    for (const p of this.ctx.players) {
      const mine = this.tickets.get(p)!;
      for (const t of mine) t.won = t.snail === first ? t.pays : t.snail === second ? SECOND : -WRONG;
      const total = mine.reduce((sum, t) => sum + t.won!, 0);
      const before = this.scores.of(p);
      this.pay(p, total);
      this.gained.set(p, this.scores.of(p) - before);
    }
    const best = Math.max(...this.gained.values());
    const lucky = this.ctx.players.filter((p) => this.gained.get(p) === best);
    this.ctx.sfx(best > 0 ? 'coin' : 'damage');
    const over = isOver(this.track);
    let spoken = over ? 0 : this.ctx.say('snailsLegEnd', called(first));
    if (best > 2 && lucky.length === 1) spoken = this.ctx.say('snailsRich', nameOf(lucky[0]));
    else if (best <= 0) spoken = this.ctx.say('snailsPoor');
    this.step.after(Math.max(6500, spoken + 700), () => (over ? this.openEnvelopes() : this.nextLeg()));
    this.ctx.push();
  }

  /** Bets on the last snail first, and in both cases the poorest player first. */
  private openEnvelopes() {
    this.phase = 'finish';
    this.gained.clear();
    this.now = undefined;
    this.hit = undefined;
    this.opened = 0;
    const poorest = [...this.ctx.players].sort((a, b) => this.scores.of(a) - this.scores.of(b));
    const all = poorest.flatMap((player) => this.bets.get(player)!.map((bet, index) => ({ player, bet, index })));
    this.envelopes = [...all.filter((e) => e.bet.on === 'last'), ...all.filter((e) => e.bet.on === 'first')];
    this.ctx.sfx('drumroll');
    this.step.after(this.ctx.say(all.length ? 'snailsEnvelopes' : 'snailsNoBets') + 600, () => this.openNext());
    this.ctx.push();
  }

  private worth({ snail, on, pays }: RaceBet) {
    const order = ranking(this.track);
    return snail === order[on === 'first' ? 0 : order.length - 1] ? pays : -WRONG;
  }

  private openNext() {
    const envelope = this.envelopes[this.opened];
    if (!envelope) {
      this.step.after(this.ctx.talking() + 2200, () => (this.race < RACES ? this.nextRace() : this.showFinal()));
      return;
    }
    this.opened++;
    const { player, bet } = envelope;
    const won = this.worth(bet);
    this.pay(player, won);
    this.ctx.sfx(won > 0 ? 'coin' : 'paper');
    this.ctx.buzz(player, won > 0 ? 300 : 100);
    if (won >= 4 && this.ctx.talking() < 400) this.ctx.say('snailsRight', nameOf(player));
    else if (won < 0 && !this.ctx.talking() && Math.random() < 0.5) this.ctx.say('snailsWrong', nameOf(player));
    const pace = Math.max(1000, Math.min(2000, 26_000 / this.envelopes.length));
    this.step.after(won > 0 ? pace + 600 : pace, () => this.openNext());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.scores.newRound();
    this.scores.finale(this.ctx, this.step, 'snailsWinner', 'snailsLoser');
  }

  protected isDone(player: Player) {
    return this.chosen.has(player);
  }

  private read(player: Player, value: unknown): Choice | undefined {
    const v = (value ?? {}) as Record<string, unknown>;
    const snail = v.snail as number;
    if (v.do === 'wait') return { do: 'wait' };
    if (v.do === 'ticket' && ALL.includes(snail) && this.sold[snail] < PRICES.length) return { do: 'ticket', snail };
    if (v.do === 'race' && ALL.includes(snail) && (v.on === 'first' || v.on === 'last')) {
      const mine = this.bets.get(player)!;
      if (mine.length < ENVELOPES && !mine.some((b) => b.snail === snail)) return { do: 'race', snail, on: v.on };
    }
    if (v.do === 'garden' && (v.kind === 'lettuce' || v.kind === 'salt') && !this.pieces.some((p) => p.by === player.id)) {
      const space = v.space as number;
      if (freeSpaces(this.track, this.pieces).includes(space)) return { do: 'garden', kind: v.kind, space };
      if (Number.isInteger(space)) this.ctx.reject(player, 'Somebody was faster. Choose another space.');
    }
    return undefined;
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'choose' || action !== 'choose' || !this.timer() || this.chosen.has(player)) return;
    const choice = this.read(player, value);
    if (!choice) return;
    this.chosen.set(player, choice);
    // Everybody sees garden stuff at once, so two players never want the same space.
    if (choice.do === 'garden') this.pieces.push({ kind: choice.kind, space: choice.space, by: player.id });
    this.submitted();
  }

  private idea(player: Player): Choice {
    const { first, second } = chances(this.track, this.waiting, this.pieces);
    const order = ranking(this.track);
    const noise = () => 0.6 + Math.random() * 0.8;
    const ideas: { choice: Choice; worth: number }[] = [{ choice: { do: 'wait' }, worth: WAIT_PAYS * noise() }];
    for (const snail of ALL) {
      const pays = PRICES[this.sold[snail]];
      const worth = pays * first[snail] + SECOND * second[snail] - WRONG * (1 - first[snail] - second[snail]);
      if (pays) ideas.push({ choice: { do: 'ticket', snail }, worth: worth * noise() });
    }
    const progress = spaceOf(this.track, order[0]) / TRACK;
    const sure = 0.3 + progress * 0.4;
    const race = (this.racePays * sure - (1 - sure)) * noise();
    ideas.push({ choice: { do: 'race', snail: order[Math.random() < 0.7 ? 0 : 1], on: 'first' }, worth: race });
    ideas.push({ choice: { do: 'race', snail: order[order.length - (Math.random() < 0.7 ? 1 : 2)], on: 'last' }, worth: race });
    const space = pick(freeSpaces(this.track, this.pieces).slice(0, 5));
    if (space) {
      const kind = Math.random() < 0.5 ? 'lettuce' : 'salt';
      ideas.push({ choice: { do: 'garden', kind, space }, worth: this.waiting.length * 0.4 * noise() });
    }
    const allowed = ideas.filter(({ choice }) => choice.do === 'wait' || choice.do === 'ticket' || this.read(player, choice));
    return allowed.reduce((a, b) => (b.worth > a.worth ? b : a)).choice;
  }

  autoplay(player: Player) {
    if (this.phase === 'choose' && !this.isDone(player) && Math.random() < 0.2) this.action(player, 'choose', this.idea(player));
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'choose' ? [
        { id: 'lettuce', label: 'Gets a snail on their lettuce', player: true },
        { id: 'salt', label: 'Gets a snail on their salt', player: true },
        { id: 'leg', label: 'Ends the leg' },
        { id: 'line', label: 'A snail crosses the line' },
      ] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'final') return;
    if (action === 'game' && player) {
      this.scores.putFirst(player, 1);
      this.showFinal();
    }
    if (this.phase !== 'choose') return;
    if (action === 'leg') this.payLeg();
    if (action === 'line') {
      const [snail] = this.waiting;
      const from = this.track[spaceOf(this.track, snail)];
      this.track[TRACK].push(...from.splice(from.indexOf(snail)));
      this.pieces = this.pieces.filter((p) => p.space !== TRACK);
      this.planned = { snail, steps: 1 };
      this.showChoices();
    }
    if ((action === 'lettuce' || action === 'salt') && player) {
      const [snail] = this.waiting;
      const from = spaceOf(this.track, snail);
      const space = [1, 2, 3].map((n) => from + n).find((n) => n <= TRACK && !this.track[n].length);
      if (!space) return;
      this.pieces = this.pieces.filter((p) => p.by !== player.id && Math.abs(p.space - space) > 1);
      this.pieces.push({ kind: action, space, by: player.id });
      this.planned = { snail, steps: space - from };
      this.showChoices();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private shared() {
    const { race, leg, track, waiting, sold, racePays, pieces } = this;
    return { race, leg, track, waiting, sold, racePays, pieces };
  }

  private finishView(): FinishTv {
    const order = ranking(this.track);
    const seen = this.envelopes.slice(0, this.opened);
    const open = seen[seen.length - 1];
    return {
      race: this.race,
      first: order[0],
      last: order[order.length - 1],
      rows: this.ctx.players.map((p) => ({
        id: p.id,
        coins: this.scores.of(p),
        envelopes: this.bets.get(p)!.map((bet, index) =>
          (seen.some((e) => e.player === p && e.index === index) ? { bet, won: this.worth(bet) } : {})),
      })),
      open: open && { id: open.player.id, index: open.index },
      opened: this.opened,
      of: this.envelopes.length,
    };
  }

  tvView(): SceneView<SnailsTv | FinishTv | ScoresTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'finish') return { scene: `finish-${this.race}`, data: this.finishView() };
    if (this.phase === 'final') return { scene: 'final', data: this.scores.tv() };
    return {
      scene: `race-${this.race}`,
      timer: this.timer(),
      data: {
        ...this.shared(),
        phase: this.phase,
        rows: this.ctx.players.map((p) => ({
          id: p.id,
          coins: this.scores.of(p),
          ready: this.chosen.has(p),
          did: this.phase === 'choose' || this.phase === 'pay' ? undefined : this.late.has(p) ? 'late' : this.chosen.get(p)?.do,
          tickets: this.tickets.get(p)!,
          sealed: this.bets.get(p)!.length,
          gained: this.gained.get(p),
        })),
        now: this.now,
        hit: this.hit,
      } satisfies SnailsTv,
    };
  }

  playerView(player: Player): SceneView<SnailsPhone | ScorePhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.scores.phone(player) };
    const order = ranking(this.track);
    const finish = this.phase === 'finish';
    return {
      scene: `race-${this.race}`,
      timer: this.timer(),
      data: {
        ...this.shared(),
        phase: this.phase,
        coins: this.scores.of(player),
        tickets: this.tickets.get(player)!,
        bets: this.bets.get(player)!,
        chosen: this.chosen.get(player),
        late: this.late.has(player),
        gained: this.phase === 'pay' ? this.gained.get(player) : undefined,
        first: finish ? order[0] : undefined,
        last: finish ? order[order.length - 1] : undefined,
      } satisfies SnailsPhone,
    };
  }
}

const names = SNAILS.map((_, i) => called(i).text);

export const snails: GameDefinition<undefined> = {
  id: 'snails',
  name: 'Snail Derby',
  tagline: 'The slowest way to lose money.',
  inspiredBy: 'Camel Up',
  min: 3,
  max: 8,
  minutes: 20,
  party: 'rivals',
  tags: ['kids', 'board', 'dice', 'money'],
  intro: 'snailsIntro',
  lines: names,
  prepare: () => ({ content: undefined, lines: names }),
  create: (ctx) => new SnailsGame(ctx),
};
