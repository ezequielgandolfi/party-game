import type { LineKey } from '../../narration/lines.ts';
import { Ending } from '../../server/ending.ts';
import type { Game, GameContext, GameDefinition, Player, Prepared } from '../../server/game.ts';
import { nameOf } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { typed } from '../../server/text.ts';
import { TurnGame } from '../../server/turns.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { sameAnswer } from '../brain/match.ts';
import type { FinalPhone, FinalTv } from '../common/view.ts';
import { problemWith } from './check.ts';
import { MAX_CLUE, MAX_GUESS, VALUES, type Stage, type WordPhone, type WordView } from './view.ts';
import { EASY, HARDER } from './words.ts';

const CLUE_MS = 40_000;
const GUESS_MS = 30_000;
const SHOW_MS = 3500;
const RESULT_MS = 6500;
/** From this many players on, two of them give clues in turn, so that fewer people wait. */
const PAIR_FROM = 6;
const MAX_ROUNDS = 10;

const spoken = (word: string) => `The word was ${word}.`;
/** Everybody gives clues equally often. */
export const roundsFor = (players: number) => (players < 5 ? 2 * players : players > 7 && players % 2 === 0 ? players / 2 : players);

type Words = { id: string }[];
interface Content {
  /** Two words for each round: the second one is for whoever doesn't like the first. */
  easy: Words;
  mixed: Words;
}

interface Clue {
  text?: string;
  guesses: Map<Player, string>;
  right: Player[];
}

class WordGame extends TurnGame implements Game {
  private phase: 'intro' | 'word' | 'final' = 'intro';
  private stage: Stage = 'clue';
  private round = 0;
  private rounds: number;
  private words: Words;
  private secret = '';
  private swapped = false;
  private clues: Clue[] = [];
  private solved = new Set<Player>();
  private found = new Map<Player, number>();
  private board: Scoreboard;
  private ending: Ending;

  constructor(ctx: GameContext, content: Content) {
    super(ctx);
    this.board = new Scoreboard(ctx.players);
    this.ending = new Ending(ctx, this.board, 'oneword');
    this.rounds = roundsFor(ctx.players.length);
    this.words = ctx.players.some((p) => p.junior) ? content.easy : content.mixed;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('onewordIntro');
    this.step.hold(() => {
      this.phase = 'word';
      this.newWord();
    });
  }

  private get givers(): Player[] {
    const { players } = this.ctx;
    if (players.length < PAIR_FROM) return [players[this.round % players.length]];
    const first = players.length > 7 && players.length % 2 === 0 ? 2 * this.round : this.round;
    return [players[first % players.length], players[(first + 1) % players.length]];
  }

  private get guessers() {
    return this.ctx.players.filter((p) => !this.givers.includes(p));
  }

  private get speaker() {
    return this.givers[Math.max(0, this.clues.length - (this.stage === 'clue' ? 0 : 1)) % this.givers.length];
  }

  private newWord() {
    this.stop();
    this.secret = this.words[2 * this.round].id;
    markUsed('oneword', this.words.slice(2 * this.round, 2 * this.round + 1));
    this.swapped = false;
    this.clues = [];
    this.solved.clear();
    this.board.newRound();
    this.ctx.music('think');
    this.ctx.say('onewordGive', ...this.givers.map(nameOf));
    this.askClue();
  }

  private askClue() {
    this.stage = 'clue';
    this.waitFor(this.speaker, CLUE_MS, () => {
      if (!this.ctx.talking()) this.ctx.say('onewordSlow');
      this.heard(undefined);
    });
  }

  private heard(text: string | undefined) {
    this.stop();
    this.clues.push({ text, guesses: new Map(), right: [] });
    if (!text) {
      this.goOn();
      return;
    }
    this.stage = 'guess';
    this.ctx.sfx('ding');
    this.collect(GUESS_MS, () => this.show());
    for (const p of this.guessers) if (!this.solved.has(p)) this.ctx.buzz(p, 120);
  }

  private get clue() {
    return this.clues[this.clues.length - 1];
  }

  private show() {
    this.stop();
    this.stage = 'show';
    const { right } = this.clue;
    const value = VALUES[this.clues.length - 1];
    for (const p of right) {
      this.solved.add(p);
      this.found.set(p, (this.found.get(p) ?? 0) + 1);
      this.board.award(p, value);
      for (const giver of this.givers) this.board.award(giver, value / 2);
    }
    this.ctx.sfx(right.length ? 'good' : 'trombone');
    const last = this.isOver();
    if (!last && !this.ctx.talking()) {
      if (right.length) this.ctx.say('onewordOne', nameOf(pick(right)));
      else if (Math.random() < 0.7) this.ctx.say('onewordWrong');
    }
    this.ctx.push();
    this.step.after(last ? 1500 : Math.max(SHOW_MS, this.ctx.talking()), () => this.goOn());
  }

  private isOver = () => this.clues.length >= VALUES.length || this.guessers.every((p) => this.solved.has(p));

  private goOn() {
    if (this.isOver()) this.finishWord();
    else this.askClue();
  }

  private finishWord() {
    this.stop();
    this.stage = 'result';
    const count = this.solved.size;
    this.ctx.music('none');
    this.ctx.sfx(count ? 'truth' : 'boo');
    this.ctx.say({ text: spoken(this.secret) });
    const line: LineKey = !count ? 'onewordNobody' : this.clues.length === 1 ? 'onewordQuick' : 'onewordSolved';
    this.ctx.say(line, ...(line === 'onewordNobody' ? [] : [nameOf(this.givers[0])]));
    this.ctx.push();
    this.step.after(Math.max(RESULT_MS, this.ctx.talking() + 800), () => {
      if (++this.round < this.rounds) this.newWord();
      else this.showFinal();
    });
  }

  private showFinal() {
    this.stop();
    this.phase = 'final';
    this.ending.start(this.step, { winner: 'onewordWinner', loser: 'onewordLoser', record: 'onewordWinner', alone: 'onewordLoser' }, (p) => {
      const found = this.found.get(p) ?? 0;
      return `found ${found} ${found === 1 ? 'word' : 'words'}`;
    });
  }

  protected isDone(player: Player) {
    if (this.stage === 'clue') return super.isDone(player);
    return this.givers.includes(player) || this.solved.has(player) || this.clue.guesses.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase !== 'word' || !this.collecting) return;
    if (this.stage === 'clue') {
      if (!this.mayAct(player)) return;
      if (action === 'swap' && this.canSwap) {
        this.swapped = true;
        this.secret = this.words[2 * this.round + 1].id;
        markUsed('oneword', [{ id: this.secret }]);
        this.ctx.sfx('card');
        this.ctx.push();
      } else if (action === 'clue') {
        const clue = typed(value, MAX_CLUE);
        if (!clue) return;
        const problem = problemWith(clue, this.secret, this.clues.flatMap((c) => c.text ?? []));
        if (problem) this.ctx.reject(player, problem);
        else this.heard(clue);
      }
      return;
    }
    const guess = typed(value, MAX_GUESS);
    if (this.stage !== 'guess' || action !== 'guess' || !guess || this.isDone(player)) return;
    this.clue.guesses.set(player, guess);
    if (sameAnswer(guess, this.secret)) this.clue.right.push(player);
    this.submitted();
  }

  private get canSwap() {
    return !this.swapped && !this.clues.length;
  }

  autoplay(player: Player) {
    if (this.phase !== 'word' || !this.collecting || Math.random() < 0.7) return;
    if (this.stage === 'clue' && this.mayAct(player)) this.action(player, 'clue', pick(['big', 'yellow', 'Tuesday', 'noise', 'animal', 'kitchen', 'grandfather', 'round', 'expensive', 'holiday', 'cold', 'angry']));
    else if (this.stage === 'guess' && !this.isDone(player)) this.action(player, 'guess', Math.random() < 0.3 ? this.secret : pick([...EASY, ...HARDER]).id);
  }

  shouts() {
    return this.phase === 'word' && this.stage !== 'result' ? [`The word is ${this.secret}`] : [];
  }

  devActions(): DevAction[] {
    return this.phase === 'word' && this.stage !== 'result' ? [{ id: 'solve', label: 'Everybody knows it' }, { id: 'lost', label: 'Nobody knows it' }] : [];
  }

  dev(action: string) {
    if (this.phase !== 'word' || !this.collecting) return;
    this.stop();
    while (action === 'lost' && this.clues.length < VALUES.length) this.clues.push({ text: `clue${this.clues.length}`, guesses: new Map(this.guessers.map((p) => [p, 'potato'])), right: [] });
    if (action === 'solve') {
      if (this.stage === 'clue') this.clues.push({ text: 'magic', guesses: new Map(), right: [] });
      this.clue.right = this.guessers.filter((p) => !this.solved.has(p));
    }
    this.show();
  }

  canSkip() {
    return this.phase === 'intro' || (this.phase === 'word' && this.stage === 'result');
  }

  tvView(): SceneView<WordView | FinalTv | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.tv() };
    const open = (clue: Clue) => clue !== this.clue || this.stage !== 'guess';
    return {
      scene: `word-${this.round}`, timer: this.timer(),
      data: {
        stage: this.stage, round: Math.min(this.round + 1, this.rounds), rounds: this.rounds,
        clues: this.clues.map((c) => ({
          text: c.text, right: open(c) ? c.right.map((p) => p.id) : [],
          wrong: open(c) ? [...c.guesses].filter(([p]) => !c.right.includes(p)).map(([p, text]) => ({ id: p.id, text })) : [],
        })),
        seats: this.board.ranking().map(({ id, score, gained }) => {
          const p = this.ctx.players.find((o) => o.id === id)!;
          return { id, score, gained, gives: this.givers.includes(p), solved: this.solved.has(p), done: this.stage === 'guess' && this.isDone(p) };
        }).sort((a, b) => this.ctx.players.findIndex((p) => p.id === a.id) - this.ctx.players.findIndex((p) => p.id === b.id)),
        speaker: this.stage === 'clue' ? this.speaker.id : undefined, secret: this.stage === 'result' ? this.secret : undefined,
      },
    };
  }

  playerView(player: Player): SceneView<WordPhone | FinalPhone | object> {
    if (this.phase === 'intro') return { scene: 'intro', data: {} };
    if (this.phase === 'final') return { scene: 'final', data: this.ending.phone(player) };
    const gives = this.givers.includes(player);
    const asked = this.collecting && (this.stage === 'clue' ? this.mayAct(player) : this.stage === 'guess' && !this.isDone(player));
    return {
      scene: `word-${this.round}`, timer: asked ? this.timer() : undefined,
      data: {
        stage: this.stage, clues: this.clues.flatMap((c) => c.text ?? []), turn: this.stage === 'clue' ? this.clues.length : this.clues.length - 1,
        secret: gives || this.stage === 'result' ? this.secret : undefined, gives, asked, speaker: this.speaker.id, canSwap: gives && this.canSwap,
        guess: this.clue?.guesses.get(player), solved: this.solved.has(player), gained: this.board.phone(player).gained,
      },
    };
  }
}

export const oneword: GameDefinition<Content> = {
  id: 'oneword',
  name: 'In One Word',
  tagline: 'One secret, one clue, and one guess at a time.',
  inspiredBy: 'Password',
  min: 3,
  max: 10,
  minutes: 12,
  party: 'rivals',
  tags: ['kids', 'words'],
  intro: 'onewordIntro',
  lines: [...EASY, ...HARDER].map((w) => spoken(w.id)),
  prepare(): Prepared<Content> {
    const easy = pickUnused('oneword', EASY, 3 * MAX_ROUNDS);
    const mixed = shuffle([...easy.slice(0, MAX_ROUNDS), ...pickUnused('oneword', HARDER, MAX_ROUNDS)]);
    const content = { easy: easy.slice(MAX_ROUNDS), mixed };
    return { content, lines: [...content.easy, ...mixed].map((w) => spoken(w.id)) };
  },
  create: (ctx, content) => new WordGame(ctx, content),
};
