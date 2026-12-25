import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import {
  attackOf, begin, bestPlay, canPay, cheapest, fall, healthOf, pay, rankOf, ROYALS, strike, threat, wake, type Fight,
} from './fight.ts';
import { FALL_POINTS, WIN_POINTS, type BlowView, type OverthrowCommon, type OverthrowPhone, type OverthrowTv } from './view.ts';

const STRIKE_MS = 60_000;
const PAY_MS = 40_000;
const SHOW_MS = 3000;
const OVER_MS = 5000;
const BIG_BLOW = 18;
const ENTRANCE: LineKey[] = ['overthrowJack', 'overthrowQueen', 'overthrowKing'];

class OverthrowGame extends TurnGame implements Game {
  private phase: 'intro' | 'fight' | 'final' = 'intro';
  private stage: OverthrowCommon['step'] = 'show';
  private fight: Fight<Player>;
  private blow?: BlowView;
  private burnt?: OverthrowTv['burnt'];
  private falls = new Map<Player, number>();
  private won?: boolean;
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.fight = begin(ctx.players);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'overthrow');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('overthrowIntro');
    this.step.hold(() => {
      this.phase = 'fight';
      this.ctx.music('tense');
      this.enter();
      this.turn(this.ctx.players[0]);
    });
  }

  /** Norbert announces whoever sits down on the throne. */
  private enter() {
    this.ctx.sfx('organ');
    this.ctx.say(ENTRANCE[rankOf(this.fight.royals[0]) - 10]);
  }

  private turn(player: Player) {
    wake(this.fight, player);
    this.stage = 'strike';
    this.waitFor(player, STRIKE_MS, () => {
      if (this.ctx.players.length > 1) this.strike(player, bestPlay(this.fight, player)!);
      else this.finishFight(false);
    });
  }

  private passOn(player: Player) {
    this.turn(this.after(player)!);
  }

  private strike(player: Player, cards: number[]) {
    const [royal] = this.fight.royals;
    const blow = strike(this.fight, player, cards);
    if (!blow) return false;
    this.stop();
    this.stage = 'show';
    this.blow = { ...blow, n: (this.blow?.n ?? 0) + 1, by: player.id, cards, royal };
    this.board.award(player, blow.sum + (blow.fell ? FALL_POINTS : 0));
    this.ctx.sfx(blow.damage >= BIG_BLOW ? 'bang' : 'punch');
    if (blow.fell) {
      this.falls.set(player, (this.falls.get(player) ?? 0) + 1);
      this.ctx.sfx(blow.fell === 'joined' ? 'levelup' : 'crash');
      this.ctx.say(blow.fell === 'joined' ? 'overthrowJoined' : 'overthrowFell', nameOf(player));
    } else if (blow.damage >= BIG_BLOW && !this.ctx.talking()) this.ctx.say('overthrowBig', nameOf(player));
    this.step.after(Math.max(SHOW_MS, blow.fell ? this.ctx.talking() + 500 : 0), () => {
      if (!this.fight.royals.length) this.finishFight(true);
      else if (blow.fell) {
        this.enter();
        this.passOn(player);
      } else this.suffer(player);
    });
    this.ctx.push();
    return true;
  }

  /** After a blow that wasn't enough, the royal hits back. */
  private suffer(player: Player) {
    const price = threat(this.fight);
    if (!price) {
      this.passOn(player);
      return;
    }
    if (canPay(this.fight.hands.get(player)!, price)) {
      this.stage = 'pay';
      this.waitFor(player, PAY_MS, () => this.pay(player, cheapest(this.fight.hands.get(player)!, threat(this.fight))!));
      return;
    }
    this.stop();
    this.stage = 'show';
    fall(this.fight, player);
    this.burnt = { n: (this.burnt?.n ?? 0) + 1, who: player.id };
    this.ctx.sfx('damage');
    this.ctx.buzz(player, 400);
    this.ctx.say('overthrowBurnt', nameOf(player));
    if (this.fight.torches === 1) this.ctx.say('overthrowLastTorch');
    this.step.after(Math.max(SHOW_MS, this.ctx.talking() + 500), () => (this.fight.torches ? this.passOn(player) : this.finishFight(false)));
    this.ctx.push();
  }

  private pay(player: Player, cards: number[]) {
    if (!pay(this.fight, player, cards)) return;
    this.stop();
    this.ctx.sfx('card');
    if (!this.ctx.talking() && Math.random() < 0.35) this.ctx.say('overthrowPaid', nameOf(player));
    this.passOn(player);
  }

  private finishFight(won: boolean) {
    this.stop();
    this.won = won;
    this.stage = 'over';
    if (won) for (const p of this.ctx.players) this.board.award(p, WIN_POINTS);
    this.ctx.sfx(won ? 'fanfare' : 'trombone');
    this.ctx.music('none');
    this.step.after(Math.max(OVER_MS, this.ctx.say(won ? 'overthrowWon' : 'overthrowLost') + 500), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'overthrowWinner', loser: 'overthrowLoser', record: 'overthrowRecord', alone: 'overthrowAloneEnd' }, (p) => {
      const falls = this.falls.get(p) ?? 0;
      return falls ? `pushed ${falls} of ${ROYALS} royals off the throne` : 'pushed nobody off the throne';
    });
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'fight' || !this.mayAct(player) || !Array.isArray(value)) return;
    const cards = value as number[];
    if (action === 'strike' && this.stage === 'strike') this.strike(player, cards);
    else if (action === 'pay' && this.stage === 'pay') this.pay(player, cards);
  }

  autoplay(player: Player) {
    if (!this.mayAct(player) || Math.random() < 0.4) return;
    const hand = this.fight.hands.get(player)!;
    if (this.stage === 'strike') this.action(player, 'strike', bestPlay(this.fight, player));
    else if (this.stage === 'pay') this.action(player, 'pay', cheapest(hand, threat(this.fight)));
  }

  devActions(): DevAction[] {
    if (this.phase !== 'fight' || !this.active) return [];
    return [
      { id: 'weak', label: 'Almost falls' },
      { id: 'kings', label: 'Only a king left' },
      { id: 'burn', label: 'One torch left' },
      { id: 'won', label: 'You win' },
      { id: 'lost', label: 'You lose' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'fight' || !this.active) return;
    if (action === 'weak') this.fight.health = 1;
    else if (action === 'kings') {
      this.fight.royals.splice(0, this.fight.royals.length - 1);
      this.fight.health = healthOf(this.fight.royals[0], this.ctx.players.length);
      this.fight.shield = 0;
    } else if (action === 'burn') this.fight.torches = 1;
    else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
      return;
    } else if (action === 'won' || action === 'lost') {
      this.finishFight(action === 'won');
      return;
    }
    this.ctx.push();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private common(): OverthrowCommon {
    const { royals, health, shield, torches, deck, discard } = this.fight;
    return {
      step: this.stage, active: this.active?.id, royals, health, shield, torches, deck: deck.length, discard: discard.length, won: this.won,
      most: royals.length ? healthOf(royals[0], this.ctx.players.length) : 0, attack: royals.length ? attackOf(royals[0]) : 0, threat: threat(this.fight),
    };
  }

  tvView(): SceneView<OverthrowTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    const seats = this.ctx.players.map((p) => ({ id: p.id, cards: this.fight.hands.get(p)!.length, score: this.board.of(p) }));
    return { scene: 'fight', timer: this.timer(), data: { ...this.common(), seats, blow: this.blow, burnt: this.burnt } };
  }

  playerView(player: Player): SceneView<OverthrowPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const hand = [...this.fight.hands.get(player)!].sort((a, b) => a % 13 - b % 13 || a - b);
    return { scene: 'fight', timer: this.active === player ? this.timer() : undefined, data: { ...this.common(), hand, score: this.board.of(player) } };
  }
}

export const overthrow: GameDefinition<undefined> = {
  id: 'overthrow',
  name: 'Overthrow',
  tagline: 'Nine royals, one throne, and a crowd with number cards.',
  inspiredBy: 'Regicide',
  min: 1,
  max: 4,
  minutes: 12,
  party: 'together',
  tags: ['cards'],
  intro: 'overthrowIntro',
  create: (ctx) => new OverthrowGame(ctx),
};
