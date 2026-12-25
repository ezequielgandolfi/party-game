import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { LineKey } from '../../narration/lines.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { canRun, CARDS, enter, MOODS, newDeck, optionsFor, playCard, pointsOf, runAway, type Dive, type How, type Mood } from './deck.ts';
import { CELLARS, type CellarPhone, type CellarSeat, type CellarTv, type Deed } from './view.ts';

const DIVE_MS = 5 * 60_000;
const OVER_MS = 6000;
/** A hit that Norbert has an opinion about. */
const BIG_HIT = 8;

const DEEDS: Record<How, string> = { weapon: 'Hit it:', hands: 'Punched it:', take: 'Found:', eat: 'Ate:' };

class CellarGame extends TimedGame implements Game {
  private phase: 'intro' | 'dive' | 'final' = 'intro';
  private stage: CellarTv['stage'] = 'dive';
  private cellar = 0;
  private moods: Mood[] = shuffle(MOODS);
  private dives = new Map<Player, Dive>();
  private deeds = new Map<Player, Deed>();
  private escapes = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'cellar');
  }

  private get mood() {
    return this.moods[this.cellar - 1];
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('cellarIntro');
    this.step.hold(() => this.nextCellar());
  }

  private nextCellar() {
    this.phase = 'dive';
    this.stage = 'dive';
    this.cellar++;
    this.board.newRound();
    this.deeds.clear();
    const deck = newDeck();
    for (const p of this.ctx.players) this.dives.set(p, enter(deck, this.mood));
    this.ctx.music('spooky');
    this.ctx.sfx('creak');
    if (this.cellar > 1) this.ctx.say('cellarAgain');
    this.collectCalmly(DIVE_MS, () => this.closeCellar());
  }

  private closeCellar() {
    this.stop();
    this.stage = 'over';
    for (const [p, dive] of this.dives) {
      this.board.award(p, pointsOf(dive));
      if (dive.state === 'out') this.escapes.set(p, (this.escapes.get(p) ?? 0) + 1);
    }
    const late = [...this.dives.values()].some((d) => d.state === 'in');
    const spoken = late ? this.ctx.say('cellarLate') : this.ctx.talking();
    this.step.after(Math.max(OVER_MS, spoken + 500), () => (this.cellar >= CELLARS ? this.showFinal() : this.nextCellar()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'cellarWinner', loser: 'cellarLoser', record: 'cellarRecord', alone: 'cellarAloneEnd' },
      (p) => `got out ${['zero times', 'once', 'twice'][this.escapes.get(p) ?? 0]}`);
  }

  protected isDone(player: Player) {
    return this.dives.get(player)?.state !== 'in';
  }

  private remark(line: LineKey, player: Player) {
    if (!this.ctx.talking()) this.ctx.say(line, nameOf(player));
  }

  private note(player: Player, text: string, hearts: number) {
    this.deeds.set(player, { n: (this.deeds.get(player)?.n ?? 0) + 1, text, hearts });
  }

  action(player: Player, action: string, value: unknown) {
    const dive = this.dives.get(player);
    if (!dive || !this.canPlay || dive.state !== 'in') return;
    if (action === 'run') {
      if (!runAway(dive)) return;
      this.note(player, 'Ran away', 0);
      this.ctx.sfx('door');
      if (Math.random() < 0.5) this.remark('cellarRan', player);
    } else if (action === 'play') {
      const { card, how } = (value ?? {}) as { card?: number; how?: How };
      const before = dive.health;
      const result = typeof card === 'number' && how ? playCard(dive, card, how) : undefined;
      if (!result) return;
      this.react(player, dive, card!, how!, dive.health - before);
    } else return;
    this.ctx.push();
    this.advance();
  }

  private get canPlay() {
    return this.phase === 'dive' && this.stage === 'dive';
  }

  private react(player: Player, dive: Dive, id: number, how: How, hearts: number) {
    const { name, kind, value } = CARDS[id];
    this.note(player, dive.state === 'dead' ? `Lost to: ${name}` : `${DEEDS[how]} ${name}`, hearts);
    if (dive.state === 'dead') {
      this.ctx.sfx('fall');
      this.ctx.say('cellarDead', nameOf(player));
    } else if (dive.state === 'out') {
      this.ctx.sfx('levelup');
      this.ctx.say('cellarOut', nameOf(player));
    } else if (kind === 'monster') {
      this.ctx.sfx(hearts ? 'punch' : 'good');
      if (hearts <= -BIG_HIT) this.remark('cellarOuch', player);
      else if (value >= 12 && !hearts) this.remark('cellarStrong', player);
    } else {
      this.ctx.sfx(kind === 'weapon' ? 'clang' : 'chomp');
      if (kind === 'potion' && value >= 6 && !hearts) this.remark('cellarWasted', player);
    }
  }

  autoplay(player: Player) {
    const dive = this.dives.get(player);
    if (!this.canPlay || !dive || dive.state !== 'in' || Math.random() < 0.4) return;
    const moves = dive.room.flatMap((card) => optionsFor(dive, card).map((o) => ({ card, ...o })));
    const worth = ({ card, how, hearts }: (typeof moves)[number]) => {
      const { value } = CARDS[card];
      if (how === 'take') return value > (dive.weapon?.value ?? 0) || (dive.weapon?.last ?? 99) < 8 ? 5 : -4;
      if (how === 'eat') return hearts >= Math.min(value, 6) ? 6 : -3;
      return hearts - (how === 'weapon' && value < 5 ? 2 : 0);
    };
    const threat = dive.room.reduce((sum, card) => sum + Math.max(...optionsFor(dive, card).map((o) => o.hearts)), 0);
    if (canRun(dive) && -threat >= dive.health - 2) return this.action(player, 'run', undefined);
    const best = moves.sort((a, b) => worth(b) - worth(a))[0];
    this.action(player, 'play', { card: best.card, how: best.how });
  }

  devActions(): DevAction[] {
    if (this.phase !== 'dive') return [];
    return [
      { id: 'weak', label: 'Down to 3 hearts', player: true },
      { id: 'out', label: 'Almost out', player: true },
      { id: 'over', label: 'Close the cellar' },
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'dive') return;
    const dive = player && this.dives.get(player);
    if (action === 'over' && this.stage === 'dive') this.closeCellar();
    else if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      this.showFinal();
    } else if (dive?.state === 'in') {
      if (action === 'weak') dive.health = 3;
      if (action === 'out') {
        dive.depth += dive.deck.length + dive.room.length - 1;
        dive.deck = [];
        dive.room = [pick(CARDS.filter((c) => c.kind === 'weapon')).id];
      }
      this.ctx.push();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private seat(player: Player): CellarSeat {
    const dive = this.dives.get(player)!;
    const { health, most, weapon, depth, state, room } = dive;
    return {
      id: player.id, health, most, weapon, depth, room, deed: this.deeds.get(player),
      state: state === 'in' && this.stage === 'over' ? 'late' : state, points: pointsOf(dive),
    };
  }

  tvView(): SceneView<CellarTv | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return {
      scene: `dive-${this.cellar}`, timer: this.timer(),
      data: { stage: this.stage, cellar: this.cellar, mood: this.mood, seats: this.ctx.players.map((p) => this.seat(p)) },
    };
  }

  playerView(player: Player): SceneView<CellarPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const dive = this.dives.get(player)!;
    return {
      scene: `dive-${this.cellar}`, timer: this.timer(),
      data: { stage: this.stage, mood: this.mood, me: this.seat(player), eaten: dive.eaten, left: dive.deck.length, canRun: canRun(dive) },
    };
  }
}

export const cellar: GameDefinition<undefined> = {
  id: 'cellar',
  name: 'The Cellar',
  tagline: 'Fight, eat or run, one room at a time. It is damp.',
  inspiredBy: 'Scoundrel',
  min: 1,
  max: 6,
  minutes: 8,
  party: 'rivals',
  tags: ['cards', 'risk'],
  intro: 'cellarIntro',
  create: (ctx) => new CellarGame(ctx),
};
