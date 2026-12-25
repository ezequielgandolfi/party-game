import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { ScorePhone, ScoresTv } from '../common/view.ts';
import { ALL_CARDS, CARDS, choices, EXTRA_CARDS, fits, POLISH, PREVIEW, UNKNOWN, useful, type ActionCard } from './cards.ts';
import { MOANS } from './moans.ts';
import { ALL_NOBLES, NOBLES, scoreOf, worth, type Group, type Head } from './nobles.ts';
import { DAYS, TURN_SECONDS, type DayView, type QueuePhase, type QueuePhone, type QueueTable, type QueueTv, type TurnChoice } from './view.ts';

const TURN_MS = TURN_SECONDS * 1000;
const GIVE_MS = 15_000;
const ARRIVE_MS = 3000;
const CARD_MS = 2300;
const MOVE_MS = 1900;
const WALK_MS = 1100;
const CHOP_MS = 1300;
const TAKEN_MS = 2600;
const DAY_MS = 8000;

const FIRST_HAND = 4;
const MOST_CARDS = 6;
/** Chosen so that everybody has the same number of turns. */
const QUEUE_SIZE: Record<number, number> = { 2: 10, 3: 12, 4: 12, 5: 10 };
const LONGEST = 12;

/** The nobles of a game, for the longest queues. Couples always come together. */
const QUOTA: Record<Exclude<Group, 'couple'>, number> = { royal: 8, office: 8, guard: 5, kitchen: 5, beloved: 4, fool: 2 };
const COUPLES = 2;

interface Deck {
  days: string[][];
  reserve: string[];
}

function pickNobles(): Deck {
  const chosen = (Object.keys(QUOTA) as (keyof typeof QUOTA)[])
    .flatMap((group) => pickUnused('queue', ALL_NOBLES.filter((n) => n.group === group), QUOTA[group]));
  const halves = ALL_NOBLES.filter((n) => n.partner && n.id < n.partner);
  for (const half of pickUnused('queue', halves, COUPLES)) chosen.push(half, NOBLES[half.partner!]);
  const ids = shuffle(chosen).map((n) => n.id);
  return {
    days: Array.from({ length: DAYS }, (_, i) => ids.slice(i * LONGEST, (i + 1) * LONGEST)),
    // A guest without the other half would promise points that can't be won.
    reserve: shuffle(ALL_NOBLES.filter((n) => !ids.includes(n.id) && !n.partner)).map((n) => n.id),
  };
}

interface Seat {
  hand: string[];
  heads: Head[];
  fresh?: number;
}

class QueueGame extends TurnGame implements Game {
  private phase: 'intro' | QueuePhase | 'day' | 'final' = 'intro';
  private day = 0;
  private size: number;
  private days: string[][];
  private reserve: string[];
  private deck: string[] = [];
  private discard: string[] = [];
  private seats = new Map<Player, Seat>();
  private queue: string[] = [];
  private locked: string[] = [];
  private first: Player;
  private turn: Player;
  private hushed?: Player;
  private played?: QueueTable['played'];
  private twice = false;
  private polish = 0;
  private victim?: string;
  private moans: string[] = [];
  private taken?: { by: Player; worth: number };
  private board: Scoreboard;

  constructor(ctx: GameContext, { days, reserve }: Deck) {
    super(ctx);
    this.size = QUEUE_SIZE[ctx.players.length];
    this.reserve = [...reserve];
    this.days = days.map((ids) => {
      const spare = ids.filter((id) => ['royal', 'office', 'kitchen'].includes(NOBLES[id].group)).slice(0, ids.length - this.size);
      this.reserve.push(...spare);
      return ids.filter((id) => !spare.includes(id)).slice(0, this.size);
    });
    this.deck = shuffle(ALL_CARDS.flatMap(({ id, copies }) => Array<string>(copies).fill(id)));
    for (const p of ctx.players) this.seats.set(p, { hand: this.deck.splice(0, FIRST_HAND), heads: [] });
    this.board = new Scoreboard(ctx.players);
    this.first = pick(ctx.players);
    this.turn = this.first;
  }

  private seat = (player: Player) => this.seats.get(player)!;
  private score = (player: Player) => scoreOf(this.seat(player).heads);
  private rivals = (player: Player) => this.ctx.players.filter((p) => p !== player);

  private get ranking() {
    return [...this.ctx.players].sort((a, b) => this.score(b) - this.score(a));
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('queueIntro');
    this.step.hold(() => this.startDay());
  }

  private startDay() {
    this.stop();
    if (this.day) this.first = this.after(this.first)!;
    this.queue = this.days[this.day++];
    markUsed('queue', this.queue.map((id) => NOBLES[id]));
    this.locked = [];
    this.hushed = undefined;
    this.turn = this.first;
    this.clearTurn();
    this.phase = 'arrive';
    this.ctx.music(this.day === DAYS ? 'tense' : 'calm');
    this.ctx.sfx('door');
    this.ctx.say(this.day === DAYS ? 'queueLastDay' : 'queueDay');
    this.step.after(ARRIVE_MS, () => this.startTurn(this.first));
    this.ctx.push();
  }

  private clearTurn() {
    this.played = undefined;
    this.victim = undefined;
    this.taken = undefined;
    this.twice = false;
    this.polish = 0;
  }

  private startTurn(player: Player) {
    this.clearTurn();
    this.turn = player;
    this.phase = 'turn';
    this.waitFor(player, TURN_MS, () => this.walk());
  }

  private show(phase: QueuePhase, ms: number, next: () => void) {
    this.stop();
    this.phase = phase;
    this.step.after(ms, next);
    this.ctx.push();
  }

  /** A comment that isn't worth waiting for. */
  private remark(key: 'queueMove' | 'queueChaos' | 'queueLunch' | 'queueGuest') {
    if (!this.ctx.talking()) this.ctx.say(key);
  }

  private playable(player: Player, card: ActionCard) {
    if (card.special === 'steal') return this.rivals(player).some((p) => this.seat(p).hand.length);
    if (card.special === 'basket') return this.seat(player).heads.length > 0 && this.rivals(player).some((p) => this.seat(p).heads.length);
    return useful(card, this.queue, this.locked);
  }

  private play(player: Player, card: ActionCard, nobles: string[], other?: Player) {
    const { hand } = this.seat(player);
    const at = hand.indexOf(card.id);
    hand.splice(at, 1);
    this.seat(player).fresh = undefined;
    this.discard.push(card.id);
    this.played = { card: card.id, nobles: [...nobles, ...(card.moves?.(this.queue) ?? [])], player: other?.id };
    this.ctx.sfx('card');
    if (card.special === 'nobody') this.remark('queueLunch');
    else if (card.art === 'guest') this.remark('queueGuest');
    else if (card.chaos) this.remark('queueChaos');
    else if (!other && Math.random() < 0.6) this.remark('queueMove');
    this.show('card', CARD_MS, () => this.apply(player, card, nobles, other));
  }

  private apply(player: Player, card: ActionCard, nobles: string[], other?: Player) {
    if (card.run) {
      const before = this.queue;
      this.queue = card.run(before, nobles, { mix: shuffle, fresh: () => this.reserve.shift()! });
      const home = before.filter((id) => !this.queue.includes(id));
      this.locked = this.locked.filter((id) => !home.includes(id));
      this.reserve.push(...home);
      this.ctx.sfx('whoosh');
    } else this.ctx.sfx(card.special === 'polish' || card.special === 'twice' ? 'clang' : card.locks ? 'stamp' : 'pop');
    if (card.locks) this.locked.push(nobles[0]);
    if (card.special === 'twice') this.twice = true;
    if (card.special === 'polish') this.polish = POLISH;
    if (card.special === 'hush') this.hushed = this.after(player);
    if (card.special === 'draw') this.draw(player, EXTRA_CARDS);
    if (card.special === 'steal') {
      const from = this.seat(other!);
      from.fresh = undefined;
      const [stolen] = from.hand.splice(Math.floor(Math.random() * from.hand.length), 1);
      this.give(player, stolen);
      this.ctx.say('queueRobbed', nameOf(other!));
    }
    if (card.special === 'basket') {
      const [mine, theirs] = [this.seat(player).heads, this.seat(other!).heads];
      [mine[mine.length - 1], theirs[theirs.length - 1]] = [theirs[theirs.length - 1], mine[mine.length - 1]];
      this.ctx.say('queueRobbed', nameOf(other!));
    }
    this.show('move', MOVE_MS, () => (card.special === 'nobody' ? this.endTurn() : this.walk()));
  }

  private give(player: Player, card: string) {
    const seat = this.seat(player);
    seat.hand.push(card);
    seat.fresh = seat.hand.length - 1;
  }

  private draw(player: Player, count: number) {
    for (let i = 0; i < count && this.seat(player).hand.length < MOST_CARDS; i++) {
      if (!this.deck.length) this.deck = shuffle(this.discard.splice(0));
      const card = this.deck.pop();
      if (card) this.give(player, card);
    }
  }

  private walk() {
    this.victim = this.queue[0];
    this.queue = this.queue.slice(1);
    this.locked = this.locked.filter((id) => id !== this.victim);
    this.taken = undefined;
    this.ctx.sfx('rattle');
    this.show('walk', WALK_MS, () => this.chop());
  }

  private chop() {
    if (!this.moans.length) this.moans = shuffle(MOANS);
    this.moans.push(this.moans.shift()!);
    this.ctx.sfx('chop');
    this.ctx.buzz(this.turn, 120);
    const isFool = NOBLES[this.victim!].group === 'fool';
    const rivals = this.rivals(this.turn);
    this.show('chop', CHOP_MS, () => {
      if (!isFool) this.take(this.turn);
      else if (rivals.length === 1) this.take(rivals[0]);
      else {
        this.phase = 'give';
        this.waitFor(this.turn, GIVE_MS, () => this.take(this.ranking.find((p) => p !== this.turn)!));
      }
    });
  }

  private take(player: Player) {
    const id = this.victim!;
    const { group, card, partner, lines } = NOBLES[id];
    const { heads } = this.seat(player);
    const head: Head = this.polish ? { id, extra: this.polish } : { id };
    const gain = worth(heads, head);
    this.polish = 0;
    heads.push(head);
    if (card) this.draw(player, 1);
    this.taken = { by: player, worth: gain };
    this.ctx.sfx(gain < 0 ? 'trombone' : gain >= 4 ? 'good' : 'coin');

    const guards = heads.filter((h) => NOBLES[h.id].group === 'guard').length;
    if (partner && heads.some((h) => h.id === partner)) this.ctx.say('queueCouple', nameOf(player));
    else if (group === 'fool') this.ctx.say('queueFool', nameOf(player));
    else if (this.ctx.talking() < 1500) {
      if (group === 'guard' && guards > 1) this.ctx.say('queueGuards');
      else if (Math.random() < 0.65) this.ctx.say({ text: pick(lines) });
      else if (gain < 0) this.ctx.say('queueBad', nameOf(player));
      else if (gain >= 4) this.ctx.say('queueGood', nameOf(player));
      else this.ctx.say('queueHead');
    }
    this.show('taken', TAKEN_MS, () => {
      if (!this.twice || !this.queue.length) return this.endTurn();
      this.twice = false;
      this.walk();
    });
  }

  private endTurn() {
    const player = this.turn;
    this.seat(player).fresh = undefined;
    this.draw(player, 1);
    if (this.hushed === player) this.hushed = undefined;
    if (this.queue.length) this.startTurn(this.after(player)!);
    else this.sunset();
  }

  private sunset() {
    this.stop();
    this.clearTurn();
    this.phase = 'day';
    this.ctx.music('none');
    this.ctx.sfx('organ');
    let spoken = this.ctx.say('queueSunset');
    const [best, second] = this.ranking;
    if (this.day < DAYS && this.score(best) > this.score(second)) spoken = this.ctx.say('queueLeader', nameOf(best));
    this.step.after(Math.max(DAY_MS, spoken + 1200), () => (this.day < DAYS ? this.startDay() : this.showFinal()));
    this.ctx.push();
  }

  private showFinal(winner?: Player) {
    this.stop();
    this.phase = 'final';
    for (const p of this.ctx.players) this.board.award(p, this.score(p));
    if (winner) this.board.putFirst(winner, 3);
    this.board.newRound();
    this.board.finale(this.ctx, this.step, 'queueWinner', 'queueLoser');
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.mayAct(player)) return;
    if (this.phase === 'give' && action === 'give') {
      const other = this.rivals(player).find((p) => p.id === value);
      if (other) this.take(other);
    }
    if (this.phase === 'turn' && action === 'turn') this.choose(player, (value ?? {}) as TurnChoice);
  }

  private choose(player: Player, choice: TurnChoice) {
    if (typeof choice !== 'object') return;
    if (choice.card === undefined) {
      this.walk();
      return;
    }
    const { hand } = this.seat(player);
    if (typeof choice.card !== 'string' || !hand.includes(choice.card) || this.hushed === player) return;
    const card = CARDS[choice.card];
    const nobles = Array.isArray(choice.nobles) ? choice.nobles : [];
    if (!this.playable(player, card) || !fits(card, this.queue, this.locked, nobles)) return;
    const other = card.player ? this.rivals(player).find((p) => p.id === choice.player) : undefined;
    if (card.player && !(other && (card.special === 'steal' ? this.seat(other).hand : this.seat(other).heads).length)) return;
    this.play(player, card, nobles, other);
  }

  /** Every way to play a card, for virtual players. */
  private options(player: Player): TurnChoice[] {
    if (this.hushed === player) return [];
    return this.seat(player).hand.map((id) => CARDS[id]).filter((card) => this.playable(player, card)).flatMap((card): TurnChoice[] => {
      if (card.player) return this.rivals(player).map((p) => ({ card: card.id, player: p.id }));
      if (!card.ask.length) return [{ card: card.id }];
      return choices(card, this.queue, this.locked).flatMap((a) => (card.ask.length === 1
        ? [{ card: card.id, nobles: [a] }]
        : choices(card, this.queue, this.locked, [a]).map((b) => ({ card: card.id, nobles: [a, b] }))));
    });
  }

  private valueOf(player: Player, choice: TurnChoice) {
    const { heads } = this.seat(player);
    const card = choice.card === undefined ? undefined : CARDS[choice.card];
    if (card?.special === 'nobody') return 0.5;
    const queue = card?.run ? card.run(this.queue, choice.nobles ?? [], PREVIEW) : this.queue;
    const value = (id?: string) => (!id ? 0 : id === UNKNOWN ? 2 : NOBLES[id].group === 'fool' ? 2 : worth(heads, { id }));
    const bonus = card?.special === 'polish' ? POLISH : card?.special === 'twice' ? value(queue[1]) : 0;
    return value(queue[0]) + bonus - (card ? 1 : 0);
  }

  autoplay(player: Player) {
    if (!this.mayAct(player) || Math.random() > 0.35) return;
    if (this.phase === 'give') {
      this.action(player, 'give', this.ranking.find((p) => p !== player)!.id);
      return;
    }
    const options = this.options(player);
    const plans = Math.random() < 0.35 && options.length ? [pick(options)] : [{}, ...options];
    const [best] = plans.map((plan) => ({ plan, value: this.valueOf(player, plan) })).sort((a, b) => b.value - a.value);
    this.action(player, 'turn', best.plan);
    if (this.phase === 'turn' && this.turn === player) this.action(player, 'turn', {});
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const playing = this.phase !== 'intro' && this.phase !== 'day';
    return [
      ...(this.phase === 'turn' ? [{ id: 'turn', label: 'Takes the turn', player: true }, { id: 'cards', label: 'Gets new cards', player: true }] : []),
      ...(playing ? [{ id: 'day', label: 'Ends the day' }] : []),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (action === 'day') {
      this.queue = [];
      this.sunset();
    }
    if (!player) return;
    if (action === 'game') this.showFinal(player);
    if (this.phase !== 'turn') return;
    if (action === 'turn') this.startTurn(player);
    if (action === 'cards') {
      this.discard.push(...this.seat(player).hand.splice(0));
      this.draw(player, MOST_CARDS);
      this.ctx.push();
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'day';
  }

  private baskets(players = this.ctx.players) {
    return players.map((p) => ({ id: p.id, heads: this.seat(p).heads, score: this.score(p), cards: this.seat(p).hand.length }));
  }

  private table(): QueueTable {
    const loose = this.phase === 'chop' || this.phase === 'give' || this.phase === 'taken';
    return {
      phase: this.phase as QueuePhase,
      day: this.day,
      size: this.size,
      queue: this.queue,
      locked: this.locked,
      turn: this.turn.id,
      hushed: this.hushed === this.turn,
      played: this.phase === 'card' || this.phase === 'move' ? this.played : undefined,
      victim: this.victim,
      moan: loose ? this.moans[this.moans.length - 1] : undefined,
      taken: this.taken && { by: this.taken.by.id, worth: this.taken.worth },
      baskets: this.baskets(),
    };
  }

  private others(): SceneView<DayView | object> | undefined {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'day') return { scene: `day-${this.day}`, data: { day: this.day, baskets: this.baskets(this.ranking) } satisfies DayView };
  }

  tvView(): SceneView<QueueTv | DayView | ScoresTv | object> {
    if (this.phase === 'final') return { scene: 'final', data: this.board.tv() };
    return this.others() ?? { scene: `table-${this.day}`, timer: this.timer(), data: this.table() satisfies QueueTv };
  }

  playerView(player: Player): SceneView<QueuePhone | DayView | ScorePhone | object> {
    if (this.phase === 'final') return { scene: 'final', data: this.board.phone(player) };
    const { hand, fresh } = this.seat(player);
    const mine = this.mayAct(player);
    return this.others() ?? {
      scene: `table-${this.day}`,
      timer: this.timer(),
      data: { ...this.table(), hand, fresh, canPlay: mine && this.phase === 'turn', canGive: mine && this.phase === 'give' } satisfies QueuePhone,
    };
  }
}

export const queue: GameDefinition<Deck> = {
  id: 'queue',
  name: 'Next, Please',
  tagline: 'The queue nobody wants to win.',
  inspiredBy: 'Guillotine',
  min: 2,
  max: 5,
  minutes: 10,
  party: 'rivals',
  tags: ['dark', 'cards'],
  intro: 'queueIntro',
  lines: ALL_NOBLES.flatMap((n) => n.lines),
  prepare() {
    const deck = pickNobles();
    return { content: deck, lines: [...deck.days.flat(), ...deck.reserve].flatMap((id) => NOBLES[id].lines) };
  },
  create: (ctx, deck) => new QueueGame(ctx, deck),
};
