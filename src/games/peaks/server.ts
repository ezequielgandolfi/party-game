import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { begin, isCleared, isFree, isStuck, movesOf, newDeal, take, turnOver, type Climb, type Deal } from './deal.ts';
import { DEALS, FIRST_POINTS, type PeaksPhone, type PeaksSeat, type PeaksTv } from './view.ts';

const DEAL_MS = 150_000;
const OVER_MS = 5000;
/** A streak that Norbert mentions, and each time it gets this much longer. */
const STREAK = 6;

class PeaksGame extends TimedGame implements Game {
  private phase: 'intro' | 'deal' | 'final' = 'intro';
  private stage: PeaksTv['stage'] = 'play';
  private round = 0;
  private deal!: Deal;
  private climbs = new Map<Player, Climb>();
  private first?: Player;
  private cleared = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'peaks');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('peaksIntro');
    this.step.hold(() => this.nextDeal());
  }

  private nextDeal() {
    this.phase = 'deal';
    this.stage = 'play';
    this.deal = newDeal(DEALS[this.round++].high);
    this.first = undefined;
    for (const p of this.ctx.players) this.climbs.set(p, begin(this.deal));
    this.board.newRound();
    this.ctx.music('lounge');
    this.ctx.sfx('card');
    this.ctx.say('peaksDeal');
    this.collectCalmly(DEAL_MS, () => this.closeDeal());
  }

  private closeDeal() {
    this.stop();
    this.stage = 'over';
    for (const [p, climb] of this.climbs) this.board.award(p, climb.points);
    this.step.after(Math.max(OVER_MS, this.ctx.talking() + 500), () => (this.round >= DEALS.length ? this.showFinal() : this.nextDeal()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'peaksWinner', loser: 'peaksLoser', record: 'peaksRecord', alone: 'peaksAloneEnd' },
      (p) => `cleared ${this.cleared.get(p) ?? 0} of ${DEALS.length} deals`);
  }

  protected isDone(player: Player) {
    const climb = this.climbs.get(player);
    return !!climb && (isCleared(this.deal, climb) || isStuck(this.deal, climb));
  }

  private get playing() {
    return this.phase === 'deal' && this.stage === 'play';
  }

  private remark(line: LineKey, player: Player) {
    if (!this.ctx.talking()) this.ctx.say(line, nameOf(player));
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.playing || this.isDone(player)) return;
    const climb = this.climbs.get(player)!;
    if (action === 'take') {
      if (take(this.deal, climb, value as number) === undefined) return;
      if (isCleared(this.deal, climb)) this.clear(player, climb);
      else if (climb.streak % STREAK === 0) {
        this.ctx.sfx('good');
        this.remark('peaksStreak', player);
      }
    } else if (action !== 'turn' || !turnOver(this.deal, climb)) return;
    if (isStuck(this.deal, climb) && !isCleared(this.deal, climb)) {
      this.ctx.sfx('trombone');
      this.remark('peaksStuck', player);
    }
    this.ctx.push();
    this.advance();
  }

  private clear(player: Player, climb: Climb) {
    this.cleared.set(player, (this.cleared.get(player) ?? 0) + 1);
    if (!this.first && this.ctx.players.length > 1) {
      this.first = player;
      climb.points += FIRST_POINTS;
    }
    this.ctx.sfx('levelup');
    this.ctx.say('peaksCleared', nameOf(player));
  }

  autoplay(player: Player) {
    if (!this.playing || this.isDone(player)) return;
    const moves = movesOf(this.deal, this.climbs.get(player)!);
    if (moves.length) this.action(player, 'take', pick(moves));
    else this.action(player, 'turn', undefined);
  }

  devActions(): DevAction[] {
    if (!this.playing) return [];
    return [
      { id: 'clear', label: 'One card left', player: true },
      { id: 'over', label: 'End the deal' },
      { id: 'last', label: 'Last deal' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.playing) return;
    if (action === 'over') this.closeDeal();
    else if (action === 'last') {
      this.round = DEALS.length - 1;
      this.nextDeal();
    } else if (action === 'clear' && player) {
      const climb = this.climbs.get(player)!;
      this.deal.cards.forEach((_, i) => i && climb.gone.add(i));
      climb.top = (this.deal.cards[0] + 1) % 52;
      this.ctx.push();
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private seat(player: Player): PeaksSeat {
    const climb = this.climbs.get(player)!;
    const { gone, turned, top, streak, points } = climb;
    return {
      id: player.id, cards: this.deal.cards.map((card, i) => (isFree(this.deal, gone, i) ? card : null)), gone: [...gone], top, streak, points,
      left: this.deal.stock.length - turned, score: this.board.of(player), first: this.first === player,
      state: isCleared(this.deal, climb) ? 'cleared' : isStuck(this.deal, climb) ? 'stuck' : 'climbing',
    };
  }

  private common() {
    return { stage: this.stage, round: this.round, high: this.deal.high };
  }

  tvView(): SceneView<PeaksTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return { scene: `deal-${this.round}`, timer: this.timer(), data: { ...this.common(), seats: this.ctx.players.map((p) => this.seat(p)) } };
  }

  playerView(player: Player): SceneView<PeaksPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return { scene: `deal-${this.round}`, timer: this.timer(), data: { ...this.common(), me: this.seat(player) } };
  }
}

export const peaks: GameDefinition<undefined> = {
  id: 'peaks',
  name: 'Three Peaks',
  tagline: 'One higher or one lower, until the mountains are gone.',
  inspiredBy: 'TriPeaks',
  min: 1,
  max: 6,
  minutes: 8,
  party: 'rivals',
  tags: ['kids', 'cards'],
  intro: 'peaksIntro',
  create: (ctx) => new PeaksGame(ctx),
};
