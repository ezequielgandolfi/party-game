import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player, Prepared } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { LEVELS, type Question } from './questions.ts';
import { AUDIENCE_POINTS, HELPS, PRIZES, SAFE_STEPS, type DisappointPhone, type DisappointSeat, type DisappointView, type Help, type HelpResult, type State } from './view.ts';

const LADDERS = 2;
/** The level of the question for each step. */
const STEPS = [0, 0, 1, 1, 2, 2, 3, 4];
const ASK_MS = 32_000;
const ANSWER_MS = 5500;
const SUSPENSE_MS = 900;
const FRIENDS = ['The toaster', 'My mother', 'A pigeon', 'The goose', 'A man on the bus', 'A goldfish', 'The postman', 'A dentist', 'The lift', 'My old teacher', 'A sleepy judge', 'The neighbour'];

/** What somebody keeps who falls from a step. */
export const safePrize = (climbed: number) => {
  const safe = Math.max(0, ...SAFE_STEPS.filter((s) => s <= climbed));
  return safe ? PRIZES[safe - 1] : 0;
};

/** Each help tells the truth about how little it is worth. */
export function helpWith(kind: Help, right: number, hidden: number[]): HelpResult {
  const wrong = shuffle([0, 1, 2, 3].filter((i) => i !== right && !hidden.includes(i)));
  if (kind === 'half') return { kind, struck: wrong.slice(0, 1) };
  if (kind === 'friend') {
    const sure = pick([40, 50, 60, 70, 80, 90]);
    return { kind, who: pick(FRIENDS), sure, option: Math.random() * 100 < sure ? right : wrong[0] };
  }
  const weights = [0, 1, 2, 3].map((i) => (hidden.includes(i) ? 0 : 4 + Math.random() * 22 + (i === right ? 14 : 0)));
  const bread = 12 + Math.random() * 30;
  const all = weights.reduce((a, b) => a + b, bread);
  const shares = weights.map((w) => Math.round((100 * w) / all));
  return { kind, shares, bread: 100 - shares.reduce((a, b) => a + b, 0) };
}

interface Seat {
  player: Player;
  state: State;
  climbed: number;
  choice?: number;
  leaves: boolean;
  helps: Set<Help>;
  results: HelpResult[];
  hidden: number[];
  best: number;
}

class DisappointGame extends TimedGame implements Game {
  private phase: 'intro' | 'quiz' | 'final' = 'intro';
  private stage: DisappointView['stage'] = 'start';
  private ladder = 0;
  private at = 0;
  private options: string[] = [];
  private seats: Seat[];
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, private questions: Question[][]) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'disappoint');
    this.seats = ctx.players.map((player) => ({ player, state: 'climbing', climbed: 0, leaves: false, helps: new Set(HELPS), results: [], hidden: [], best: 0 }));
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('disappointIntro');
    this.step.hold(() => {
      this.phase = 'quiz';
      this.ask();
    });
  }

  private get question() {
    return this.questions[this.ladder][this.at];
  }

  private get right() {
    return this.options.indexOf(this.question.right);
  }

  private climbers = () => this.seats.filter((s) => s.state === 'climbing');

  private ask() {
    this.stop();
    this.stage = 'ask';
    this.board.newRound();
    this.options = shuffle([this.question.right, ...this.question.wrong]);
    markUsed(`disappoint-${STEPS[this.at]}`, [this.question]);
    const wrong = [0, 1, 2, 3].filter((i) => i !== this.right);
    for (const s of this.seats) Object.assign(s, { choice: undefined, leaves: false, results: [], hidden: s.player.junior ? [pick(wrong)] : [] });
    this.ctx.music('tense');
    this.ctx.sfx('card');
    const reading = this.ctx.say({ text: this.question.id });
    const [first, ...others] = this.ctx.players;
    this.collectCalmly(ASK_MS + Math.min(reading, 6000), () => (others.length || this.isDone(first) ? this.reveal() : this.showFinal()));
  }

  private reveal() {
    this.stop();
    this.ctx.music('none');
    this.ctx.sfx('drumroll');
    this.step.after(SUSPENSE_MS, () => this.show());
  }

  private show() {
    this.stage = 'answer';
    const right = this.right;
    const climbing = this.climbers();
    const fell: Seat[] = [];
    const left: Seat[] = [];
    for (const s of this.seats) {
      if (s.state !== 'climbing') {
        if (s.choice === right) this.board.award(s.player, AUDIENCE_POINTS);
      } else if (s.leaves || s.choice === undefined) {
        s.state = 'stopped';
        left.push(s);
      } else if (s.choice === right) {
        s.climbed++;
        s.best = Math.max(s.best, s.climbed);
        if (s.climbed === PRIZES.length) s.state = 'top';
      } else {
        s.state = 'fallen';
        fell.push(s);
      }
    }
    const top = this.seats.filter((s) => s.state === 'top' && climbing.includes(s));
    const say = (line: LineKey, seats: Seat[]) => void this.ctx.say(line, ...seats.slice(0, 3).map((s) => nameOf(s.player)));
    this.ctx.sfx(fell.length ? 'fall' : top.length ? 'fanfare' : 'good');
    if (top.length) say('disappointTop', top);
    else if (fell.length && !this.climbers().length && climbing.length > 1) this.ctx.say('disappointAll');
    else if (fell.length) say('disappointWrong', fell);
    else if (left.length) say('disappointStop', left);
    else if (Math.random() < 0.75) this.ctx.say('disappointRight');
    this.step.after(Math.max(ANSWER_MS, this.ctx.talking() + 700), () => this.goOn());
    this.ctx.push();
  }

  private goOn() {
    if (this.climbers().length && ++this.at < PRIZES.length) this.ask();
    else this.endLadder();
  }

  private prizeOf(s: Seat) {
    if (s.state === 'fallen') return safePrize(s.climbed);
    return s.climbed ? PRIZES[s.climbed - 1] : 0;
  }

  private endLadder() {
    this.stop();
    this.stage = 'end';
    for (const s of this.seats) this.board.award(s.player, this.prizeOf(s));
    this.ctx.sfx('till');
    const last = this.ladder + 1 === LADDERS;
    if (!last) this.ctx.say('disappointSecond');
    this.step.after(Math.max(5000, this.ctx.talking() + 800), () => {
      if (last) this.showFinal();
      else {
        this.ladder++;
        this.at = 0;
        for (const s of this.seats) Object.assign(s, { state: 'climbing', climbed: 0 });
        this.ask();
      }
    });
    this.ctx.push();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'disappointWinner', loser: 'disappointLoser', record: 'disappointRecord', alone: 'disappointAloneEnd' },
      (p) => `climbed ${this.seatOf(p).best} of ${PRIZES.length} steps at best`);
  }

  private seatOf = (player: Player) => this.seats.find((s) => s.player === player)!;

  protected isDone(player: Player) {
    const s = this.seatOf(player);
    return s.leaves || s.choice !== undefined;
  }

  action(player: Player, action: string, value: unknown) {
    const s = this.seatOf(player);
    if (this.phase !== 'quiz' || this.stage !== 'ask' || !s || !this.collecting || this.isDone(player)) return;
    const climbing = s.state === 'climbing';
    if (action === 'answer' && Number.isInteger(value) && (value as number) in this.options && !s.hidden.includes(value as number)) {
      s.choice = value as number;
      this.submitted();
    } else if (action === 'stop' && climbing && s.climbed) {
      s.leaves = true;
      this.submitted();
    } else if (action === 'help' && climbing && s.helps.has(value as Help)) {
      s.helps.delete(value as Help);
      s.results.push(helpWith(value as Help, this.right, s.hidden));
      this.ctx.sfx('beep');
      if (!this.ctx.talking()) this.ctx.say('disappointHelp');
      this.ctx.push();
    }
  }

  autoplay(player: Player) {
    if (this.phase !== 'quiz' || this.stage !== 'ask' || Math.random() < 0.6) return;
    const s = this.seatOf(player);
    const free = [0, 1, 2, 3].filter((i) => !s.hidden.includes(i));
    if (Math.random() < 0.15) this.action(player, 'help', pick(HELPS));
    else if (s.climbed > 3 && Math.random() < 0.15) this.action(player, 'stop', undefined);
    else this.action(player, 'answer', Math.random() < 0.75 ? this.right : pick(free));
  }

  devActions(): DevAction[] {
    if (this.phase !== 'quiz') return [];
    return [
      { id: 'right', label: 'Knows the answer', player: true }, { id: 'everybody', label: 'Everybody knows' }, { id: 'high', label: 'To the last step' }, { id: 'last', label: 'Last ladder' }, { id: 'helps', label: 'Gets the helps back', player: true },
    ];
  }

  dev(action: string, player?: Player) {
    if (this.phase !== 'quiz' || this.stage !== 'ask') return;
    if (action === 'right' && player) this.action(player, 'answer', this.right);
    else if (action === 'everybody') for (const p of this.ctx.players) this.action(p, 'answer', this.right);
    else if (action === 'helps' && player) {
      this.seatOf(player).helps = new Set(HELPS);
      this.ctx.push();
    } else if (action === 'high' || action === 'last') {
      if (action === 'high') this.at = PRIZES.length - 1;
      else [this.ladder, this.at] = [LADDERS - 1, 0];
      for (const s of this.seats) Object.assign(s, { state: 'climbing', climbed: this.at });
      this.ask();
    }
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'quiz' && this.stage === 'end');
  }

  private view(s: Seat): DisappointSeat {
    return {
      id: s.player.id, score: this.board.of(s.player), state: s.state, step: s.climbed, prize: this.prizeOf(s), done: this.stage === 'ask' && this.isDone(s.player),
      helps: s.results.map((r) => r.kind), choice: this.stage === 'answer' ? s.choice : undefined,
    };
  }

  tvView(): SceneView<DisappointView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    return {
      scene: `quiz-${this.ladder}`, timer: this.timer(),
      data: {
        stage: this.stage, ladder: this.ladder, ladders: LADDERS, step: Math.min(this.at, PRIZES.length - 1), question: this.question?.id ?? '', options: this.options,
        right: this.stage === 'answer' ? this.right : undefined, seats: this.seats.map((s) => this.view(s)),
      },
    };
  }

  playerView(player: Player): SceneView<DisappointPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const s = this.seatOf(player);
    return {
      scene: 'quiz', timer: this.timer(),
      data: {
        stage: this.stage, ladder: this.ladder, step: this.at, options: this.options, hidden: s.hidden, right: this.stage === 'answer' ? this.right : undefined,
        state: s.state, prize: this.prizeOf(s), climbed: s.climbed, choice: s.leaves ? -1 : s.choice, helps: HELPS.filter((h) => s.helps.has(h)), results: s.results,
      },
    };
  }
}

export const disappoint: GameDefinition<Question[][]> = {
  id: 'disappoint',
  name: 'Who Wants to Disappoint Norbert?',
  tagline: 'Climb with easy questions, fall with hard ones. Help is available. It does not help.',
  inspiredBy: 'Who Wants to Be a Millionaire?',
  min: 1,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['quiz', 'risk', 'kids'],
  intro: 'disappointIntro',
  lines: LEVELS.flat().map((q) => q.id),
  prepare(): Prepared<Question[][]> {
    const picked = LEVELS.map((level, l) => pickUnused(`disappoint-${l}`, level, LADDERS * STEPS.filter((s) => s === l).length));
    const content = Array.from({ length: LADDERS }, () => STEPS.map((level) => picked[level].pop()!));
    return { content, lines: content.flat().map((q) => q.id) };
  },
  create: (ctx, content) => new DisappointGame(ctx, content),
};
