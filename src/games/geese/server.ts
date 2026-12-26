import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { countOf, deduce, newField, open, type Field } from './field.ts';
import {
  ANGRY, BITE_POINTS, FIELD_POINTS, FIELDS, GOOSE, HEARTS, HIDDEN, SIGN, STEP_POINTS, type GeeseField, type GeesePhone, type GeeseTv,
} from './view.ts';

const FIELD_MS = 180_000;
const CALM_MS = 15 * 60_000;
const OVER_MS = 5000;
const LOCK_MS = 4000;

class GeeseGame extends TimedGame implements Game {
  private phase: 'intro' | 'field' | 'final' = 'intro';
  private stage: GeeseField['stage'] = 'play';
  private round = 0;
  private field!: Field;
  private opened = new Set<number>();
  private signs = new Set<number>();
  private angry = new Set<number>();
  private hearts = HEARTS;
  private cleared = 0;
  private bitten?: GeeseTv['bitten'];
  private steps = new Map<Player, number>();
  private bites = new Map<Player, number>();
  private locked = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'geese');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('geeseIntro');
    this.step.hold(() => this.nextField());
  }

  private nextField() {
    this.phase = 'field';
    this.stage = 'play';
    const { width, height, geese } = FIELDS[this.round++];
    this.field = newField(width, height, geese);
    this.opened.clear();
    this.signs.clear();
    this.angry.clear();
    open(this.field, this.opened, this.field.start);
    this.board.newRound();
    this.ctx.music('sneak');
    this.ctx.sfx('whoosh');
    this.ctx.say(this.round === FIELDS.length ? 'geeseLast' : 'geeseField');
    const alone = this.ctx.players.length === 1;
    this.collect(alone ? CALM_MS : FIELD_MS, () => this.close('late'), false, alone);
  }

  private close(stage: GeeseField['stage']) {
    this.stop();
    this.stage = stage;
    if (stage === 'cleared') {
      this.cleared++;
      this.hearts = Math.min(HEARTS, this.hearts + 1);
      for (const p of this.ctx.players) this.board.award(p, FIELD_POINTS);
      this.ctx.sfx('levelup');
    } else this.ctx.sfx('trombone');
    const line: LineKey = stage === 'cleared' ? 'geeseCleared' : stage === 'lost' ? 'geeseLost' : 'geeseLate';
    this.step.after(Math.max(OVER_MS, this.ctx.say(line) + 500), () => (stage === 'lost' || this.round >= FIELDS.length ? this.showFinal() : this.nextField()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'geeseWinner', loser: 'geeseLoser', record: 'geeseRecord', alone: 'geeseAloneEnd' }, (p) => {
      const bites = this.bites.get(p) ?? 0;
      return bites ? `woke ${bites} ${bites === 1 ? 'goose' : 'geese'}` : 'woke no geese at all';
    });
  }

  /** The field is finished by all of them together. */
  protected isDone() {
    return false;
  }

  private get playing() {
    return this.phase === 'field' && this.stage === 'play';
  }

  action(player: Player, action: string, value: unknown) {
    const cell = value as number;
    const { geese, width, height } = this.field ?? {};
    if (!this.playing || !Number.isInteger(cell) || cell < 0 || cell >= width * height || this.opened.has(cell) || this.angry.has(cell)) return;
    if (action === 'sign') {
      if (!this.signs.delete(cell)) this.signs.add(cell);
      this.ctx.sfx('pop');
      this.ctx.push();
    } else if (action === 'walk' && !this.signs.has(cell) && (this.locked.get(player) ?? 0) <= this.ctx.clock.now()) {
      if (geese.has(cell)) this.bite(player, cell);
      else this.walk(player, cell);
    }
  }

  private walk(player: Player, cell: number) {
    const fresh = open(this.field, this.opened, cell);
    fresh.forEach((c) => this.signs.delete(c));
    this.steps.set(player, (this.steps.get(player) ?? 0) + 1);
    this.board.award(player, STEP_POINTS);
    this.ctx.sfx(fresh.length > 3 ? 'good' : 'submit');
    const { width, height, geese } = this.field;
    if (this.opened.size + geese.size >= width * height) this.close('cleared');
    else this.ctx.push();
  }

  private bite(player: Player, cell: number) {
    this.angry.add(cell);
    this.hearts--;
    this.bites.set(player, (this.bites.get(player) ?? 0) + 1);
    this.board.award(player, -Math.min(BITE_POINTS, this.board.of(player)));
    this.locked.set(player, this.ctx.clock.now() + LOCK_MS);
    this.bitten = { n: (this.bitten?.n ?? 0) + 1, who: player.id };
    this.ctx.sfx('damage');
    this.ctx.buzz(player, 400);
    if (this.hearts <= 0) {
      this.close('lost');
      return;
    }
    if (!this.ctx.talking()) this.ctx.say('geeseBite', nameOf(player));
    this.ctx.push();
  }

  autoplay(player: Player) {
    if (!this.playing || Math.random() < 0.55) return;
    const hidden = Array.from({ length: this.field.width * this.field.height }, (_, i) => i).filter((c) => !this.opened.has(c) && !this.angry.has(c) && !this.signs.has(c));
    const known = new Set([...this.signs, ...this.angry].filter((c) => this.field.geese.has(c)));
    const { safe, geese } = deduce(this.field, this.opened, known);
    const [cell] = [...safe].filter((c) => hidden.includes(c));
    const [goose] = [...geese].filter((c) => hidden.includes(c));
    if (goose !== undefined) this.action(player, 'sign', goose);
    else this.action(player, 'walk', cell === undefined || Math.random() < 0.01 ? pick(hidden) : cell);
  }

  devActions(): DevAction[] {
    if (!this.playing) return [];
    return [
      { id: 'clear', label: 'Clear the field' },
      { id: 'bite', label: 'Steps on a goose', player: true },
      { id: 'last', label: 'Last field' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.playing) return;
    if (action === 'clear') {
      for (let c = 0; c < this.field.width * this.field.height; c++) if (!this.field.geese.has(c)) this.opened.add(c);
      this.close('cleared');
    } else if (action === 'last') {
      this.round = FIELDS.length - 1;
      this.nextField();
    } else if (action === 'bite' && player) {
      this.bite(player, [...this.field.geese].find((c) => !this.angry.has(c))!);
    } else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private common(): GeeseField {
    const { width, height, geese } = this.field;
    const over = this.stage !== 'play';
    const cells = Array.from({ length: width * height }, (_, c) => {
      if (this.angry.has(c)) return ANGRY;
      if (this.opened.has(c)) return countOf(this.field, c);
      if (over && geese.has(c)) return GOOSE;
      return this.signs.has(c) ? SIGN : HIDDEN;
    });
    return { stage: this.stage, round: this.round, width, height, cells, hearts: this.hearts, left: geese.size - this.signs.size - this.angry.size };
  }

  tvView(): SceneView<GeeseTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    const seats = this.ctx.players.map((p) => ({ id: p.id, score: this.board.of(p), steps: this.steps.get(p) ?? 0, bites: this.bites.get(p) ?? 0 }));
    return { scene: `field-${this.round}`, timer: this.timer(), data: { ...this.common(), seats, bitten: this.bitten } };
  }

  playerView(player: Player): SceneView<GeesePhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return {
      scene: `field-${this.round}`, timer: this.timer(),
      data: { ...this.common(), score: this.board.of(player), locked: Math.max(0, (this.locked.get(player) ?? 0) - this.ctx.clock.now()) },
    };
  }
}

export const geese: GameDefinition<undefined> = {
  id: 'geese',
  name: 'Mind the Geese',
  tagline: 'Cross the field together. Do not wake anybody with feathers.',
  inspiredBy: 'Minesweeper',
  min: 1,
  max: 6,
  minutes: 8,
  party: 'together',
  tags: ['kids'],
  intro: 'geeseIntro',
  create: (ctx) => new GeeseGame(ctx),
};
