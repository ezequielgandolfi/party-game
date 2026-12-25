import { Accusation, NOBODY } from '../../server/accusation.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import type { DevAction, SceneView, Sfx } from '../../shared/protocol.ts';
import { buriedIn, decide, type Play } from './brain.ts';
import { dealRoles, fits, foundIn, GOALS, handSize, isTrick, loose, mostPaid, newDeck, newMine, stepsTo, turned, type Kind, type Mine } from './mine.ts';
import {
  FINDER_POINTS, GOLD_POINTS, HIDDEN_POINTS, PAID_POINTS, RIGHT_POINTS, ROUNDS, type CardView, type LastMove, type MineView, type RolePhone, type RoleTv,
  type TunnelPhone, type VerdictPhone, type VerdictTv,
} from './view.ts';

const ROLE_MS = 40_000;
const TURN_MS = 40_000;
const ACCUSE_MS = 45_000;
const SCORES_MS = 6000;
/** Between two turns, for everybody to see what happened. */
const PAUSE_MS = 1100;
/** Votes land one by one on the TV. It takes as long as `votesMs` in the TV's `accuse.ts`. */
const votesMs = (votes: number) => 500 + votes * 420;
const SOUNDS: Record<LastMove['what'], Sfx> = { dig: 'build', break: 'clang', fix: 'hammer', map: 'paper', rock: 'crash', discard: 'card' };

interface Digger {
  paid: boolean;
  stuck: boolean;
  hand: CardView[];
  known: Map<number, boolean>;
  /** How often this player did something that looks bad. Only virtual players use it. */
  suspicion: number;
}

class TunnelGame extends TurnGame implements Game {
  private phase: 'intro' | 'role' | 'dig' | 'accuse' | 'scores' | 'final' = 'intro';
  private round = 0;
  private mine: Mine = [];
  private gold = 0;
  private stones: number[] = [];
  private deck: Kind[] = [];
  private cards = 0;
  private diggers = new Map<Player, Digger>();
  private ready = new Set<Player>();
  private starter?: Player;
  private last?: LastMove;
  private moves = 0;
  private won = false;
  private over = false;
  private accusation = new Accusation([], []);
  private shown = false;
  /** After all votes have landed on the TV. */
  private revealed = false;
  private board: Scoreboard;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('tunnelIntro');
    this.step.hold(() => this.nextRound());
  }

  private nextRound() {
    const { players } = this.ctx;
    this.stop();
    this.phase = 'role';
    this.round++;
    this.mine = newMine(players.length);
    this.gold = pick(GOALS);
    this.stones = [];
    this.last = undefined;
    this.won = this.over = this.shown = this.revealed = false;
    this.ready.clear();
    this.deck = newDeck(players.length);
    const paid = dealRoles(players.length);
    players.forEach((p, i) => {
      this.diggers.set(p, { paid: paid[i], stuck: false, hand: [], known: new Map(), suspicion: 0 });
      for (let k = 0; k < handSize(players.length); k++) this.draw(p);
    });
    this.board.newRound();
    this.ctx.music('sneak');
    this.ctx.sfx('door');
    this.ctx.say(this.round === ROUNDS ? 'tunnelLast' : 'tunnelRound');
    this.collect(ROLE_MS, () => this.startDigging());
  }

  private draw(player: Player) {
    const kind = this.deck.shift();
    if (kind) this.digger(player).hand.push({ id: ++this.cards, kind });
  }

  private digger = (player: Player) => this.diggers.get(player)!;

  private startDigging() {
    this.phase = 'dig';
    this.starter = this.starter ? this.after(this.starter) : pick(this.ctx.players);
    this.takeTurn(this.starter!);
  }

  private takeTurn(player: Player) {
    this.waitFor(player, TURN_MS, () => this.discard(player, pick(this.digger(player).hand).id));
  }

  private nextTurn(from: Player) {
    const next = this.after(from, (p) => this.digger(p).hand.length > 0);
    if (next) this.takeTurn(next);
    else this.closeMine();
  }

  private takeCard(player: Player, id: number) {
    const { hand } = this.digger(player);
    return hand.splice(hand.findIndex((c) => c.id === id), 1)[0];
  }

  private discard(player: Player, id: number) {
    this.takeCard(player, id);
    this.moved(player, 'discard');
  }

  private play(player: Player, { card, cell, tile, target }: Omit<Play, 'card'> & { card: number }) {
    const me = this.digger(player);
    const kind = me.hand.find((c) => c.id === card)?.kind;
    if (!kind) return;
    const other = this.ctx.players.find((p) => p.id === target);
    if (!isTrick(kind)) {
      if (me.stuck || cell === undefined || (tile !== kind && tile !== turned(kind)) || !fits(this.mine, tile, cell)) return;
      this.takeCard(player, card);
      this.dig(player, cell, tile);
    } else if (kind === 'break' || kind === 'fix') {
      if (!other || this.digger(other).stuck === (kind === 'break') || (kind === 'break' && other === player)) return;
      this.takeCard(player, card);
      this.digger(other).stuck = kind === 'break';
      if (kind === 'break') me.suspicion++;
      this.moved(player, kind, { target: other.id }, () => (kind === 'break' ? this.ctx.say('tunnelBreak', nameOf(other)) : this.ctx.say('tunnelFix', nameOf(player))));
    } else if (kind === 'map') {
      if (cell === undefined || !buriedIn(this.mine).includes(cell)) return;
      this.takeCard(player, card);
      me.known.set(cell, cell === this.gold);
      this.moved(player, 'map', { cell }, () => (Math.random() < 0.6 ? this.ctx.say('tunnelMap', nameOf(player)) : 0));
    } else {
      if (cell === undefined || !loose(this.mine).includes(cell)) return;
      this.takeCard(player, card);
      this.mine[cell] = '';
      me.suspicion++;
      this.moved(player, 'rock', { cell }, () => this.ctx.say('tunnelRock', nameOf(player)));
    }
  }

  private dig(player: Player, cell: number, tile: string) {
    const before = stepsTo(this.mine, buriedIn(this.mine));
    this.mine[cell] = tile;
    let news: 'gold' | 'stone' | undefined;
    for (let found = foundIn(this.mine); found.length; found = foundIn(this.mine)) {
      for (const goal of found) {
        this.mine[goal] = 'nesw';
        if (goal === this.gold) news = 'gold';
        else {
          this.stones.push(goal);
          news ??= 'stone';
        }
      }
    }
    if (!news && stepsTo(this.mine, buriedIn(this.mine)) > before) this.digger(player).suspicion++;
    this.won = news === 'gold';
    if (this.won) this.board.award(player, FINDER_POINTS);
    this.moved(player, 'dig', { cell }, () => {
      if (news === 'gold') this.ctx.sfx('fanfare');
      if (news === 'stone') this.ctx.sfx('trombone');
      return news ? this.ctx.say(news === 'gold' ? 'tunnelGold' : 'tunnelStone') : 0;
    });
  }

  private moved(player: Player, what: LastMove['what'], more: Pick<LastMove, 'cell' | 'target'> = {}, react?: () => number) {
    this.stop();
    this.last = { n: ++this.moves, by: player.id, what, ...more };
    this.draw(player);
    this.ctx.sfx(SOUNDS[what]);
    const important = this.won || !this.ctx.talking();
    const spoken = important && react ? react() : 0;
    this.over = this.won;
    this.step.after(Math.max(this.won ? 3500 : PAUSE_MS, spoken + 300), () => (this.won ? this.closeMine() : this.nextTurn(player)));
    this.ctx.push();
  }

  private closeMine() {
    const { players } = this.ctx;
    this.stop();
    for (const [p, { paid }] of this.diggers) {
      if (this.won !== paid) this.board.award(p, paid ? PAID_POINTS : GOLD_POINTS);
    }
    this.phase = 'accuse';
    this.accusation = new Accusation(players, players, { nobody: true });
    this.ctx.music('tense');
    if (!this.won) this.ctx.say('tunnelNoGold');
    this.ctx.say('tunnelAccuse');
    this.collect(ACCUSE_MS, () => this.showVotes());
  }

  private get paid() {
    return this.ctx.players.filter((p) => this.digger(p).paid);
  }

  private showVotes() {
    this.stop();
    this.shown = true;
    const { players } = this.ctx;
    const { paid } = this;
    for (const p of players) {
      const right = paid.length ? paid.some((t) => t !== p && this.accusation.against(t.id).includes(p)) : this.accusation.against(NOBODY).includes(p);
      if (right) this.board.award(p, RIGHT_POINTS);
      if (this.digger(p).paid && !this.accusation.against(p.id).length) this.board.award(p, HIDDEN_POINTS);
    }
    const votes = players.reduce((sum, p) => sum + this.accusation.against(p.id).length, 0);
    this.ctx.sfx('drumroll');
    this.ctx.push();
    this.step.after(votesMs(votes) + 600, () => {
      this.revealed = true;
      this.ctx.sfx('truth');
      const spoken = paid.length ? this.ctx.say('tunnelPaid', ...paid.map(nameOf)) : this.ctx.say('tunnelHonest');
      this.step.after(spoken + 2500, () => this.showScores());
      this.ctx.push();
    });
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.music('sneak');
    this.ctx.sfx('coin');
    this.step.after(SCORES_MS, () => (this.round >= ROUNDS ? this.showFinal() : this.nextRound()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.board.finale(this.ctx, this.step, 'tunnelWinner', 'tunnelLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'role') return this.ready.has(player);
    if (this.phase === 'accuse') return this.accusation.isDone(player);
    return super.isDone(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'role' && action === 'ready' && !this.ready.has(player)) {
      this.ready.add(player);
      this.submitted();
    } else if (this.phase === 'accuse' && this.collecting && action === 'accuse') {
      if (this.accusation.vote(player, value)) this.submitted();
    } else if (this.phase === 'dig' && this.mayAct(player)) {
      if (action === 'discard' && this.digger(player).hand.some((c) => c.id === value)) this.discard(player, value as number);
      else if (action === 'play' && value && typeof value === 'object') this.play(player, value as { card: number });
    }
  }

  autoplay(player: Player) {
    if (this.phase === 'role') this.action(player, 'ready', undefined);
    else if (this.phase === 'accuse' && this.collecting && !this.isDone(player) && Math.random() < 0.4) {
      const others = this.ctx.players.filter((p) => p !== player).sort((a, b) => this.digger(b).suspicion - this.digger(a).suspicion);
      const suspect = this.digger(others[0]).suspicion || Math.random() < 0.5 ? others[0].id : NOBODY;
      this.action(player, 'accuse', suspect);
    } else if (this.phase === 'dig' && this.mayAct(player) && Math.random() < 0.6) {
      const { hand, paid, stuck, known } = this.digger(player);
      const others = this.ctx.players.filter((p) => p !== player).map((p) => ({ id: p.id, stuck: this.digger(p).stuck, suspicion: this.digger(p).suspicion }));
      const choice = decide({ hand: hand.map((c) => c.kind), mine: this.mine, paid, stuck, known, buried: buriedIn(this.mine), others, me: player.id });
      const { id } = hand[choice.card];
      if (choice.cell === undefined && !choice.target) this.discard(player, id);
      else this.play(player, { ...choice, card: id });
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'intro' || this.phase === 'final') return [];
    return [
      { id: 'gold', label: 'Find the gold' },
      { id: 'fail', label: 'The mine closes without gold' },
      { id: 'last', label: 'Last round' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase === 'intro' || this.phase === 'final') return;
    if (action === 'gold' || action === 'fail') {
      if (this.phase !== 'role' && this.phase !== 'dig') return;
      this.won = action === 'gold';
      this.closeMine();
    } else if (action === 'last') {
      this.round = ROUNDS - 1;
      this.nextRound();
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 5);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private common(): MineView {
    return {
      round: this.round, mine: this.mine, stones: this.stones, found: this.won ? this.gold : undefined, deck: this.deck.length, over: this.over, last: this.last,
      diggers: this.ctx.players.map((p) => ({ id: p.id, cards: this.digger(p).hand.length, stuck: this.digger(p).stuck, active: this.active === p && this.collecting })),
    };
  }

  tvView(): SceneView<MineView | RoleTv | VerdictTv | object> {
    const timer = this.timer();
    switch (this.phase) {
      case 'role': {
        const ready = [...this.ready].map((p) => p.id);
        return { scene: `role-${this.round}`, timer, data: { round: this.round, most: mostPaid(this.ctx.players.length), ready } satisfies RoleTv };
      }
      case 'dig': return { scene: `dig-${this.round}`, timer, data: this.common() };
      case 'accuse': {
        const paid = this.shown ? this.paid.map((p) => p.id) : undefined;
        return { scene: `accuse-${this.round}`, timer, data: { accusation: this.accusation.tv(this.shown), won: this.won, paid } satisfies VerdictTv };
      }
      case 'scores': return { scene: `scores-${this.round}`, data: this.board.tv() };
      case 'final': return { scene: 'final', data: this.board.tv() };
      default: return { scene: 'intro', data: {} };
    }
  }

  playerView(player: Player): SceneView<TunnelPhone | RolePhone | VerdictPhone | object> {
    const timer = this.timer();
    const me = this.digger(player);
    switch (this.phase) {
      case 'role': return { scene: `role-${this.round}`, timer, data: { paid: me.paid, ready: this.ready.has(player) } satisfies RolePhone };
      case 'dig': {
        const known = [...me.known].map(([cell, gold]) => ({ cell, gold }));
        return { scene: `dig-${this.round}`, timer, data: { ...this.common(), me: { paid: me.paid, hand: me.hand, known } } satisfies TunnelPhone };
      }
      case 'accuse': {
        const paid = this.revealed ? this.paid.map((p) => p.id) : undefined;
        return { scene: `${this.shown ? 'verdict' : 'accuse'}-${this.round}`, timer, data: { ...this.accusation.phone(player), won: this.won, paid } satisfies VerdictPhone };
      }
      case 'scores': return { scene: `scores-${this.round}`, data: this.board.phone(player) };
      case 'final': return { scene: 'final', data: this.board.phone(player) };
      default: return { scene: 'intro', data: {} };
    }
  }
}

export const tunnel: GameDefinition<undefined> = {
  id: 'tunnel',
  name: 'The Wrong Tunnel',
  tagline: 'Dig to the gold together. Somebody is paid to miss it.',
  inspiredBy: 'Saboteur',
  min: 3,
  max: 10,
  minutes: 15,
  party: 'hidden',
  tags: ['cards', 'roles', 'lies', 'board'],
  intro: 'tunnelIntro',
  create: (ctx) => new TunnelGame(ctx),
};
