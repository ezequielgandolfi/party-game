import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { clueText, newPuzzle, type Puzzle } from './puzzle.ts';
import { CASES, CHANCES, CULPRIT_POINTS, HINT_POINTS, NO, NOTE_POINTS, SUSPECTS, YES, type CakeCase } from './view.ts';

/** There is no clock, but a detective who does nothing for this long has gone home. */
const IDLE_MS = 15 * 60_000;
const CLOSED_MS = 25_000;

const itWas = (suspect: number) => `It was ${SUSPECTS[suspect]}.`;

class CakeGame extends TimedGame implements Game {
  private phase: 'intro' | 'case' | 'final' = 'intro';
  private round = 0;
  private puzzle!: Puzzle;
  private clues: CakeCase['clues'] = [];
  private notes: number[][][] = [];
  private innocent: number[] = [];
  private hints = 0;
  private result?: CakeCase['result'];
  private caught = 0;
  private met: number[] = [];
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'cake');
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('cakeIntro');
    this.step.hold(() => this.nextCase());
  }

  private nextCase() {
    this.phase = 'case';
    const { suspects, kinds } = CASES[this.round++];
    this.puzzle = newPuzzle(suspects, kinds, this.met);
    this.met = [...this.met.filter((s) => !this.puzzle.suspects.includes(s)), ...this.puzzle.suspects];
    this.clues = this.puzzle.clues.map((c) => ({ text: clueText(c, this.puzzle), used: false }));
    this.notes = this.puzzle.solution.map((row) => row.map(() => row.map(() => 0)));
    this.innocent = [];
    this.hints = 0;
    this.result = undefined;
    this.board.newRound();
    this.ctx.music('noir');
    this.ctx.sfx('whoosh');
    this.ctx.say(this.round === CASES.length ? 'cakeLast' : 'cakeCase');
    this.wait();
  }

  private wait() {
    this.collect(IDLE_MS, () => this.showFinal(), false, true);
  }

  protected isDone() {
    return false;
  }

  private get playing() {
    return this.phase === 'case' && !this.result;
  }

  private close(caught: boolean) {
    this.stop();
    const { suspects, culprit, solution } = this.puzzle;
    let points = caught ? CULPRIT_POINTS / (this.innocent.length + 1) : 0;
    this.notes.forEach((kind, k) => kind.forEach((row, s) => row.forEach((mark, v) => {
      if (mark === YES) points += solution[k][s] === v ? NOTE_POINTS : -NOTE_POINTS;
    })));
    points = Math.max(0, points - this.hints * HINT_POINTS);
    if (caught) this.caught++;
    this.result = { culprit, caught, points, solution };
    this.board.award(this.ctx.players[0], points);
    this.ctx.music('none');
    this.ctx.sfx(caught ? 'levelup' : 'trombone');
    this.ctx.say({ text: itWas(suspects[culprit]) });
    const talk = this.ctx.say(caught ? 'cakeCaught' : 'cakeEscaped');
    this.step.after(Math.max(CLOSED_MS, talk + 3000), () => this.moveOn());
    this.ctx.push();
  }

  private moveOn() {
    if (this.round >= CASES.length) this.showFinal();
    else this.nextCase();
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'cakeRecord', loser: 'cakeAloneEnd', record: 'cakeRecord', alone: 'cakeAloneEnd' }, () => `caught ${this.caught} of ${CASES.length} cake thieves`);
  }

  action(_player: Player, action: string, value: unknown) {
    if (action === 'next' && this.phase === 'case' && this.result) return this.moveOn();
    if (!this.playing) return;
    if (action === 'note' && Array.isArray(value)) this.note(value);
    else if (action === 'clue' && this.clues[value as number]) this.clues[value as number].used = !this.clues[value as number].used;
    else if (action === 'hint') this.hint();
    else if (action === 'accuse' && value as number in this.puzzle.suspects && !this.innocent.includes(value as number)) return this.accuse(value as number);
    else return;
    this.wait();
  }

  private note([kind, suspect, value, mark]: number[]) {
    const row = this.notes[kind]?.[suspect];
    if (row?.[value] === undefined || ![0, YES, NO].includes(mark)) return;
    if (mark === YES) this.tick(kind, suspect, value);
    else row[value] = mark;
    this.ctx.sfx(mark === YES ? 'pencil' : 'click');
  }

  /** Only one tick fits in each row and column. */
  private tick(kind: number, suspect: number, value: number) {
    const rows = this.notes[kind];
    rows.forEach((row, s) => row.forEach((mark, v) => mark === YES && (s === suspect || v === value) && (row[v] = 0)));
    rows[suspect][value] = YES;
  }

  private hint() {
    const fact = this.puzzle.proof.find((p) => this.notes[p.kind][p.suspect][p.value] !== YES);
    if (!fact) return;
    this.hints++;
    this.tick(fact.kind, fact.suspect, fact.value);
    this.ctx.sfx('ding');
    if (!this.ctx.talking()) this.ctx.say('cakeHint');
  }

  private accuse(suspect: number) {
    if (suspect === this.puzzle.culprit) return this.close(true);
    this.innocent.push(suspect);
    if (this.innocent.length >= CHANCES) return this.close(false);
    this.ctx.sfx('damage');
    this.ctx.say('cakeWrong');
    this.wait();
  }

  autoplay(player: Player) {
    if (this.phase !== 'case' || Math.random() < 0.4) return;
    if (this.result) return void (Math.random() < 0.2 && this.action(player, 'next', undefined));
    const fact = this.puzzle.proof.find((p) => this.notes[p.kind][p.suspect][p.value] !== YES);
    if (fact) this.action(player, 'note', [fact.kind, fact.suspect, fact.value, YES]);
    else this.action(player, 'accuse', Math.random() < 0.8 ? this.puzzle.culprit : Math.floor(Math.random() * this.puzzle.suspects.length));
  }

  devActions(): DevAction[] {
    if (!this.playing) return [];
    return [
      { id: 'notes', label: 'Right notes' }, { id: 'caught', label: 'Name the culprit' }, { id: 'wrong', label: 'Name somebody innocent' }, { id: 'last', label: 'Last case' }, { id: 'end', label: 'End the game' },
    ];
  }

  dev(action: string) {
    if (!this.playing) return;
    const { culprit, suspects, proof } = this.puzzle;
    if (action === 'notes') {
      proof.forEach((p) => this.tick(p.kind, p.suspect, p.value));
      this.ctx.push();
    } else if (action === 'caught') this.accuse(culprit);
    else if (action === 'wrong') this.accuse(suspects.findIndex((_, i) => i !== culprit && !this.innocent.includes(i)));
    else if (action === 'last') {
      this.round = CASES.length - 1;
      this.nextCase();
    } else if (action === 'end') this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'case' && !!this.result);
  }

  private view(player: Player): SceneView<CakeCase | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    const { suspects, values, evidence } = this.puzzle;
    const { round, clues, notes, innocent, result, hints } = this;
    return { scene: `case-${round}`, data: { round, suspects, values, evidence, clues, notes, innocent, result, hints, score: this.board.of(player) } };
  }

  tvView(): SceneView<CakeCase | FinalTv | object> {
    return this.phase === 'final' ? { scene: 'final', data: this.ending.tv() } : this.view(this.ctx.players[0]);
  }

  playerView(player: Player): SceneView<CakeCase | FinalPhone | object> {
    return this.phase === 'final' ? { scene: 'final', data: this.ending.phone(player) } : this.view(player);
  }
}

export const cake: GameDefinition<undefined> = {
  id: 'cake',
  name: 'Who Ate the Cake?',
  tagline: 'Five cakes, five thieves, and one detective who can think.',
  inspiredBy: 'logic grid puzzles',
  min: 1,
  max: 1,
  minutes: 20,
  party: 'solo',
  tags: ['kids'],
  intro: 'cakeIntro',
  lines: SUSPECTS.map((_, i) => itWas(i)),
  create: (ctx) => new CakeGame(ctx),
};
