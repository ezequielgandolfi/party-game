import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { COLORS, KINDS, type Kind, type Look } from '../desk/guests.ts';
import { bestMix, brew, CUSTOMERS, DAYS, EFFECTS, newShop, possible, priceOf, TRIES, type Brew, type Effect, type Ingredient, type Shop } from './brew.ts';
import type { Notes, PotionsPhone, PotionsTv } from './view.ts';

const CALM_MS = 8 * 60_000;
const RESULT_MS = 3800;

const newLook = (): Look => ({
  kind: pick(Object.keys(KINDS) as Kind[]), color: Math.floor(Math.random() * COLORS.length), eyes: pick([1, 2, 2, 3]),
  // Horns and hats would look like the work of a potion, or hide it.
  horns: false, hat: false, moustache: Math.random() < 0.3,
});

class PotionsGame extends TimedGame implements Game {
  private phase: 'intro' | 'shop' | 'final' = 'intro';
  private stage: PotionsTv['stage'] = 'delivery';
  private day = -1;
  private customer = 0;
  private look = newLook();
  private says = '';
  private tries = 0;
  private outcome?: PotionsTv['outcome'];
  private log: Brew[] = [];
  private notes: Notes = {};
  private served = 0;
  private met = 0;
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private shop: Shop) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'potions');
  }

  private get me() {
    return this.ctx.players[0];
  }

  private get wants(): Effect[] {
    return this.shop.days[this.day].orders[this.customer];
  }

  private get known() {
    return this.shop.days.slice(0, this.day + 1);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('potionsIntro');
    this.step.hold(() => this.nextDay());
  }

  private nextDay() {
    this.phase = 'shop';
    this.stage = 'delivery';
    this.day++;
    this.customer = 0;
    this.ctx.music('spooky');
    this.ctx.sfx('build');
    this.ctx.say('potionsDay');
    this.wait();
  }

  /** Nobody hurries the player. Without any answer for a very long time, the shop closes. */
  private wait() {
    this.collect(CALM_MS, () => this.showFinal(), false, true);
  }

  private nextCustomer() {
    this.look = newLook();
    this.says = this.wants.map((e) => pick(EFFECTS[e].says)).join(' ');
    this.tries = 0;
    this.met++;
    this.ctx.sfx('door');
    this.order();
  }

  private order() {
    this.stage = 'order';
    this.outcome = undefined;
    this.wait();
  }

  private mix(mix: Ingredient[]) {
    this.stop();
    this.stage = 'result';
    const result = brew(this.shop.secret, mix, this.wants);
    this.log.push(result);
    if (result.right === this.wants.length) {
      this.outcome = 'served';
      this.served++;
      this.board.award(this.me, priceOf(this.wants.length, this.tries));
      this.ctx.sfx('levelup');
      if (!this.tries) this.ctx.say('potionsFirst');
      else if (!this.ctx.talking()) this.ctx.say('potionsServed');
    } else {
      this.tries++;
      this.outcome = this.tries < TRIES ? 'again' : 'left';
      this.ctx.sfx(this.outcome === 'left' ? 'trombone' : 'slime');
      if (this.outcome === 'left') this.ctx.say('potionsLeft');
      else if (!this.ctx.talking()) this.ctx.say('potionsWrong');
    }
    const wait = this.outcome === 'again' ? RESULT_MS : Math.max(RESULT_MS, this.ctx.talking() + 300);
    this.step.after(wait, () => this.after());
    this.ctx.push();
  }

  private after() {
    if (this.outcome === 'again') this.order();
    else if (++this.customer < CUSTOMERS) this.nextCustomer();
    else {
      this.customer = CUSTOMERS - 1;
      if (this.day + 1 < DAYS) this.nextDay();
      else this.showFinal();
    }
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'potionsRecord', loser: 'potionsAloneEnd', record: 'potionsRecord', alone: 'potionsAloneEnd' },
      () => `served ${this.served} of ${Math.max(this.met, 1)} customers`);
  }

  protected isDone() {
    return false;
  }

  private has(id: unknown): id is Ingredient {
    return this.known.some((d) => (d.ingredients as unknown[]).includes(id));
  }

  action(_player: Player, action: string, value: unknown) {
    if (this.phase !== 'shop') return;
    if (action === 'open' && this.stage === 'delivery') this.nextCustomer();
    else if (action === 'mix' && this.stage === 'order' && Array.isArray(value)) {
      if (value.length === this.wants.length && new Set(value).size === value.length && value.every((i) => this.has(i))) this.mix(value);
    } else if (action === 'note') {
      const { ingredient, effect } = (value ?? {}) as { ingredient: unknown; effect: Effect };
      if (!this.has(ingredient) || !this.known.some((d) => d.effects.includes(effect))) return;
      const row = (this.notes[ingredient] ??= {});
      row[effect] = row[effect] === 1 ? 2 : row[effect] === 2 ? undefined : 1;
      this.ctx.push();
    }
  }

  autoplay(player: Player) {
    if (this.phase !== 'shop' || Math.random() < 0.6) return;
    if (this.stage === 'delivery') this.action(player, 'open', undefined);
    else if (this.stage === 'order') this.action(player, 'mix', this.solution(Math.random() < 0.8));
  }

  /** What a clever player would mix, or somebody who only guesses. */
  private solution(clever: boolean) {
    if (clever) return bestMix(possible(this.known, this.log), this.wants);
    return shuffle(this.known.flatMap((d) => d.ingredients)).slice(0, this.wants.length);
  }

  devActions(): DevAction[] {
    if (this.phase !== 'shop' || this.stage !== 'order') return [];
    return [{ id: 'right', label: 'The right mix' }, { id: 'day', label: 'Next day' }, { id: 'end', label: 'End the game' }];
  }

  dev(action: string) {
    if (this.phase !== 'shop' || this.stage !== 'order') return;
    if (action === 'right') this.mix(bestMix([this.shop.secret], this.wants));
    else if (action === 'day' && this.day + 1 < DAYS) this.nextDay();
    else if (action === 'end') this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private view(): PotionsTv {
    return {
      stage: this.stage, day: this.day, days: this.known.map(({ ingredients, effects }) => ({ ingredients, effects })), number: this.customer + 1, look: this.look, says: this.says,
      wants: this.wants, tries: this.tries, price: priceOf(this.wants.length, this.outcome === 'served' ? this.tries : Math.min(this.tries, TRIES)), log: this.log, outcome: this.outcome, score: this.board.of(this.me),
    };
  }

  tvView(): SceneView<PotionsTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return { scene: this.stage === 'delivery' ? `delivery-${this.day}` : `shop-${this.day}`, data: this.view() };
  }

  playerView(player: Player): SceneView<PotionsPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return { scene: this.stage === 'delivery' ? `delivery-${this.day}` : `shop-${this.day}`, data: { ...this.view(), notes: this.notes } };
  }
}

export const potions: GameDefinition<undefined> = {
  id: 'potions',
  name: 'Potion Shop',
  tagline: 'Nobody knows what the ingredients do. The customers will find out.',
  inspiredBy: 'Potion Craft and Mastermind',
  min: 1,
  max: 1,
  minutes: 10,
  party: 'solo',
  tags: ['kids', 'dark'],
  intro: 'potionsIntro',
  create: (ctx) => new PotionsGame(ctx, newShop()),
};
