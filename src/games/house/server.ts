import { Ending } from '../../server/ending.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { freshDeck, GOAL, isBust, isNatural, MOST_CARDS, planTurn, swapFor, totalOf, type Turn } from './cards.ts';
import { CATCH_BONUS, CHEATS, HONEST_BONUS, STAKES, STOLEN, WRONG_COST, type Cheat, type Claim, type HousePhone, type HouseSeat, type HouseView, type Outcome } from './view.ts';

const HANDS = 8;
const HONEST_HANDS = 3;
const FIRST_CHIPS = 100;
const STAKE_MS = 15_000;
const PLAY_MS = 35_000;
const CALL_MS = 25_000;
const RESULT_MS = 8000;
const MOVE_MS = 2300;

interface Seat {
  player: Player;
  stake: number;
  cards: number[];
  stood: boolean;
  claim?: Claim;
  outcome?: Outcome;
  gained?: number;
  catches: number;
}

class HouseGame extends TimedGame implements Game {
  private phase: 'intro' | 'table' | 'final' = 'intro';
  private stage: HouseView['stage'] = 'stake';
  private hand = 0;
  private seats: Seat[];
  private plans: (Cheat | undefined)[];
  private deck: number[] = [];
  private norbert: number[] = [];
  private open = false;
  private turn?: Turn;
  private swapped = false;
  private act: HouseView['act'] = { n: 0 };
  private victim?: Seat;
  /** What his arm does while the others play. */
  private aside = new Step(this.ctx.clock);
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'house');
    this.seats = ctx.players.map((player) => ({ player, stake: 0, cards: [], stood: false, catches: 0 }));
    for (const p of ctx.players) this.board.award(p, FIRST_CHIPS);
    this.plans = shuffle([...shuffle(CHEATS).slice(0, HANDS - HONEST_HANDS), ...Array.from({ length: HONEST_HANDS }, () => undefined)]);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('houseIntro');
    this.step.hold(() => {
      this.phase = 'table';
      this.ctx.music('lounge');
      this.askStakes();
    });
  }

  private askStakes() {
    this.stop();
    this.aside.cancel();
    this.stage = 'stake';
    this.board.newRound();
    this.deck = freshDeck();
    this.norbert = [];
    this.open = this.swapped = false;
    this.turn = this.victim = undefined;
    this.act = { n: this.act.n };
    for (const s of this.seats) {
      Object.assign(s, { stake: 0, cards: [], stood: false, claim: undefined, outcome: undefined, gained: undefined });
      const missing = STAKES[0] - this.board.of(s.player);
      if (missing <= 0) continue;
      this.board.award(s.player, missing);
      if (!this.ctx.talking()) this.ctx.say('houseBroke', nameOf(s.player));
    }
    if (!this.ctx.talking()) this.ctx.say('houseStake');
    this.ask(STAKE_MS, () => this.deal());
  }

  /** Whoever plays alone has many minutes, so without an answer they are gone. */
  private ask(ms: number, next: () => void) {
    const [first, ...others] = this.ctx.players;
    this.collectCalmly(ms, () => (others.length || this.isDone(first) ? next() : this.showFinal()));
  }

  private deal() {
    for (const s of this.seats) {
      s.stake ||= STAKES[0];
      s.cards = [this.deck.pop()!, this.deck.pop()!];
    }
    this.norbert = [this.deck.pop()!, this.deck.pop()!];
    this.stage = 'play';
    this.ctx.sfx('card');
    const honest = Math.random() < 0.5 ? 'tap' : 'wipe';
    this.aside.after(3000 + Math.random() * 2500, () => (this.plans[this.hand] === 'swap' ? this.swap() : this.move(honest)));
    this.ask(PLAY_MS, () => this.reveal());
    this.advance();
  }

  private move(kind: HouseView['act']['kind'], victim?: string) {
    this.act = { n: this.act.n + 1, kind, victim };
    this.ctx.push();
  }

  private swap() {
    this.swapped = true;
    const better = swapFor(this.deck, this.norbert);
    if (better === undefined) {
      this.plans[this.hand] = pick(CHEATS.filter((c) => c !== 'swap'));
      return;
    }
    this.deck.splice(this.deck.indexOf(better), 1);
    this.norbert = [better, this.norbert[1]];
    this.move('swap');
  }

  /** Norbert's turn, one move at a time, so that everybody can see what he does. */
  private reveal() {
    this.stop();
    this.aside.cancel();
    const late = this.plans[this.hand] === 'swap' && !this.swapped;
    if (late) this.swap();
    this.stage = 'turn';
    this.ctx.push();
    this.step.after(late ? MOVE_MS : 300, () => {
      this.open = true;
      this.ctx.sfx('card');
      this.ctx.push();
      const rich = this.seats.filter((s) => this.board.of(s.player) >= STOLEN);
      this.turn = planTurn(this.deck, this.norbert, this.plans[this.hand], this.seats.flatMap((s) => s.cards), rich.length > 0);
      const speech = this.ctx.talking() ? 0 : this.ctx.say('houseLook');
      const innocent = this.turn.cheat !== 'peek' && this.turn.cheat !== 'swap' && Math.random() < 0.4;
      this.step.after(Math.min(speech, 2500) + 1200, () => {
        if (innocent) this.move(pick(['tap', 'wipe'] as const));
        this.step.after(innocent ? MOVE_MS : 0, () => this.play(0));
      });
    });
  }

  private play(n: number) {
    const move = this.turn!.moves[n];
    if (!move) {
      this.step.after(600, () => this.call());
      return;
    }
    const drew = move.cards.length > this.norbert.length;
    this.norbert = move.cards;
    if (drew) this.ctx.sfx('card');
    if (move.cheat === 'steal') {
      const most = Math.max(...this.seats.map((s) => this.board.of(s.player)));
      this.victim = pick(this.seats.filter((s) => this.board.of(s.player) === most));
      this.board.award(this.victim.player, -STOLEN);
    }
    if (move.cheat) this.move(move.cheat, this.victim?.player.id);
    else this.ctx.push();
    this.step.after(MOVE_MS, () => this.play(n + 1));
  }

  private call() {
    this.stage = 'call';
    this.ctx.sfx('ding');
    if (!this.ctx.talking()) this.ctx.say('houseCall');
    this.ask(CALL_MS, () => this.settle());
  }

  private outcomeOf(seat: Seat): Outcome {
    const his = this.turn!.claimed;
    const mine = totalOf(seat.cards);
    if (mine > GOAL) return 'bust';
    if (isNatural(seat.cards) && !(his === GOAL && this.norbert.length === 2)) return 'natural';
    return his > GOAL || mine > his ? 'win' : mine === his ? 'tie' : 'lose';
  }

  private settle() {
    this.stop();
    this.stage = 'result';
    const truth: Claim = this.turn!.cheat ?? 'nothing';
    const catchers = this.seats.filter((s) => truth !== 'nothing' && s.claim === truth);
    const wrong = this.seats.filter((s) => s.claim && s.claim !== 'nothing' && s.claim !== truth);
    if (this.victim && catchers.length) this.board.award(this.victim.player, STOLEN);
    for (const s of this.seats) {
      const caught = catchers.includes(s);
      s.outcome = caught ? 'caught' : this.outcomeOf(s);
      if (caught) s.catches++;
      const won = { caught: s.stake + CATCH_BONUS, natural: s.stake * 1.5, win: s.stake, tie: 0, lose: -s.stake, bust: -s.stake }[s.outcome];
      const claim = wrong.includes(s) ? -WRONG_COST : truth === 'nothing' && s.claim === 'nothing' ? HONEST_BONUS : 0;
      s.gained = Math.max(-this.board.of(s.player), won + claim);
      this.board.award(s.player, s.gained);
    }
    this.ctx.sfx(catchers.length ? 'siren' : truth === 'nothing' ? 'good' : 'trombone');
    if (catchers.length) this.ctx.say('houseCaught', ...catchers.slice(0, 3).map((s) => nameOf(s.player)));
    else if (truth !== 'nothing') this.ctx.say('houseMissed');
    else if (wrong.length) this.ctx.say('houseFalse', nameOf(pick(wrong).player));
    else this.ctx.say(isBust(this.norbert) ? 'houseBust' : 'houseHonest');
    this.step.after(Math.max(RESULT_MS, this.ctx.talking() + 800), () => this.nextHand());
    this.ctx.push();
  }

  private nextHand() {
    if (++this.hand < HANDS) this.askStakes();
    else this.showFinal();
  }

  private showFinal() {
    this.stop();
    this.aside.cancel();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'houseWinner', loser: 'houseLoser', record: 'houseRecord', alone: 'houseAloneEnd' }, (p) => {
      const { catches } = this.seats.find((s) => s.player === p)!;
      return catches ? `caught Norbert ${catches === 1 ? 'once' : catches === 2 ? 'twice' : `${catches} times`}` : 'never caught Norbert';
    });
  }

  private seatOf = (player: Player) => this.seats.find((s) => s.player === player)!;

  protected isDone(player: Player) {
    const s = this.seatOf(player);
    if (this.stage === 'stake') return s.stake > 0;
    if (this.stage === 'play') return s.stood || totalOf(s.cards) >= GOAL || s.cards.length >= MOST_CARDS;
    return this.stage !== 'call' || !!s.claim;
  }

  action(player: Player, action: string, value: unknown) {
    const s = this.seatOf(player);
    if (this.phase !== 'table' || !s || !this.collecting || this.isDone(player)) return;
    if (this.stage === 'stake' && action === 'stake' && STAKES.includes(value as number) && (value as number) <= this.board.of(player)) s.stake = value as number;
    else if (this.stage === 'play' && action === 'hit') s.cards = [...s.cards, this.deck.pop()!];
    else if (this.stage === 'play' && action === 'stand') s.stood = true;
    else if (this.stage === 'call' && action === 'claim' && (value === 'nothing' || CHEATS.includes(value as Cheat))) s.claim = value as Claim;
    else return;
    if (action !== 'hit') this.submitted();
    else {
      this.ctx.sfx(isBust(s.cards) ? 'damage' : 'card');
      this.ctx.push();
      this.advance();
    }
  }

  autoplay(player: Player) {
    const s = this.seatOf(player);
    if (this.phase !== 'table' || Math.random() < 0.5) return;
    if (this.stage === 'stake') this.action(player, 'stake', pick(STAKES.filter((n) => n <= this.board.of(player))));
    else if (this.stage === 'play') this.action(player, totalOf(s.cards) < 16 ? 'hit' : 'stand', undefined);
    else if (this.stage === 'call') this.action(player, 'claim', Math.random() < 0.4 ? (this.turn!.cheat ?? 'nothing') : pick([...CHEATS, 'nothing'] as const));
  }

  devActions(): DevAction[] {
    if (this.phase !== 'table') return [];
    return [...CHEATS.map((id) => ({ id, label: `Deal again: ${id}` })), { id: 'honest', label: 'Deal again: honest' }, { id: 'end', label: 'Last hand' }];
  }

  dev(action: string) {
    if (this.phase !== 'table') return;
    if (action === 'end') this.hand = HANDS - 1;
    this.plans[this.hand] = CHEATS.find((c) => c === action);
    this.askStakes();
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'table' && this.stage === 'result');
  }

  dispose() {
    super.dispose();
    this.aside.cancel();
  }

  private view(s: Seat): HouseSeat {
    const shown = this.stage === 'result';
    return {
      id: s.player.id, chips: this.board.of(s.player), stake: s.stake, cards: s.cards, done: this.isDone(s.player),
      claim: shown ? s.claim : undefined, outcome: s.outcome, gained: s.gained,
    };
  }

  private get truth(): Claim | undefined {
    return this.stage === 'result' ? (this.turn!.cheat ?? 'nothing') : undefined;
  }

  tvView(): SceneView<HouseView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return {
      scene: `table-${this.hand}`, timer: this.timer(),
      data: {
        stage: this.stage, hand: this.hand, hands: HANDS, seats: this.seats.map((s) => this.view(s)), norbert: this.norbert.map((c, i) => (i === 1 && !this.open ? null : c)),
        claimed: this.stage === 'call' || this.stage === 'result' ? this.turn!.claimed : undefined, act: this.act, truth: this.truth,
      },
    };
  }

  playerView(player: Player): SceneView<HousePhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const s = this.seatOf(player);
    return { scene: 'table', timer: this.timer(), data: { stage: this.stage, hand: this.hand, truth: this.truth, me: this.view(s), done: this.isDone(player), claim: s.claim } };
  }
}

export const house: GameDefinition<undefined> = {
  id: 'house',
  name: 'The House Always Wins',
  tagline: 'Card game against a robot. He has very long sleeves.',
  inspiredBy: 'Blackjack',
  min: 1,
  max: 8,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'cards', 'risk'],
  intro: 'houseIntro',
  create: (ctx) => new HouseGame(ctx),
};
