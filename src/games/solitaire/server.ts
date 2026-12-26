import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import { Step, type Game, type GameContext, type GameDefinition, type Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { bestTap, copy, draw, hiddenCount, homeCount, isWon, newTable, remember, tap, type Table } from './table.ts';
import {
  DONE_POINTS, FIRST_POINTS, HOME_POINTS, SECONDS_PER_POINT, TURN_POINTS, type SolitairePhone, type SolitaireSeat, type SolitaireTv,
} from './view.ts';

const DEAL_MS = 10 * 60_000;
/** What the others get once somebody has finished. */
const RUSH_MS = 90_000;
const OVER_MS = 6000;
const CHAT_MS = 50_000;
/** So many steps back in a row are worth a remark. */
const REGRETS = 5;
const HIDDEN = 21;
/** A virtual player who gets nowhere stops after this many turned cards in a row. */
const PATIENCE = 60;

interface Hand {
  table: Table;
  past: Table[];
  state: SolitaireSeat['state'];
  took?: number;
  regrets: number;
  bonus: number;
  halfway: boolean;
  seen: Set<string>;
  idle: number;
}

class SolitaireGame extends TimedGame implements Game {
  private phase: 'intro' | 'deal' | 'final' = 'intro';
  private stage: SolitaireTv['stage'] = 'play';
  private hands = new Map<Player, Hand>();
  private first?: Player;
  private startedAt = 0;
  private chat = new Step(this.ctx.clock);
  private leader?: Player;
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'solitaire');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('solitaireIntro');
    this.step.hold(() => this.dealCards());
  }

  private dealCards() {
    this.phase = 'deal';
    const table = newTable();
    for (const p of this.ctx.players) {
      this.hands.set(p, { table: copy(table), past: [], state: 'playing', regrets: 0, bonus: 0, halfway: false, seen: new Set(), idle: 0 });
    }
    this.startedAt = this.ctx.clock.now();
    this.ctx.music('lounge');
    this.ctx.sfx('card');
    this.ctx.say('solitaireDeal');
    this.collectCalmly(DEAL_MS, () => this.close());
    this.chatLater();
  }

  private chatLater() {
    this.chat.after(CHAT_MS, () => {
      if (!this.ctx.talking()) {
        const [best, next] = [...this.ctx.players].sort((a, b) => this.pointsOf(b) - this.pointsOf(a));
        const isNew = next && best !== this.leader && this.pointsOf(best) > this.pointsOf(next);
        if (isNew) {
          this.leader = best;
          this.ctx.say('solitaireLead', nameOf(best));
        } else this.ctx.say('solitaireChat');
      }
      this.chatLater();
    });
  }

  private pointsOf(player: Player) {
    const hand = this.hands.get(player)!;
    return homeCount(hand.table) * HOME_POINTS + (HIDDEN - hiddenCount(hand.table)) * TURN_POINTS + hand.bonus;
  }

  private close() {
    this.stop();
    this.chat.cancel();
    this.stage = 'over';
    for (const p of this.ctx.players) this.board.award(p, this.pointsOf(p));
    const late = [...this.hands.values()].some((d) => d.state === 'playing');
    const spoken = late ? this.ctx.say('solitaireLate') : this.ctx.talking();
    this.step.after(Math.max(OVER_MS, spoken + 500), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.chat.cancel();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'solitaireWinner', loser: 'solitaireLoser', record: 'solitaireRecord', alone: 'solitaireAloneEnd' }, (p) => {
      const { state, table, took = 0 } = this.hands.get(p)!;
      if (state === 'done') return `finished in ${Math.floor(took / 60)}:${String(took % 60).padStart(2, '0')}`;
      const cards = homeCount(table);
      return `brought ${cards} ${cards === 1 ? 'card' : 'cards'} home`;
    });
  }

  protected isDone(player: Player) {
    const hand = this.hands.get(player);
    return !!hand && hand.state !== 'playing';
  }

  private get playing() {
    return this.phase === 'deal' && this.stage === 'play';
  }

  private remark(line: LineKey, player: Player) {
    if (!this.ctx.talking()) this.ctx.say(line, nameOf(player));
  }

  action(player: Player, action: string, value: unknown) {
    const hand = this.hands.get(player);
    if (!this.playing || !hand || hand.state !== 'playing') return;
    if (action === 'undo') {
      const before = hand.past.pop();
      if (!before) return;
      hand.table = before;
      if (++hand.regrets % REGRETS === 0) this.remark('solitaireUndo', player);
    } else if (action === 'quit') this.quit(player, hand);
    else {
      const before = copy(hand.table);
      if (action === 'draw' ? !draw(hand.table) : action !== 'tap' || !Number.isInteger(value) || tap(hand.table, value as number) === undefined) return;
      hand.past.push(before);
      hand.regrets = 0;
      if (isWon(hand.table)) this.solve(player, hand);
      else if (!hand.halfway && homeCount(hand.table) >= 26) {
        hand.halfway = true;
        this.ctx.sfx('good');
        this.remark('solitaireHalf', player);
      }
    }
    // Who plays alone has as long as they want, as long as they do something.
    if (this.ctx.players.length === 1 && hand.state === 'playing') this.collectCalmly(DEAL_MS, () => this.close());
    this.ctx.push();
    this.advance();
  }

  private solve(player: Player, hand: Hand) {
    const { table } = hand;
    table.home = [13, 13, 13, 13];
    table.columns.forEach((c) => (c.up = []));
    table.stock = [];
    table.waste = [];
    hand.state = 'done';
    hand.took = Math.round((this.ctx.clock.now() - this.startedAt) / 1000);
    hand.bonus = DONE_POINTS + Math.max(0, Math.floor((DEAL_MS / 1000 - hand.took) / SECONDS_PER_POINT));
    this.ctx.sfx('levelup');
    if (this.first || this.ctx.players.length === 1) {
      this.ctx.say('solitaireDone', nameOf(player));
      return;
    }
    this.first = player;
    hand.bonus += FIRST_POINTS;
    this.ctx.say('solitaireFirst', nameOf(player));
    const left = this.timer()?.endsIn ?? 0;
    if (this.ctx.players.some((p) => !this.isDone(p)) && left > RUSH_MS) {
      this.ctx.say('solitaireRush');
      this.collect(RUSH_MS, () => this.close(), false);
    }
  }

  private quit(player: Player, hand: Hand) {
    hand.state = 'quit';
    this.ctx.sfx('trombone');
    this.remark('solitaireQuit', player);
  }

  autoplay(player: Player) {
    const hand = this.hands.get(player);
    if (!this.playing || !hand || hand.state !== 'playing') return;
    const { table, seen } = hand;
    remember(seen, table);
    const top = table.waste[table.waste.length - 1];
    const card = bestTap(table, top === undefined ? [] : [top], seen, 25);
    hand.idle = card === undefined ? hand.idle + 1 : 0;
    if (card !== undefined) this.action(player, 'tap', card);
    else this.action(player, hand.idle > PATIENCE || table.stock.length + table.waste.length === 0 ? 'quit' : 'draw', undefined);
  }

  devActions(): DevAction[] {
    if (!this.playing) return [];
    return [
      { id: 'almost', label: 'One card to turn', player: true },
      { id: 'over', label: 'End the deal' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.playing) return;
    if (action === 'over') this.close();
    else if (action === 'almost' && player) {
      const range = (suit: number, from: number, to: number) => Array.from({ length: to - from }, (_, i) => suit * 13 + from + i);
      this.hands.get(player)!.table = {
        home: [6, 6, 6, 6], stock: range(1, 8, 13), waste: range(3, 8, 13),
        columns: [{ down: [7], up: [6] }, ...[19, 20, 32, 45, 46, 33].map((c) => ({ down: [], up: [c] }))],
      };
      this.hands.get(player)!.table.stock.push(...range(0, 8, 13), ...range(2, 8, 13));
      this.ctx.push();
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  dispose() {
    super.dispose();
    this.chat.cancel();
  }

  private seat(player: Player): SolitaireSeat {
    const { table, state, took } = this.hands.get(player)!;
    return {
      id: player.id, state, took, points: this.pointsOf(player), first: this.first === player, home: table.home, stock: table.stock.length,
      waste: table.waste.slice(-2), columns: table.columns.map(({ down, up }) => ({ down: down.length, up })),
    };
  }

  tvView(): SceneView<SolitaireTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return { scene: 'deal', timer: this.timer(), data: { stage: this.stage, rush: !!this.first, seats: this.ctx.players.map((p) => this.seat(p)) } };
  }

  playerView(player: Player): SceneView<SolitairePhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return {
      scene: 'deal', timer: this.timer(),
      data: { stage: this.stage, rush: !!this.first, me: this.seat(player), canUndo: this.hands.get(player)!.past.length > 0 },
    };
  }
}

export const solitaire: GameDefinition<undefined> = {
  id: 'solitaire',
  name: "Norbert's Solitaire",
  tagline: 'The loneliest game in the world, now as a race.',
  inspiredBy: 'Klondike',
  min: 1,
  max: 6,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'cards'],
  intro: 'solitaireIntro',
  create: (ctx) => new SolitaireGame(ctx),
};
