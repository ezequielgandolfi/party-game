import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TurnGame } from '../../server/turns.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { Epidemic, type Person } from './epidemic.ts';
import {
  CALM_POINTS, CURE_POINTS, DAY_POINTS, LAB, NEWS_MS, PLACES, ROLES, SAMPLE_POINTS, SAMPLES, WIN_POINTS, type EpidemicPhone, type EpidemicView, type RoleId,
} from './view.ts';

const TURN_MS = 75_000;
/** So that the last thing somebody did can be seen. */
const REST_MS = 900;

class NonsenseGame extends TurnGame implements Game {
  private phase: 'intro' | 'map' | 'final' = 'intro';
  private stage: EpidemicView['stage'] = 'turn';
  private epidemic: Epidemic;
  private people = new Map<Player, Person>();
  private pings = new Map<Player, number>();
  private calmed = new Map<Player, number>();
  private brought = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'nonsense');
    const roles = shuffle(Object.keys(ROLES) as RoleId[]);
    ctx.players.forEach((p, i) => this.people.set(p, { role: roles[i], at: LAB, samples: [0, 0, 0, 0] }));
    this.epidemic = new Epidemic([...this.people.values()]);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('nonsenseIntro');
    this.step.hold(() => {
      this.phase = 'map';
      this.ctx.music('mayhem');
      this.ctx.sfx('whoosh');
      this.turn(this.ctx.players[0]);
    });
  }

  private turn(player: Player) {
    this.stage = 'turn';
    this.pings.clear();
    if (this.ctx.players.length > 1 && !this.ctx.talking()) this.ctx.say('nonsenseTurn', nameOf(player));
    this.waitFor(player, TURN_MS, () => {
      if (this.ctx.players.length === 1 && player.connected) this.showFinal();
      else this.night(player);
    });
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'map') return;
    if (action === 'ping' && !this.mayAct(player) && this.stage === 'turn' && PLACES[value as number]) {
      this.pings.set(player, value as number);
      this.ctx.sfx('pop');
      this.ctx.push();
      return;
    }
    if (!this.mayAct(player)) return;
    const person = this.people.get(player)!;
    if (action === 'go' && PLACES[value as number]) {
      if (!this.epidemic.move(person, value as number)) return;
      this.ctx.sfx('skid');
    } else if (action === 'calm' && [0, 1, 2, 3].includes(value as number)) {
      const calmed = this.epidemic.calm(person, value as number);
      if (!calmed) return;
      this.add(this.calmed, player, calmed);
      this.board.award(player, calmed * CALM_POINTS);
      this.ctx.sfx('good');
    } else if (action === 'deliver') {
      if (!this.deliver(player, person)) return;
    } else if (action !== 'done') return;

    if (this.epidemic.won) this.close('won');
    else if (action === 'done') this.night(player);
    else if (!this.epidemic.actions) {
      this.stop();
      this.step.after(REST_MS, () => this.night(player));
      this.ctx.push();
    } else this.ctx.push();
  }

  private add(counts: Map<Player, number>, player: Player, amount: number) {
    counts.set(player, (counts.get(player) ?? 0) + amount);
  }

  private deliver(player: Player, person: Person) {
    const result = this.epidemic.deliver(person);
    if (!result) return false;
    this.add(this.brought, player, result.useful);
    this.board.award(player, result.useful * SAMPLE_POINTS + result.cures.length * CURE_POINTS);
    this.ctx.sfx(result.cures.length ? 'levelup' : 'submit');
    if (result.cures.length && !this.epidemic.won) this.ctx.say('nonsenseCure');
    return true;
  }

  /** After every turn, the nonsense spreads. */
  private night(player: Player) {
    this.stop();
    this.stage = 'news';
    this.epidemic.endDay();
    const { news } = this.epidemic;
    const line: LineKey | undefined = news.some((n) => n.type === 'bad') ? 'nonsenseBad' : news.some((n) => n.type === 'spread') ? 'nonsenseSpread' : undefined;
    const talk = line ? this.ctx.say(line) : 0;
    this.ctx.sfx(line ? 'alarm' : 'card');
    this.step.after(Math.max(news.length * NEWS_MS + 700, talk && talk + 300), () => {
      if (this.epidemic.lost) this.close('lost');
      else if (this.epidemic.daysLeft <= 0) this.close('late');
      else this.turn(this.after(player, (p) => p.connected) ?? player);
    });
    this.ctx.push();
  }

  private close(stage: 'won' | 'lost' | 'late') {
    this.stop();
    this.stage = stage;
    this.ctx.music('none');
    this.ctx.sfx(stage === 'won' ? 'fanfare' : 'trombone');
    if (stage === 'won') for (const p of this.ctx.players) this.board.award(p, WIN_POINTS + DAY_POINTS * this.epidemic.daysLeft);
    const line: LineKey = stage === 'won' ? 'nonsenseWon' : stage === 'lost' ? 'nonsenseLost' : 'nonsenseLate';
    this.step.after(Math.max(4500, this.ctx.say(line) + 500), () => this.showFinal());
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'nonsenseWinner', loser: 'nonsenseLoser', record: 'nonsenseRecord', alone: 'nonsenseAloneEnd' }, (p) => {
      const calmed = this.calmed.get(p) ?? 0;
      const brought = this.brought.get(p) ?? 0;
      return `calmed ${calmed} ${calmed === 1 ? 'group' : 'groups'} and brought ${brought} ${brought === 1 ? 'sample' : 'samples'} to the institute`;
    });
  }

  autoplay(player: Player) {
    if (!this.mayAct(player) || Math.random() < 0.35) return;
    const next = this.epidemic.advice(this.people.get(player)!);
    if (!next) this.action(player, 'done', undefined);
    else if ('go' in next) this.action(player, 'go', next.go);
    else if ('calm' in next) this.action(player, 'calm', next.calm);
    else this.action(player, 'deliver', undefined);
  }

  devActions(): DevAction[] {
    if (this.phase !== 'map' || this.stage !== 'turn' || !this.active) return [];
    return [
      { id: 'night', label: 'End the day' }, { id: 'samples', label: 'Gets samples', player: true }, { id: 'cure', label: 'Cure the next one' }, { id: 'panic', label: 'More panic' },
      { id: 'won', label: 'Cure everything' }, { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (!this.devActions().length) return;
    const { epidemic, active } = this;
    if (action === 'night') return this.night(active!);
    if (action === 'won') return this.close('won');
    if (action === 'game' && player) {
      this.board.putFirst(player, 50);
      return this.showFinal();
    }
    if (action === 'samples' && player) this.people.get(player)!.samples = [1, 2, 0, 1];
    if (action === 'panic') epidemic.panic = Math.min(5, epidemic.panic + 1);
    if (action === 'cure') {
      const kind = epidemic.cured.indexOf(false);
      epidemic.cured[kind] = true;
      epidemic.lab[kind] = SAMPLES;
      if (epidemic.won) return this.close('won');
    }
    this.ctx.push();
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private view(): EpidemicView {
    const { kinds, names, towns, lab, cured, actions, panic, daysLeft, rate, badIn, news } = this.epidemic;
    const people = this.ctx.players.map((p) => ({ id: p.id, ...this.people.get(p)!, score: this.board.of(p) }));
    const pings = [...this.pings].map(([p, town]) => ({ id: p.id, town }));
    return { stage: this.stage, kinds, names, towns, lab, cured, people, active: this.active?.id, actions, panic, daysLeft, rate, badIn, news, pings };
  }

  tvView(): SceneView<EpidemicView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return { scene: 'map', timer: this.timer(), data: this.view() };
  }

  playerView(player: Player): SceneView<EpidemicPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const person = this.people.get(player)!;
    const costs = Object.fromEntries(PLACES.map((_, i) => [i, this.epidemic.cost(person, i)]).filter(([, cost]) => cost && cost <= this.epidemic.actions));
    return { scene: 'map', timer: this.timer(), data: { ...this.view(), me: player.id, costs } };
  }
}

export const nonsense: GameDefinition<undefined> = {
  id: 'nonsense',
  name: 'The Nonsense Epidemic',
  tagline: 'Giggles, moustaches, yodelling and dancing. Cure them all, together.',
  inspiredBy: 'Pandemic',
  min: 1,
  max: 4,
  minutes: 15,
  party: 'together',
  tags: ['kids', 'board'],
  intro: 'nonsenseIntro',
  create: (ctx) => new NonsenseGame(ctx),
};
