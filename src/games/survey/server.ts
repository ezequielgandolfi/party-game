import type { LineKey } from '../../narration/lines.ts';
import type { Game, GameContext, GameDefinition, Player, Prepared } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { Podium } from '../../server/podium.ts';
import { pick, shuffle } from '../../server/random.ts';
import { typed } from '../../server/text.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { PodiumPhone, PodiumTv } from '../common/view.ts';
import { findMatch } from './match.ts';
import { SURVEYS } from './surveys.ts';
import { FAMILIES, GOAL, label, MAX_ANSWER, NOWHERE, STRIKES, SUDDEN_TIMES, TIMES, type Answer, type GuessPhone, type HostPhone, type Reason, type SetupPhone, type SetupView, type Side, type Stage, type Survey, type SurveyView, type Wish } from './view.ts';

const SETUP_MS = 30_000;
const READY_MS = 1500;
const BUTTON_MS = 20_000;
const ANSWER_MS = 22_000;
const STEAL_MS = 35_000;
const JUNIOR_MS = 10_000;
/** The host may think without a clock, but not forever. */
const HOST_MS = 180_000;
const CHOOSE_MS = 15_000;
const SUSPENSE_MS = 1100;
const SHOW_MS = 1700;
const RESULT_MS = 7000;
/** After this many pairs without a right answer, nobody gets the question. */
const MAX_PAIRS = 3;
/** How much the numbers differ from the real ones, so that knowing them by heart doesn't help. */
const VARIATION = 0.12;

const other = (side: Side): Side => (side ? 0 : 1);
const SIDES: Side[] = [0, 1];

/** The numbers of a survey, a bit different every time, but in the same order and never more than 100 people. */
export function vary(answers: Answer[]): Answer[] {
  const sorted = [...answers].sort((a, b) => b.count - a.count);
  let most = Infinity;
  const counts = sorted.map(({ count }) => (most = Math.min(most, count * (1 - VARIATION + 2 * VARIATION * Math.random()))));
  const scale = Math.min(1, 100 / counts.reduce((sum, c) => sum + c, 0));
  return sorted.map((answer, i) => ({ ...answer, count: Math.max(1, Math.floor(counts[i] * scale)) }));
}

interface Said {
  by: Player;
  text?: string;
  right?: boolean;
  late?: boolean;
}

class SurveyGame extends TurnGame implements Game {
  private phase: 'intro' | 'setup' | 'play' | 'final' = 'intro';
  private stage: Stage = 'ready';
  private wishes = new Map<Player, Wish>();
  private host?: Player;
  private families: [Player[], Player[]] = [[], []];
  private scores: [number, number] = [0, 0];
  private found = new Map<Player, number>();

  private round = 0;
  private question = '';
  private rows: (Answer & { by?: Player; open: boolean })[] = [];
  /** The rows in the order that the host sees, which says nothing about the numbers. */
  private sorted: number[] = [];
  /** Not multiplied yet. */
  private bank = 0;
  private strikes = 0;
  private control?: Side;
  private won?: Side;
  /** The place of whoever answered last, in the family that plays. */
  private last = 0;

  private duel: Player[] = [];
  private pair = 0;
  private tries = 0;
  /** Whoever pressed the button first. */
  private first: Side = 0;
  private best?: { side: Side; row: number; by: Player };

  private reason: Reason = 'duel';
  private speaker?: Player;
  private turn = 0;
  private said?: Said;
  private hint?: string;
  private podium?: Podium;

  constructor(ctx: GameContext, private surveys: Survey[]) {
    super(ctx);
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('surveyIntro');
    this.step.hold(() => {
      if (this.ctx.players.length > 2) this.askForFamilies();
      else {
        this.makeFamilies();
        this.newRound();
      }
    });
  }

  private askForFamilies() {
    this.phase = 'setup';
    this.ctx.say('surveySetup');
    this.collect(SETUP_MS + this.ctx.talking(), () => {
      this.stop();
      this.makeFamilies();
      this.ctx.say(this.host ? 'surveyHostIs' : 'surveyNoHost', ...(this.host ? [nameOf(this.host)] : []));
      this.newRound();
    });
  }

  /** Everybody gets what they want, as long as there is one host and the families have the same size, or almost. */
  private makeFamilies() {
    // Virtual players come last, so real ones get their wish first.
    const players = shuffle(this.ctx.players).sort((a, b) => Number(!!a.virtual) - Number(!!b.virtual));
    this.host = players.find((p) => this.wishes.get(p) === 'host');
    const families: [Player[], Player[]] = [players.filter((p) => this.wishes.get(p) === 0), players.filter((p) => this.wishes.get(p) === 1)];
    const smaller = () => (families[0].length <= families[1].length ? 0 : 1);
    for (const p of players) if (p !== this.host && !families.some((f) => f.includes(p))) families[smaller()].push(p);
    while (Math.abs(families[0].length - families[1].length) > 1) families[smaller()].push(families[other(smaller())].pop()!);
    this.families = families;
  }

  private get sudden() {
    return this.round >= TIMES.length;
  }

  private get times() {
    return TIMES[this.round] ?? SUDDEN_TIMES;
  }

  private get hidden() {
    return this.rows.filter((r) => !r.open);
  }

  private sideOf = (player: Player): Side => (this.families[1].includes(player) ? 1 : 0);

  /** Somebody whose phone is gone is left out, unless there is nobody else. */
  private member(side: Side, at: number) {
    const family = this.families[side];
    const present = family.filter((p) => p.connected);
    for (let i = 0; i < family.length; i++) {
      const player = family[(at + i) % family.length];
      if (player.connected || !present.length) return player;
    }
    return family[0];
  }

  private newRound() {
    this.stop();
    this.phase = 'play';
    const survey = this.surveys[this.round];
    markUsed('survey', [survey]);
    this.question = survey.question;
    const rows = vary(survey.answers).map((a) => ({ ...a, open: false }));
    this.rows = this.sudden ? rows.slice(0, 1) : rows;
    this.sorted = this.rows.map((_, i) => i).sort((a, b) => this.rows[a].text.localeCompare(this.rows[b].text));
    this.bank = this.strikes = this.pair = this.tries = 0;
    this.control = this.won = this.best = this.said = this.speaker = undefined;
    this.reason = 'duel';
    this.stage = 'ready';
    this.duel = SIDES.map((side) => this.member(side, this.round));
    this.ctx.music('none');
    const special: LineKey | undefined = this.sudden ? 'surveySudden' : this.times === 3 ? 'surveyTriple' : this.times === 2 ? 'surveyDouble' : undefined;
    if (special) this.ctx.say(special);
    this.ctx.say('surveyDuel', ...this.duel.map(nameOf));
    for (const p of this.duel) this.ctx.buzz(p, 200);
    this.ctx.push();
    this.step.after(Math.max(READY_MS, this.ctx.talking() + 300), () => this.openButtons());
  }

  private openButtons() {
    this.stage = 'button';
    this.ctx.music('think');
    this.ctx.say({ text: this.question });
    this.collect(BUTTON_MS + this.ctx.talking(), () => this.pressed(pick(this.duel)), false);
  }

  private pressed(player: Player) {
    this.stop();
    this.first = this.sideOf(player);
    this.ctx.sfx('beep');
    this.ask(player, 'duel');
  }

  private ask(player: Player, reason: Reason) {
    this.reason = reason;
    this.stage = 'answer';
    this.speaker = player;
    this.said = undefined;
    this.turn++;
    this.hint = player.junior ? label(pick(this.hidden).text).replace(/(?<=[a-z0-9].*)[a-z0-9]/gi, '_') : undefined;
    this.waitFor(player, (reason === 'steal' ? STEAL_MS : ANSWER_MS) + (player.junior ? JUNIOR_MS : 0), () => {
      this.said = { by: player, late: true };
      this.show(NOWHERE);
    });
  }

  private guessRow = (text: string) => {
    const row = findMatch(text, this.rows);
    return row >= 0 && !this.rows[row].open ? row : NOWHERE;
  };

  private answer(player: Player, text: string) {
    if (!text) return;
    const row = this.rows[findMatch(text, this.rows)];
    if (row?.open) this.ctx.reject(player, `${label(row.text)} is already on the board`);
    else {
      this.stop();
      this.said = { by: player, text };
      this.ctx.sfx('submit');
      if (!this.host?.connected) {
        this.suspense(this.guessRow(text));
        return;
      }
      this.stage = 'check';
      this.waitFor(this.host, HOST_MS, () => this.suspense(this.guessRow(text)), true);
    }
  }

  private suspense(row: number) {
    this.stop();
    this.stage = 'check';
    this.said ??= { by: this.speaker! };
    this.ctx.sfx('drumroll');
    this.ctx.push();
    this.step.after(Math.max(SUSPENSE_MS, this.ctx.talking()), () => this.show(row));
  }

  private show(at: number) {
    this.stop();
    this.stage = 'shown';
    const said = this.said!;
    const row = this.rows[at];
    said.right = !!row;
    if (row) {
      row.open = true;
      row.by = said.by;
      if (this.reason !== 'steal') this.bank += row.count;
      this.found.set(said.by, (this.found.get(said.by) ?? 0) + 1);
      this.ctx.sfx(at ? 'ding' : 'truth');
      if (!at && this.reason !== 'steal') this.ctx.say('surveyTop', nameOf(said.by));
      else if (this.reason === 'play' && !this.ctx.talking() && Math.random() < 0.35) this.ctx.say('surveyGood');
    } else {
      if (this.reason === 'play') this.strikes++;
      this.ctx.sfx('damage');
      if (this.reason !== 'steal' && this.strikes < STRIKES && !this.ctx.talking() && Math.random() < 0.4) this.ctx.say(said.late ? 'surveySlow' : 'surveyWrong');
    }
    this.ctx.push();
    this.step.after(Math.max(SHOW_MS, this.ctx.talking()), () => {
      if (this.reason === 'duel') this.goOnDuel(said.by, at);
      else if (this.reason === 'steal') this.endRound(said.right ? other(this.control!) : this.control!, said.right ? 'surveyStolen' : 'surveyKept');
      else this.goOnPlaying();
    });
  }

  /** Only the best answer wins at once. Otherwise the other family may find a better one. */
  private goOnDuel(by: Player, row: number) {
    const side = this.sideOf(by);
    if (row !== NOWHERE && (!this.best || row < this.best.row)) this.best = { side, row, by };
    if (this.best?.row === 0 || (++this.tries % 2 === 0 && this.best)) {
      if (this.sudden) this.endRound(this.best!.side, 'surveySuddenWon');
      else this.letChoose(this.best!.by);
    } else if (this.tries % 2) this.ask(this.duel[other(side)], 'duel');
    else if (++this.pair < MAX_PAIRS) {
      this.duel = SIDES.map((s) => this.member(s, this.round + this.pair));
      this.ask(this.duel[this.first], 'duel');
    } else this.endRound(undefined, 'surveyNobody');
  }

  private letChoose(player: Player) {
    this.stage = 'choose';
    this.speaker = player;
    this.ctx.say('surveyChoose', nameOf(player));
    this.waitFor(player, CHOOSE_MS, () => this.choose(player, true));
  }

  private choose(player: Player, play: boolean) {
    this.stop();
    const side = this.sideOf(player);
    this.control = play ? side : other(side);
    this.ctx.sfx('stamp');
    this.ctx.say(play ? 'surveyPlay' : 'surveyPass');
    this.last = this.families[this.control].indexOf(this.duel[this.control]);
    this.goOnPlaying();
  }

  private goOnPlaying() {
    const side = this.control!;
    if (!this.hidden.length) this.endRound(side, 'surveyCleared');
    else if (this.strikes < STRIKES) {
      const player = this.member(side, this.last + 1);
      this.last = this.families[side].indexOf(player);
      this.ask(player, 'play');
    } else {
      const thief = this.member(other(side), this.families[other(side)].indexOf(this.duel[other(side)]));
      this.ctx.say('surveySteal', nameOf(thief));
      this.ask(thief, 'steal');
    }
  }

  private endRound(side: Side | undefined, line: LineKey) {
    this.stop();
    this.stage = 'result';
    this.won = side;
    if (side !== undefined) this.scores[side] += this.bank * this.times;
    for (const row of this.rows) row.open = true;
    this.speaker = undefined;
    this.ctx.music('none');
    this.ctx.sfx(side === undefined ? 'trombone' : 'applause');
    this.ctx.say(line);
    this.ctx.push();
    this.step.after(Math.max(RESULT_MS, this.ctx.talking() + 800), () => {
      const over = this.sudden || Math.max(...this.scores) >= GOAL;
      this.round++;
      if (over) this.showFinal();
      else this.newRound();
    });
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    const [a, b] = this.scores;
    const best: Side = a >= b ? 0 : 1;
    const by = (side: Side) => [...this.families[side]].sort((p, q) => (this.found.get(q) ?? 0) - (this.found.get(p) ?? 0));
    const places = [best, other(best)].flatMap((side) => by(side).map((player) => ({ player, place: side === best || a === b ? 1 : 2, note: FAMILIES[side] })));
    this.podium = new Podium(places, a === b ? `Both have ${a} points` : `${Math.max(a, b)} to ${Math.min(a, b)}`);
    this.podium.start(this.ctx, this.step, 'surveyWinner', 'surveyLoser');
  }

  protected isDone(player: Player) {
    if (this.phase === 'setup') return this.wishes.has(player);
    if (this.stage === 'button') return !this.duel.includes(player);
    return super.isDone(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (!this.collecting) return;
    if (this.phase === 'setup') {
      if (action !== 'join' || (value !== 0 && value !== 1 && value !== 'host')) return;
      this.wishes.set(player, value);
      this.submitted();
    } else if (this.phase !== 'play') return;
    else if (player === this.host) this.decide(action, value);
    else if (this.stage === 'button') {
      if (action === 'press' && this.duel.includes(player)) this.pressed(player);
    } else if (!this.mayAct(player)) return;
    else if (this.stage === 'answer' && action === 'answer') this.answer(player, typed(value, MAX_ANSWER));
    else if (this.stage === 'choose' && action === 'choose' && typeof value === 'boolean') this.choose(player, value);
  }

  /** The host can also decide about an answer that somebody said out loud, without waiting for the text. */
  private decide(action: string, value: unknown) {
    const { turn, id, stop } = (value ?? {}) as { turn?: unknown; id?: unknown; stop?: unknown };
    if (turn !== this.turn) return;
    if (action === 'clock' && this.timer()) {
      if (stop === this.paused) return;
      if (stop) this.pauseClock();
      else this.resumeClock();
      this.ctx.sfx('beep');
      this.ctx.push();
    }
    if (action !== 'match' || (this.stage !== 'answer' && this.stage !== 'check')) return;
    const row = id === NOWHERE ? NOWHERE : this.sorted[Number(id)];
    if (row !== undefined && !this.rows[row]?.open) this.suspense(row);
  }

  /** Without the host, nobody could start the clock again. */
  presence(player: Player) {
    if (player === this.host && !player.connected && this.paused) {
      this.resumeClock();
      this.ctx.push();
    }
    super.presence(player);
  }

  autoplay(player: Player) {
    if (!this.collecting || Math.random() < 0.6) return;
    if (this.phase === 'setup') {
      if (!this.isDone(player)) this.action(player, 'join', Math.random() < 0.15 ? 'host' : pick(SIDES));
    } else if (this.phase !== 'play') return;
    else if (player === this.host) {
      const { stage, suggestion, turn } = this.hostView();
      if (stage === 'check') this.action(player, 'match', { turn, id: suggestion });
    } else if (this.stage === 'button') this.action(player, 'press', undefined);
    else if (this.stage === 'choose') this.action(player, 'choose', Math.random() < 0.7);
    else {
      const wrong = ['a potato', 'my uncle', 'nothing', 'the moon', 'a very old accordion', 'Tuesday', 'eleven', 'soup', 'my neighbour', 'a small hat'];
      this.action(player, 'answer', Math.random() < 0.55 ? pick(this.hidden).text : pick(wrong));
    }
  }

  devActions(): DevAction[] {
    if (this.phase !== 'play' || this.stage === 'result') return [];
    return [
      ...(this.stage === 'answer' && this.reason === 'play' ? [{ id: 'strikes', label: 'Three wrong answers' }] : []),
      { id: 'clear', label: 'Find all the answers' },
      ...(this.sudden ? [] : [{ id: 'sudden', label: 'Go to sudden death' }]),
    ];
  }

  dev(action: string) {
    if (this.phase !== 'play' || this.stage === 'result') return;
    if (action === 'strikes' && this.stage === 'answer' && this.reason === 'play') {
      this.stop();
      this.strikes = STRIKES;
      this.goOnPlaying();
    } else if (action === 'clear') {
      this.bank = this.rows.reduce((sum, r) => sum + r.count, 0);
      this.endRound(this.control ?? 0, 'surveyCleared');
    } else if (action === 'sudden') {
      this.round = TIMES.length;
      this.newRound();
    }
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'play' && this.stage === 'result');
  }

  private get shownQuestion() {
    return this.stage === 'ready' ? undefined : this.question;
  }

  tvView(): SceneView<SurveyView | SetupView | PodiumTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.podium!.tv() };
    if (this.phase === 'setup') return { scene: 'setup', timer: this.timer(), data: { wishes: [...this.wishes].map(([p, wish]) => ({ id: p.id, wish })) } };
    return {
      scene: `play-${this.round}`, timer: this.timer(),
      data: {
        stage: this.stage, reason: this.reason, round: this.round + 1, times: this.times, sudden: this.sudden, question: this.shownQuestion,
        rows: this.rows.map((r) => (r.open ? { text: label(r.text), count: r.count, by: r.by?.id } : {})),
        families: SIDES.map((side) => ({ score: this.scores[side], members: this.families[side].map((p) => p.id) })),
        duel: this.duel.map((p) => p.id), speaker: this.speaker?.id,
        said: this.said && { id: this.said.by.id, text: this.said.text, right: this.said.right, late: this.said.late },
        control: this.control, strikes: this.strikes, bank: this.bank * this.times, won: this.won, host: this.host?.id,
        deciding: this.stage === 'check' && this.collecting,
      },
    };
  }

  private hostView(): HostPhone {
    const current = this.stage === 'check' ? this.said?.text : undefined;
    return {
      role: 'host', stage: this.stage, question: this.shownQuestion, turn: this.turn, speaker: this.speaker?.id, current,
      options: this.sorted.flatMap((row, id) => (this.rows[row].open ? [] : [{ id, text: label(this.rows[row].text) }])),
      suggestion: current === undefined ? NOWHERE : this.sorted.indexOf(this.guessRow(current)),
      open: this.collecting && (this.stage === 'answer' || this.stage === 'check'),
      clock: !this.timer() ? undefined : this.paused ? 'stopped' : 'running',
    };
  }

  playerView(player: Player): SceneView<GuessPhone | HostPhone | SetupPhone | PodiumPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'setup') return { scene: 'setup', timer: this.timer(), data: { wish: this.wishes.get(player) } };
    const isHost = player === this.host;
    if (this.phase === 'final') return isHost ? { scene: 'thanks', data: {} } : { scene: 'final', data: this.podium!.phone(player) };
    const asked = this.mayAct(player);
    const scene = `play-${this.round}`;
    if (isHost) return { scene, timer: this.timer(), data: this.hostView() };
    const family = this.sideOf(player);
    const duel = this.duel.includes(player);
    return {
      scene, timer: asked || (duel && this.stage === 'button') ? this.timer() : undefined,
      data: {
        role: 'guess', stage: this.stage, reason: this.reason, question: this.shownQuestion, family, score: this.scores[family], duel, asked, turn: this.turn,
        speaker: this.speaker?.id, speakerFamily: this.speaker && this.sideOf(this.speaker), hasHost: !!this.host?.connected,
        hint: asked && this.stage === 'answer' ? this.hint : undefined, won: this.won,
      },
    };
  }
}

export const survey: GameDefinition<Survey[]> = {
  id: 'survey',
  name: 'Ask Anybody',
  tagline: 'Two families, two red buttons, and a hundred opinions.',
  inspiredBy: 'Family Feud',
  min: 2,
  max: 10,
  minutes: 10,
  party: 'teams',
  tags: ['kids', 'words'],
  intro: 'surveyIntro',
  lines: SURVEYS.map((s) => s.question),
  prepare(): Prepared<Survey[]> {
    const content = pickUnused('survey', SURVEYS, TIMES.length + 1);
    return { content, lines: content.map((s) => s.question) };
  },
  create: (ctx, surveys) => new SurveyGame(ctx, surveys),
};
