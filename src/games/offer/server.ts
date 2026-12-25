import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player, Prepared } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { FINE, JUNK, TREASURE } from './things.ts';
import { BOXES, VALUES, type BoxView, type OfferPhone, type OfferSeat, type ShowView, type Stage } from './view.ts';

const SHOWS = 3;
export const OFFERS = 5;
const CHOOSE_MS = 25_000;
const OPEN_MS = 20_000;
const OFFER_MS = 30_000;
const REVEAL_MS = 1900;
const END_MS = 7000;
/** What Norbert pays for a box, compared to what it's worth on average. He gets more generous. */
const GENEROSITY = [0.5, 0.65, 0.8, 0.92, 1.02];
/** From here on, a box makes the others nervous. */
const RICH = 500;
const POOR = 40;

interface Content {
  /** One thing for each value, for every show. */
  things: { id: string }[][];
}

interface Box {
  value: number;
  thing: string;
  open: boolean;
}

interface Seat {
  player: Player;
  box?: number;
  deal?: number;
  picks: number;
  picked: number[];
  answer?: boolean;
  won?: number;
  deals: number;
}

/** How many boxes open before each offer, so that one is left on the table for the last one. */
export function planOpenings(onTable: number) {
  const plan = Array<number>(OFFERS).fill(1);
  for (let left = onTable - 1 - OFFERS, i = 0; left > 0; left--, i = (i + 1) % (OFFERS - 1)) plan[i]++;
  return plan.sort((a, b) => b - a);
}

export function offerFor(values: number[], round: number, mood = 0.94 + Math.random() * 0.12) {
  const worth = values.reduce((sum, v) => sum + v, 0) / values.length;
  const offer = worth * GENEROSITY[round - 1] * mood;
  return offer < 20 ? Math.max(1, Math.round(offer)) : 5 * Math.round(offer / 5);
}

class OfferGame extends TimedGame implements Game {
  private phase: 'intro' | 'show' | 'final' = 'intro';
  private stage: Stage = 'choose';
  private show = 0;
  private round = 1;
  private boxes: Box[] = [];
  private plan: number[] = [];
  private toOpen = 0;
  private now?: ShowView['now'];
  private offer?: number;
  private seats: Seat[];
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private content: Content) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'offer');
    this.seats = ctx.players.map((player) => ({ player, picks: 0, picked: [], deals: 0 }));
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('offerIntro');
    this.step.hold(() => {
      this.phase = 'show';
      this.newShow();
    });
  }

  private newShow() {
    this.stop();
    this.stage = 'choose';
    this.round = 1;
    this.offer = this.now = undefined;
    this.board.newRound();
    const things = this.content.things[this.show];
    markUsed('offer-things', things);
    this.boxes = shuffle(VALUES.map((value, i) => ({ value, thing: things[i].id, open: false })));
    this.plan = planOpenings(BOXES - this.seats.length);
    this.toOpen = this.plan[0];
    for (const s of this.seats) Object.assign(s, { box: undefined, deal: undefined, picks: 0, picked: [], answer: undefined, won: undefined });
    this.ctx.music('studio');
    this.ctx.say(this.show ? 'offerAgain' : 'offerChoose');
    this.collectCalmly(CHOOSE_MS, () => this.keepBoxes());
  }

  private keepBoxes() {
    for (const s of this.seats) s.box ??= pick(this.onTable());
    this.askToOpen();
  }

  /** The closed boxes that nobody keeps. */
  private onTable = () => this.boxes.map((_, i) => i).filter((i) => !this.boxes[i].open && this.seats.every((s) => s.box !== i));
  private stillIn = () => this.seats.filter((s) => s.deal === undefined);
  private closedValues = () => this.boxes.filter((b) => !b.open).map((b) => b.value);

  private askToOpen() {
    this.stop();
    this.stage = 'open';
    this.now = undefined;
    this.toOpen = Math.min(this.plan[this.round - 1], this.onTable().length - 1);
    for (const s of this.seats) Object.assign(s, { picks: 0, picked: [] });
    // Everybody chooses about as many boxes, and each time somebody else is the first to get one more.
    for (let i = 0; i < this.toOpen; i++) this.seats[(i + this.round + this.show) % this.seats.length].picks++;
    this.collectCalmly(OPEN_MS, () => this.openPicked());
    this.advance();
  }

  private openPicked() {
    this.stop();
    this.stage = 'reveal';
    const taken = this.seats.flatMap((s) => s.picked);
    for (const s of this.seats) {
      while (s.picked.length < s.picks) {
        const box = pick(this.onTable().filter((i) => !taken.includes(i)));
        s.picked.push(box);
        taken.push(box);
      }
    }
    const queue = this.seats.flatMap((s) => s.picked.map((box) => ({ box, by: s.player.id as string | undefined })));
    this.ctx.push();
    this.reveal(shuffle(queue), () => this.makeOffer());
  }

  /** Opens some boxes, one after another. */
  private reveal([next, ...rest]: { box: number; by?: string }[], done: () => void) {
    if (!next) {
      done();
      return;
    }
    const box = this.boxes[next.box];
    box.open = true;
    this.now = next;
    this.toOpen = rest.length;
    this.ctx.sfx(box.value >= RICH ? 'trombone' : box.value <= POOR ? 'good' : 'door');
    const chooser = this.seats.find((s) => s.player.id === next.by);
    if (!this.ctx.talking() && Math.random() < 0.6) {
      if (box.value >= RICH && chooser) this.ctx.say('offerRich', nameOf(chooser.player));
      else if (box.value <= POOR) this.ctx.say('offerJunk');
    }
    this.ctx.push();
    this.step.after(Math.max(REVEAL_MS, Math.min(this.ctx.talking(), 6000)), () => this.reveal(rest, done));
  }

  private makeOffer() {
    this.stop();
    this.stage = 'offer';
    this.now = undefined;
    this.offer = offerFor(this.closedValues(), this.round);
    for (const s of this.seats) s.answer = undefined;
    this.ctx.sfx('till');
    this.ctx.say(this.round === OFFERS ? 'offerLast' : 'offerMade');
    this.collectCalmly(OFFER_MS, () => this.hearAnswers());
  }

  private hearAnswers() {
    this.stop();
    this.stage = 'answer';
    // Alone there is no clock, so silence means that nobody is there anymore.
    if (this.seats.length === 1) this.seats[0].answer ??= true;
    const deals = this.stillIn().filter((s) => s.answer);
    for (const s of deals) {
      s.deal = s.won = this.offer!;
      s.deals++;
      this.board.award(s.player, s.deal);
    }
    this.ctx.sfx(deals.length ? 'coin' : 'boo');
    if (deals.length) this.ctx.say('offerDeal', ...deals.slice(0, 3).map((s) => nameOf(s.player)));
    else this.ctx.say('offerNoDeal');
    this.ctx.push();
    this.step.after(Math.max(2600, this.ctx.talking() + 300), () =>
      this.reveal(deals.map((s) => ({ box: s.box!, by: undefined })), () => this.comment(deals)));
  }

  /** Whoever took the money has just seen what was in the box. */
  private comment(deals: Seat[]) {
    const say = (line: LineKey, seat: Seat) => void this.ctx.say(line, nameOf(seat.player));
    const worth = (s: Seat) => this.boxes[s.box!].value;
    if (deals.length && !this.ctx.talking()) {
      const worst = deals.reduce((a, b) => (worth(b) > worth(a) ? b : a));
      say(worth(worst) > worst.deal! ? 'offerRegret' : 'offerClever', worst);
    }
    this.step.after(this.ctx.talking() + 300, () => this.goOn());
  }

  private goOn() {
    this.offer = undefined;
    if (this.stillIn().length && this.round < OFFERS) {
      this.round++;
      this.askToOpen();
      return;
    }
    const brave = this.stillIn();
    if (brave.length) this.ctx.say('offerOwn');
    this.now = undefined;
    this.ctx.push();
    this.step.after(Math.max(800, this.ctx.talking()), () => this.reveal(brave.map((s) => ({ box: s.box! })), () => this.endShow(brave)));
  }

  private endShow(brave: Seat[]) {
    this.stage = 'end';
    this.now = undefined;
    for (const s of brave) {
      s.won = this.boxes[s.box!].value;
      this.board.award(s.player, s.won);
    }
    for (const b of this.boxes) b.open = true;
    this.ctx.sfx('applause');
    if (!this.ctx.talking()) this.ctx.say('offerEnd');
    this.ctx.push();
    this.step.after(Math.max(END_MS, this.ctx.talking() + 800), () => {
      if (++this.show < SHOWS) this.newShow();
      else this.showFinal();
    });
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'offerWinner', loser: 'offerLoser', record: 'offerRecord', alone: 'offerAlone' }, (p) => {
      const { deals } = this.seatOf(p);
      return deals ? `took the money ${deals === 1 ? 'once' : deals === 2 ? 'twice' : `${deals} times`}` : 'never took the money';
    });
  }

  private seatOf = (player: Player) => this.seats.find((s) => s.player === player)!;

  protected isDone(player: Player) {
    const s = this.seatOf(player);
    if (this.stage === 'choose') return s.box !== undefined;
    if (this.stage === 'open') return s.picked.length >= s.picks;
    return s.deal !== undefined || s.answer !== undefined;
  }

  action(player: Player, action: string, value: unknown) {
    const s = this.seatOf(player);
    if (this.phase !== 'show' || !s || !this.collecting || this.isDone(player)) return;
    if (action === 'box' && this.stage !== 'offer') {
      const box = value as number;
      if (!this.onTable().includes(box) || this.seats.some((o) => o.picked.includes(box))) return;
      if (this.stage === 'choose') s.box = box;
      else s.picked.push(box);
    } else if (action === 'answer' && this.stage === 'offer' && typeof value === 'boolean') s.answer = value;
    else return;
    this.submitted();
  }

  autoplay(player: Player) {
    if (!this.collecting || Math.random() < 0.5) return;
    if (this.stage === 'offer') this.action(player, 'answer', Math.random() < 0.08 + 0.07 * this.round);
    else this.action(player, 'box', pick(this.onTable()));
  }

  devActions(): DevAction[] {
    if (this.phase !== 'show') return [];
    return [{ id: 'offer', label: 'Next offer' }, { id: 'last', label: 'Last offer' }, { id: 'show', label: 'Next show' }];
  }

  dev(action: string) {
    if (this.phase !== 'show' || !this.collecting) return;
    this.stop();
    for (const s of this.seats) s.box ??= pick(this.onTable());
    if (action === 'show') this.endShow(this.stillIn());
    else if (this.stage !== 'offer' && this.stillIn().length) {
      const until = action === 'last' ? OFFERS : this.round;
      for (; this.round <= until; this.round++) {
        for (const i of shuffle(this.onTable()).slice(0, Math.min(this.plan[this.round - 1], this.onTable().length - 1))) this.boxes[i].open = true;
      }
      this.round = until;
      this.toOpen = 0;
      this.makeOffer();
    } else this.hearAnswers();
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'show' && this.stage === 'end');
  }

  private boxViews(): BoxView[] {
    return this.boxes.map((b, i) => ({ owner: this.seats.find((s) => s.box === i)?.player.id, value: b.open ? b.value : undefined, thing: b.open ? b.thing : undefined }));
  }

  private seatView(s: Seat): OfferSeat {
    return { id: s.player.id, score: this.board.of(s.player), box: s.box, deal: s.deal, done: this.collecting && this.isDone(s.player), won: s.won };
  }

  tvView(): SceneView<ShowView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return {
      scene: `show-${this.show}`, timer: this.timer(),
      data: {
        stage: this.stage, show: Math.min(this.show + 1, SHOWS), shows: SHOWS, round: this.round, boxes: this.boxViews(), seats: this.seats.map((s) => this.seatView(s)),
        offer: this.offer, toOpen: this.toOpen, now: this.now,
      },
    };
  }

  playerView(player: Player): SceneView<OfferPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const s = this.seatOf(player);
    const closed = this.closedValues();
    return {
      scene: 'show', timer: this.timer(),
      data: {
        stage: this.stage, round: this.round, boxes: this.boxViews(), me: this.seatView(s), picks: s.picks, picked: s.picked, offer: this.offer, answer: s.answer,
        average: player.junior && closed.length ? Math.round(closed.reduce((sum, v) => sum + v, 0) / closed.length) : undefined,
      },
    };
  }
}

const JUNK_COUNT = VALUES.filter((v) => v <= POOR).length;
const TREASURE_COUNT = VALUES.filter((v) => v >= RICH).length;

export const offer: GameDefinition<Content> = {
  id: 'offer',
  name: 'Norbert\'s Best Offer',
  tagline: 'A closed box, or his money. One of them is a trick.',
  inspiredBy: 'Deal or No Deal',
  min: 1,
  max: 8,
  minutes: 12,
  party: 'rivals',
  tags: ['kids', 'money', 'risk'],
  intro: 'offerIntro',
  prepare(): Prepared<Content> {
    const fineCount = BOXES - JUNK_COUNT - TREASURE_COUNT;
    const picked = [[JUNK, JUNK_COUNT], [FINE, fineCount], [TREASURE, TREASURE_COUNT]].map(([items, count]) =>
      pickUnused('offer-things', items as typeof JUNK, SHOWS * (count as number)));
    const things = Array.from({ length: SHOWS }, (_, show) => picked.flatMap((items) => items.slice((show * items.length) / SHOWS, ((show + 1) * items.length) / SHOWS)));
    return { content: { things }, lines: [] };
  },
  create: (ctx, content) => new OfferGame(ctx, content),
};
