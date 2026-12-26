import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { ALL_RULES, newChats, newQueue, newRules, problemsOf, textOf, type Guest, type Rule } from './guests.ts';
import { CLEAN_POINTS, MOST_COMPLAINTS, MOST_TIP, NIGHTS, RIGHT_POINTS, TIP_MS, type DeskView } from './view.ts';

const CALM_MS = 8 * 60_000;
const RIGHT_MS = 1700;
const WRONG_MS = 4200;
const END_MS = 3500;
/** On the first night there are two rules, and then one more each night. */
const FIRST_RULES = 2;
const FIRST_DAY = Date.UTC(2031, 9, 1) / 86_400_000;

class DeskGame extends TimedGame implements Game {
  private phase: 'intro' | 'night' | 'final' = 'intro';
  private stage: DeskView['stage'] = 'rules';
  private night = -1;
  private firstDay = FIRST_DAY + Math.floor(Math.random() * 60);
  private chats = newChats();
  private queue: Guest[] = [];
  private at = 0;
  private since = 0;
  private answer?: { let: boolean; right: boolean; reason?: string; points: number };
  private complaints = 0;
  private clean = true;
  private seen = 0;
  private correct = 0;
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private allRules: Rule[]) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'desk');
  }

  private get me() {
    return this.ctx.players[0];
  }

  private get today() {
    return this.firstDay + this.night;
  }

  private get rules() {
    return this.allRules.slice(0, FIRST_RULES + this.night);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('deskIntro');
    this.step.hold(() => this.nextNight());
  }

  private nextNight() {
    this.phase = 'night';
    this.stage = 'rules';
    this.night++;
    this.at = 0;
    this.clean = true;
    this.answer = undefined;
    if (this.chats.length < NIGHTS[this.night]) this.chats = newChats();
    this.queue = newQueue(NIGHTS[this.night], this.rules, this.today, this.chats.splice(0, NIGHTS[this.night]));
    this.ctx.music('night');
    this.ctx.sfx('church');
    this.ctx.say('deskNight');
    for (const rule of this.night ? this.rules.slice(-1) : this.rules) this.ctx.say({ text: textOf(rule) });
    this.wait();
  }

  /** Nobody hurries the player. Without any answer for a very long time, the hotel closes. */
  private wait() {
    this.collect(CALM_MS, () => this.showFinal(), false, true);
  }

  private nextGuest() {
    this.stage = 'guest';
    this.answer = undefined;
    this.since = this.ctx.clock.now();
    this.ctx.sfx('ding');
    this.wait();
  }

  private judge(let_: boolean) {
    this.stop();
    this.stage = 'result';
    const [reason] = problemsOf(this.queue[this.at], this.rules, this.today);
    const right = let_ === !reason;
    const points = right ? RIGHT_POINTS + Math.ceil(MOST_TIP * (1 - this.late())) : 0;
    this.answer = { let: let_, right, reason, points };
    this.seen++;
    this.ctx.sfx('stamp');
    if (right) {
      this.correct++;
      this.board.award(this.me, points);
      if (Math.random() < 0.3 && !this.ctx.talking()) this.ctx.say(let_ ? 'deskWelcome' : 'deskCaught');
    } else {
      this.complaints++;
      this.clean = false;
      this.ctx.sfx('alarm');
      this.ctx.say(let_ ? 'deskLetIn' : 'deskSentAway');
    }
    this.step.after(right ? RIGHT_MS : Math.max(WRONG_MS, this.ctx.talking() + 300), () => this.after());
    this.ctx.push();
  }

  private after() {
    if (this.complaints >= MOST_COMPLAINTS) {
      this.close();
    } else if (++this.at < this.queue.length) this.nextGuest();
    else this.close();
  }

  /** The end of a night, or of the job. */
  private close() {
    const fired = this.complaints >= MOST_COMPLAINTS;
    this.stage = 'end';
    this.at = Math.min(this.at, this.queue.length - 1);
    if (this.clean) this.board.award(this.me, CLEAN_POINTS);
    this.ctx.sfx(fired ? 'trombone' : this.clean ? 'levelup' : 'rooster');
    const said = this.ctx.say(fired ? 'deskFired' : this.clean ? 'deskClean' : 'deskMorning');
    this.step.after(Math.max(END_MS, said + 400), () => (fired || this.night + 1 >= NIGHTS.length ? this.showFinal() : this.nextNight()));
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'deskRecord', loser: 'deskAloneEnd', record: 'deskRecord', alone: 'deskAloneEnd' },
      () => `judged ${this.correct} of ${this.seen} guests correctly`);
  }

  protected isDone() {
    return false;
  }

  private late() {
    return Math.min(1, (this.ctx.clock.now() - this.since) / TIP_MS);
  }

  action(_player: Player, action: string, value: unknown) {
    if (this.phase !== 'night') return;
    if (action === 'open' && this.stage === 'rules') this.nextGuest();
    else if (action === 'stamp' && this.stage === 'guest' && typeof value === 'boolean') this.judge(value);
  }

  autoplay(player: Player) {
    if (Math.random() < 0.6) return;
    if (this.stage === 'rules') this.action(player, 'open', undefined);
    else if (this.stage === 'guest') this.action(player, 'stamp', !problemsOf(this.queue[this.at], this.rules, this.today).length === Math.random() < 0.95);
  }

  devActions(): DevAction[] {
    if (this.phase !== 'night' || this.stage !== 'guest') return [];
    return [{ id: 'night', label: 'Next night' }, { id: 'last', label: 'Last night' }, { id: 'fired', label: 'One more mistake and out' }, { id: 'end', label: 'End the game' }];
  }

  dev(action: string) {
    if (this.phase !== 'night') return;
    if (action === 'last') this.night = NIGHTS.length - 2;
    if (action === 'night' && this.night + 1 >= NIGHTS.length) return;
    if (action === 'night' || action === 'last') this.nextNight();
    else if (action === 'end') this.showFinal();
    else if (action === 'fired') {
      this.complaints = MOST_COMPLAINTS - 1;
      this.ctx.push();
    }
  }

  canSkip() {
    return this.phase === 'intro';
  }

  private view(): DeskView {
    return {
      stage: this.stage, night: this.night, today: this.today, rules: this.rules.map(textOf), number: this.at + 1, count: this.queue.length,
      guest: this.stage === 'guest' || this.stage === 'result' ? this.queue[this.at] : undefined, late: this.stage === 'guest' ? this.late() : 1,
      points: 0, ...this.answer, score: this.board.of(this.me), complaints: this.complaints,
    };
  }

  tvView(): SceneView<DeskView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return { scene: `night-${this.night}`, data: this.view() };
  }

  playerView(player: Player): SceneView<DeskView | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    return { scene: `night-${this.night}`, data: this.view() };
  }
}

export const desk: GameDefinition<Rule[]> = {
  id: 'desk',
  name: 'The Front Desk',
  tagline: 'Check the papers of monsters. Not all of them may sleep here.',
  inspiredBy: 'Papers, Please',
  min: 1,
  max: 1,
  minutes: 10,
  party: 'solo',
  tags: ['kids', 'dark'],
  intro: 'deskIntro',
  lines: ALL_RULES.map(textOf),
  prepare() {
    const rules = newRules(NIGHTS.length + FIRST_RULES - 1 - 3);
    return { content: rules, lines: rules.map(textOf) };
  },
  create: (ctx, rules) => new DeskGame(ctx, rules),
};
