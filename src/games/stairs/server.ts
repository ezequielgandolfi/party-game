import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { cardOf, isBetter, styleOf } from './cards.ts';
import {
  begin, bestCard, FLOORS, foeTurn, heal, leave, newCards, newItems, nextMove, nextTurn, play, REST, startFight, takeItem,
} from './climb.ts';
import { FLOOR_POINTS, TOP_POINTS, type Deed, type StairsView } from './view.ts';

const THINK_MS = 900;
const MOVE_MS = 1500;
const FALL_MS = 1600;
const OVER_MS = 4000;
const NOTHING_MS = 60_000;
const BIG_HIT = 12;
const BIG_SMACK = 16;
const LOW_HEALTH = 14;
/** Fewer cards than this would make every hand the same. */
const SMALLEST_DECK = 5;

class StairsGame extends TimedGame implements Game {
  private phase: 'intro' | 'climb' | 'final' = 'intro';
  private stage: StairsView['stage'] = 'play';
  private climb = begin();
  private offer?: string[];
  private deed?: Deed;
  private count = 0;
  private warned = false;
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'stairs');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('stairsIntro');
    this.step.hold(() => this.nextFloor());
  }

  private get kind() {
    return FLOORS[Math.min(this.climb.floor, FLOORS.length - 1)];
  }

  /** There is no clock, but somebody who has left doesn't stay on the stairs forever. */
  private wait() {
    this.collectCalmly(NOTHING_MS, () => this.showFinal());
  }

  private nextFloor() {
    this.phase = 'climb';
    this.offer = undefined;
    this.deed = undefined;
    this.warned = false;
    if (this.kind === 'landing') {
      this.stage = 'landing';
      this.ctx.music('lounge');
      this.ctx.sfx('door');
      this.ctx.say('stairsLanding');
    } else {
      startFight(this.climb);
      this.stage = 'play';
      this.ctx.music(this.kind === 'boss' ? 'spooky' : 'sneak');
      this.ctx.sfx(this.kind === 'boss' ? 'roar' : 'stomp');
      this.ctx.say(this.kind === 'boss' ? 'stairsBoss' : this.kind === 'tough' ? 'stairsTough' : 'stairsFoe');
    }
    this.wait();
  }

  protected isDone() {
    return false;
  }

  private remark(line: LineKey) {
    if (!this.ctx.talking()) this.ctx.say(line);
  }

  private did(deed: Partial<Deed>) {
    this.deed = { who: 'me', damage: 0, stopped: 0, shame: 0, ...deed, n: (this.deed?.n ?? 0) + 1 };
  }

  action(_player: Player, action: string, value: unknown) {
    if (this.phase !== 'climb' || !this.collecting) return;
    if (this.stage === 'play') {
      if (action === 'play') this.playCard(value as { index: number; n: number });
      else if (action === 'end') this.endTurn();
    } else if (this.stage === 'cards' || this.stage === 'item') {
      if (action === 'take') this.take(value as string | undefined);
    } else if (this.stage === 'landing') this.relax(action, value as number);
  }

  private playCard({ index, n } = {} as { index?: number; n?: number }) {
    const { climb } = this;
    const card = climb.fight!.hand[index!];
    if (n !== this.count || !card) return;
    const damage = play(climb, index!);
    if (damage === undefined) return;
    this.count++;
    this.did({ card, damage });
    const style = styleOf(card);
    this.ctx.sfx(style === 'attack' ? (damage >= BIG_SMACK ? 'bang' : 'punch') : style === 'cover' ? 'clang' : style === 'shame' ? 'pencil' : 'good');
    if (climb.fight!.foe.health <= 0) this.beat();
    else {
      if (damage >= BIG_SMACK) this.remark('stairsSmack');
      this.wait();
    }
  }

  private endTurn() {
    this.stop();
    this.stage = 'foe';
    this.count++;
    this.ctx.sfx('whoosh');
    this.step.after(THINK_MS, () => this.foeMoves());
    this.ctx.push();
  }

  private foeMoves() {
    const { climb } = this;
    const { me, fight } = climb;
    const { move, ...result } = foeTurn(climb);
    const beaten = fight!.foe.health <= 0;
    this.did({ who: 'foe', move: beaten && !result.damage && !result.stopped ? 'Dies of shame' : move.name, ...result });
    this.ctx.sfx(result.damage ? 'damage' : result.stopped ? 'clang' : beaten ? 'good' : 'warp');
    if (result.damage >= BIG_HIT) this.ctx.buzz(this.ctx.players[0], 300);
    this.ctx.push();
    this.step.after(MOVE_MS, () => {
      if (me.health <= 0) this.finishClimb(false);
      else if (beaten) this.beat();
      else {
        if (!this.warned && me.health <= LOW_HEALTH) {
          this.warned = true;
          this.remark('stairsLow');
        } else if (result.damage >= BIG_HIT) this.remark('stairsHit');
        nextTurn(climb);
        this.stage = 'play';
        this.wait();
      }
    });
  }

  private beat() {
    this.stop();
    const kind = this.kind;
    this.stage = 'won';
    this.ctx.sfx('crash');
    if (kind !== 'boss') this.remark('stairsWon');
    this.ctx.push();
    this.step.after(FALL_MS, () => {
      leave(this.climb);
      if (kind === 'boss') {
        this.finishClimb(true);
        return;
      }
      this.offerNext(kind === 'tough' ? 'item' : 'cards');
    });
  }

  private offerNext(stage: 'item' | 'cards') {
    this.stage = stage;
    this.offer = stage === 'item' ? newItems(this.climb) : newCards();
    this.ctx.sfx(stage === 'item' ? 'levelup' : 'card');
    if (stage === 'item') this.remark('stairsItem');
    this.wait();
  }

  private take(id?: string) {
    if (id !== undefined && !this.offer!.includes(id)) return;
    this.count++;
    if (this.stage === 'item') {
      if (id === undefined) return;
      takeItem(this.climb, id);
      this.ctx.sfx('coin');
      this.offerNext('cards');
      return;
    }
    if (id !== undefined) this.climb.deck.push(id);
    this.ctx.sfx(id === undefined ? 'whoosh' : 'submit');
    this.nextFloor();
  }

  /** On a landing: rest, practise a card, or throw one away. */
  private relax(action: string, index: number) {
    const { me, deck } = this.climb;
    if (action === 'rest') heal(me, REST);
    else if (action === 'practise' && cardOf(deck[index]) && !isBetter(deck[index])) deck[index] += '+';
    else if (action === 'drop' && deck[index] && deck.length > SMALLEST_DECK) deck.splice(index, 1);
    else return;
    this.count++;
    this.ctx.sfx(action === 'rest' ? 'levelup' : action === 'drop' ? 'crumple' : 'stamp');
    this.climb.floor++;
    this.nextFloor();
  }

  private finishClimb(top: boolean) {
    this.stop();
    this.stage = 'over';
    this.ctx.music('none');
    this.ctx.sfx(top ? 'fanfare' : 'fall');
    this.step.after(Math.max(OVER_MS, this.ctx.say(top ? 'stairsTop' : 'stairsDead') + 500), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const { floor, me, fight } = this.climb;
    const [player] = this.ctx.players;
    const top = floor >= FLOORS.length;
    const almost = fight ? Math.round((FLOOR_POINTS - 1) * (1 - Math.max(0, fight.foe.health) / fight.foe.most)) : 0;
    this.board.award(player, floor * FLOOR_POINTS + (top ? TOP_POINTS + me.health : almost));
    this.ending.start(this.step, { winner: 'stairsTop', loser: 'stairsDead', record: 'stairsRecord', alone: 'stairsAloneEnd' }, () =>
      top ? `reached the top with ${me.health} health left` : `climbed ${floor} of ${FLOORS.length} floors`);
  }

  autoplay(player: Player) {
    if (this.phase !== 'climb' || !this.collecting) return;
    const { me, deck } = this.climb;
    if (this.stage === 'play') {
      const index = bestCard(this.climb);
      this.action(player, index === undefined ? 'end' : 'play', { index, n: this.count });
    } else if (this.stage === 'landing') {
      const raw = deck.findIndex((id) => !isBetter(id));
      if (me.health > me.most - REST || Math.random() < 0.2) this.action(player, 'practise', raw);
      else this.action(player, 'rest', undefined);
    } else this.action(player, 'take', this.offer![0]);
  }

  devActions(): DevAction[] {
    if (this.phase !== 'climb' || !this.collecting) return [];
    return [
      { id: 'weak', label: 'Enemy almost falls' },
      { id: 'hurt', label: '1 health left' },
      { id: 'landing', label: 'Go to a landing' },
      { id: 'tough', label: 'Tough enemy' },
      { id: 'boss', label: 'Last floor' },
    ];
  }

  dev(action: string) {
    if (this.phase !== 'climb' || !this.collecting) return;
    const { climb } = this;
    if (action === 'weak') {
      if (climb.fight) climb.fight.foe.health = 1;
    } else if (action === 'hurt') climb.me.health = 1;
    else {
      climb.fight = undefined;
      climb.floor = FLOORS.lastIndexOf(action as 'boss');
      this.nextFloor();
    }
    this.ctx.push();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private view(): StairsView {
    const { climb, stage, offer, deed, count } = this;
    const { fight } = climb;
    // The floor counts as done as soon as the enemy is gone, but the player is still standing on it.
    const floor = climb.floor + (stage === 'cards' || stage === 'item' ? 0 : 1);
    return {
      stage, floor: Math.min(floor, FLOORS.length), kind: this.kind, me: climb.me, items: climb.items, deck: climb.deck, offer, deed, n: count, top: climb.floor >= FLOORS.length,
      fight: fight && {
        id: fight.id, foe: fight.foe, move: nextMove(fight), energy: fight.energy, hand: fight.hand, pile: fight.pile.length, used: fight.used.length,
        extra: climb.items.includes('duck') && fight.attacks === 2,
      },
    };
  }

  private scene(final: () => FinalTv | FinalPhone): SceneView<StairsView | FinalTv | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: final() };
    const scene = this.stage === 'cards' || this.stage === 'item' ? 'offer' : this.stage === 'landing' ? 'landing' : 'fight';
    return { scene: `${scene}-${this.climb.floor}${this.stage === 'item' ? 'i' : ''}`, data: this.view() };
  }

  tvView() {
    return this.scene(() => this.ending.tv());
  }

  playerView(player: Player) {
    return this.scene(() => this.ending.phone(player));
  }
}

export const stairs: GameDefinition<undefined> = {
  id: 'stairs',
  name: 'The Long Stairs',
  tagline: 'The lift is broken. Everybody on the stairs is angry.',
  inspiredBy: 'Slay the Spire',
  min: 1,
  max: 1,
  minutes: 15,
  party: 'solo',
  tags: ['cards', 'risk'],
  intro: 'stairsIntro',
  create: (ctx) => new StairsGame(ctx),
};
