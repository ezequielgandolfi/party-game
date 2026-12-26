import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { nameOf, type Part } from '../../server/narrator.ts';
import { pick, shuffle } from '../../server/random.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { MINIGAMES, type Host, type Minigame, type MinigameId } from './minigames.ts';
import { makePuzzle, type Puzzle } from './puzzles.ts';
import { QUESTIONS, type Level, type Question } from './questions.ts';
import type { Fate, MonsterPhone, MonsterTv } from './view.ts';

const MEDIUM_ROUNDS = 4;
const ROUNDS = 7;
const ANSWER_MS = 20_000;
const PRIZES = [100, 200];
const SURVIVAL_COINS = 50;
const SWALLOWED_COINS = 100;

const CHASE_STEPS = 16;
const CHASE_MS = 120_000;
const MAX_HEAD_START = 3;
const MONSTER_START = -4;
const MONSTER_STEP_MS = 4600;
const FREEZE_MS = 1800;
/** Ghosts lose some ground when they are caught, but nothing can catch them again. */
const CAUGHT_STEPS = 2;

type Phase = 'intro' | 'question' | 'answer' | 'explain' | 'minigame' | 'verdict' | 'warning' | 'chase' | 'final';
type Content = Record<Level, Question[]>;

interface Asked {
  text: string;
  options: string[];
  right: number;
  players: Player[];
}

interface Runner {
  step: number;
  puzzle: Puzzle;
  puzzles: number;
  frozen: boolean;
}

class MonsterGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private round = -1;
  private coins = new Map<Player, number>();
  private ghosts = new Set<Player>();
  private asked: Asked[] = [];
  private answers = new Map<Player, number>();
  private minigame?: Minigame;
  private minigameId?: MinigameId;
  private played: MinigameId[] = [];
  private plays = 0;
  private fates = new Map<Player, Fate>();
  private runners = new Map<Player, Runner>();
  private monster = MONSTER_START;
  private beasts = new Set<number>();
  private winners: Player[] = [];

  constructor(ctx: GameContext, private questions: Content) {
    super(ctx);
  }

  private get hard() {
    return this.round >= MEDIUM_ROUNDS;
  }

  private get prize() {
    return PRIZES[Number(this.hard)];
  }

  private earn(player: Player, coins: number) {
    this.coins.set(player, Math.max(0, this.of(player) + coins));
  }

  private of = (player: Player) => this.coins.get(player) ?? 0;

  start() {
    this.ctx.music('none');
    this.ctx.sfx('roar');
    this.ctx.say('monsterIntro');
    this.step.hold(() => this.ask());
  }

  private ask() {
    this.round++;
    this.phase = 'question';
    this.answers.clear();
    this.fates.clear();
    this.minigame = undefined;
    const juniors = this.ctx.players.filter((p) => p.junior);
    const adults = this.ctx.players.filter((p) => !p.junior);
    const set = (question: Question, players: Player[]): Asked[] => {
      if (!players.length) return [];
      const options = shuffle([question.right, ...question.wrong]);
      return [{ text: question.id, options, right: options.indexOf(question.right), players }];
    };
    this.asked = [
      ...set(this.hard ? this.questions.hard[this.round - MEDIUM_ROUNDS] : this.questions.medium[this.round], adults),
      ...set(this.questions.easy[this.round], juniors),
    ];
    this.ctx.music('spooky');
    this.ctx.sfx('whoosh');
    const parts: Part[] = this.asked.map((a) => ({ text: a.text }));
    if (this.round === MEDIUM_ROUNDS) parts.unshift('monsterHard');
    this.collect(ANSWER_MS + this.ctx.say(...parts), () => this.showAnswer(), false);
  }

  private own = (player: Player) => this.asked.find((a) => a.players.includes(player));
  private isRight = (player: Player) => this.answers.get(player) === this.own(player)?.right;

  private showAnswer() {
    this.phase = 'answer';
    const right = this.ctx.players.filter(this.isRight);
    for (const p of right) {
      this.earn(p, this.prize);
      // Knowing things is one way back to life.
      if (this.ghosts.delete(p)) this.fates.set(p, 'revived');
    }
    const all = right.length === this.ctx.players.length;
    this.ctx.sfx(right.length ? 'truth' : 'timeup');
    const spoken = this.ctx.say(all ? 'monsterAllRight' : right.length ? 'monsterSomeRight' : 'monsterNoneRight');
    this.step.after(Math.max(5000, spoken + 1500), () => (all ? this.nextRound() : this.startMinigame(this.ctx.players.filter((p) => !this.isRight(p)))));
    this.ctx.push();
  }

  private nextRound() {
    if (this.round + 1 < ROUNDS) this.ask();
    else this.warn();
  }

  private chooseMinigame(victims: number): MinigameId {
    const ids = Object.keys(MINIGAMES) as MinigameId[];
    const fits = (id: MinigameId) => MINIGAMES[id].fits?.(victims, this.ctx.players.length - victims) ?? true;
    const fresh = ids.filter((id) => fits(id) && !this.played.includes(id));
    if (fresh.length) return pick(fresh);
    const last = this.played[this.played.length - 1];
    this.played = [last];
    return pick(ids.filter((id) => fits(id) && id !== last));
  }

  private startMinigame(victims: Player[], id = this.chooseMinigame(victims.length)) {
    this.phase = 'explain';
    this.plays++;
    this.played.push(id);
    this.minigameId = id;
    this.fates.clear();
    const { create: Create, line } = MINIGAMES[id];
    this.minigame = new Create(this.host(), victims, this.ctx.players.filter((p) => !victims.includes(p)), this.hard);
    this.ctx.sfx('whoosh');
    for (const p of victims) this.ctx.buzz(p, 200);
    this.step.after(Math.max(3500, this.ctx.say(line) + 700), () => {
      this.phase = 'minigame';
      this.ctx.sfx('start');
      this.minigame!.start();
      this.ctx.push();
    });
    this.ctx.push();
  }

  private host = (): Host => ({
    ctx: this.ctx,
    collect: (ms, next) => this.collect(ms, next, false),
    wait: (ms, next) => {
      this.stop();
      this.step.after(ms, next);
    },
    submitted: () => this.submitted(),
    finish: () => this.showVerdict(),
  });

  private showVerdict() {
    this.phase = 'verdict';
    const { players, safe } = this.minigame!;
    this.minigame!.stop();
    for (const p of players) {
      const wasGhost = this.ghosts.has(p);
      if (safe.has(p)) {
        this.ghosts.delete(p);
        this.earn(p, SURVIVAL_COINS);
        this.fates.set(p, wasGhost ? 'revived' : 'survived');
      } else {
        this.ghosts.add(p);
        if (!wasGhost) this.earn(p, -SWALLOWED_COINS);
        this.fates.set(p, wasGhost ? 'still-ghost' : 'eaten');
      }
    }
    const fates = [...this.fates.values()];
    const eaten = fates.includes('eaten');
    this.ctx.music('none');
    this.ctx.sfx(eaten ? 'chomp' : fates.includes('still-ghost') ? 'ghost' : 'levelup');
    const line =
      eaten ? 'monsterEaten'
      : fates.includes('revived') ? 'monsterRevived'
      : fates.includes('still-ghost') ? 'monsterStillGhost'
      : 'monsterSurvived';
    this.step.after(Math.max(5500, this.ctx.say(line) + 1800), () => this.nextRound());
    this.ctx.push();
  }

  /** Explains the final chase, which decides who wins. */
  private warn() {
    this.phase = 'warning';
    this.minigame = undefined;
    this.fates.clear();
    this.ctx.music('none');
    this.ctx.sfx('roar');
    const richest = Math.max(1, ...this.ctx.players.map(this.of));
    for (const p of this.ctx.players) {
      const step = Math.round((MAX_HEAD_START * this.of(p)) / richest) + (this.ghosts.has(p) ? 0 : 1);
      this.runners.set(p, { step, puzzle: makePuzzle(p.junior), puzzles: 0, frozen: false });
    }
    this.monster = MONSTER_START;
    this.step.after(this.ctx.say('monsterChase') + 1200, () => this.chase());
    this.ctx.push();
  }

  private chase() {
    this.phase = 'chase';
    this.ctx.music('ship');
    this.ctx.sfx('start');
    for (const p of this.ctx.players) this.ctx.buzz(p, 200);
    this.collect(CHASE_MS, () => this.escape(), false);
    this.later(MONSTER_STEP_MS, () => this.stalk());
  }

  private later(ms: number, fn: () => void) {
    const timeout = this.ctx.clock.setTimeout(() => {
      this.beasts.delete(timeout);
      fn();
    }, ms);
    this.beasts.add(timeout);
  }

  private stalk() {
    this.monster++;
    const caught = this.ctx.players.filter((p) => !this.ghosts.has(p) && this.runners.get(p)!.step <= this.monster);
    for (const p of caught) {
      const runner = this.runners.get(p)!;
      this.ghosts.add(p);
      runner.step = Math.max(0, runner.step - CAUGHT_STEPS);
      this.ctx.buzz(p, 500);
    }
    if (caught.length) this.ctx.sfx('chomp');
    this.later(MONSTER_STEP_MS, () => this.stalk());
    this.ctx.push();
  }

  private solve(player: Player, value: unknown) {
    const runner = this.runners.get(player)!;
    const { id, option } = (value ?? {}) as { id?: unknown; option?: unknown };
    if (runner.frozen || id !== runner.puzzles || typeof option !== 'number' || !runner.puzzle.options[option]) return;
    const right = runner.puzzle.options[option] === runner.puzzle.right;
    runner.puzzles++;
    runner.puzzle = makePuzzle(player.junior, runner.puzzle.text);
    if (right) {
      runner.step++;
      this.ctx.sfx('pop');
      if (runner.step >= CHASE_STEPS) {
        this.escape();
        return;
      }
    } else {
      runner.frozen = true;
      this.ctx.buzz(player, 200);
      this.later(FREEZE_MS, () => {
        runner.frozen = false;
        this.ctx.push();
      });
    }
    this.ctx.push();
  }

  /** The first one out wins. When the time is up, it's whoever got the furthest. */
  private escape() {
    this.stop();
    this.phase = 'final';
    const best = Math.max(...[...this.runners.values()].map((r) => r.step));
    this.winners = this.ctx.players.filter((p) => this.runners.get(p)!.step === best);
    this.ctx.music('none');
    this.ctx.sfx('fanfare');
    this.ctx.say(this.winners.every((p) => this.ghosts.has(p)) ? 'monsterGhostWinner' : 'monsterWinner', ...this.winners.map(nameOf));
    this.ctx.push();
  }

  protected isDone(player: Player) {
    if (this.phase === 'question') return this.answers.has(player);
    return this.phase === 'minigame' && this.minigame!.isDone(player);
  }

  presence(player: Player) {
    if (this.phase === 'minigame') this.minigame!.presence(player);
    super.presence(player);
  }

  protected stop() {
    super.stop();
    for (const timeout of this.beasts) this.ctx.clock.clear(timeout);
    this.beasts.clear();
  }

  dispose() {
    this.minigame?.stop();
    super.dispose();
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'question' && action === 'answer' && !this.answers.has(player)) {
      if (!Number.isInteger(value) || !this.own(player)?.options[value as number]) return;
      this.answers.set(player, value as number);
      this.submitted();
    } else if (this.phase === 'minigame') this.minigame!.action(player, action, value);
    else if (this.phase === 'chase' && action === 'solve') this.solve(player, value);
  }

  autoplay(player: Player) {
    if (this.phase === 'minigame') {
      if (this.minigame!.isPlaying(player) && !this.minigame!.isDone(player)) this.minigame!.autoplay(player);
    } else if (this.phase === 'question' && Math.random() < 0.3) {
      const { right, options } = this.own(player)!;
      this.action(player, 'answer', Math.random() < 0.55 ? right : Math.floor(Math.random() * options.length));
    } else if (this.phase === 'chase' && Math.random() < 0.3) {
      const { puzzle, puzzles } = this.runners.get(player)!;
      const right = puzzle.options.indexOf(puzzle.right);
      this.solve(player, { id: puzzles, option: Math.random() < 0.85 ? right : (right + 1) % puzzle.options.length });
    }
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const games = this.phase === 'intro' || this.phase === 'warning' || this.phase === 'chase' ? []
      : Object.entries(MINIGAMES).map(([id, { title }]) => ({ id, label: title }));
    return [
      ...games,
      ...(this.phase === 'warning' || this.phase === 'chase' ? [] : [{ id: 'chase', label: 'Final chase' }]),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    this.minigame?.stop();
    this.stop();
    if (action === 'game' && winner) {
      if (!this.runners.size) for (const p of this.ctx.players) this.runners.set(p, { step: 1, puzzle: makePuzzle(p.junior), puzzles: 0, frozen: false });
      this.runners.get(winner)!.step = CHASE_STEPS;
      this.escape();
    } else if (action === 'chase') this.warn();
    else if (action in MINIGAMES) {
      const { players } = this.ctx;
      // Real players always take part, because they're the ones testing.
      const order = [...shuffle(players)].sort((a, b) => Number(a.virtual ?? false) - Number(b.virtual ?? false));
      this.startMinigame(order.slice(0, Math.max(2, players.length - 1)), action as MinigameId);
    }
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'answer' || this.phase === 'explain' || this.phase === 'verdict' || this.phase === 'warning';
  }

  private scene() {
    if (this.phase === 'question' || this.phase === 'answer') return `question-${this.round}`;
    if (this.phase === 'explain' || this.phase === 'verdict') return `${this.phase}-${this.plays}`;
    if (this.phase === 'minigame') return `${this.minigameId}-${this.plays}`;
    return this.phase;
  }

  private minigameView(data: unknown) {
    const { title, rules } = MINIGAMES[this.minigameId!];
    return { id: this.minigameId!, stage: this.minigame!.stage, title, rules, data };
  }

  tvView(): SceneView<MonsterTv> {
    const answered = this.phase === 'answer';
    const { players } = this.ctx;
    const racing = this.phase === 'warning' || this.phase === 'chase' || this.phase === 'final';
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        round: this.round + 1,
        rounds: ROUNDS,
        prize: this.prize,
        crew: players.map((p) => ({ id: p.id, coins: this.of(p), ghost: this.ghosts.has(p) })),
        done: this.phase === 'question' ? [...this.answers.keys()].map((p) => p.id) : [],
        questions: this.asked.map((a) => ({
          text: a.text,
          options: a.options,
          players: this.asked.length > 1 ? a.players.map((p) => p.id) : [],
          right: answered ? a.right : undefined,
          picks: a.options.map((_, i) => (answered ? a.players.filter((p) => this.answers.get(p) === i).map((p) => p.id) : [])),
        })),
        minigame: this.minigame && { ...this.minigameView(this.phase === 'minigame' ? this.minigame.tv() : undefined), players: this.minigame.players.map((p) => p.id) },
        verdict: this.phase === 'verdict' ? [...this.fates].map(([p, fate]) => ({ id: p.id, fate, note: this.minigame!.notes.get(p) })) : [],
        chase: racing
          ? {
              steps: CHASE_STEPS,
              monster: this.monster,
              runners: [...this.runners].map(([p, r]) => ({ id: p.id, step: r.step, ghost: this.ghosts.has(p), frozen: r.frozen })),
            }
          : undefined,
        winners: this.winners.map((p) => p.id),
      },
    };
  }

  playerView(player: Player): SceneView<MonsterPhone> {
    const own = this.own(player);
    const runner = this.runners.get(player);
    const { minigame } = this;
    const playing = Boolean(minigame?.isPlaying(player));
    const inGame = this.phase === 'minigame' && minigame;
    return {
      scene: inGame ? (playing ? `${this.scene()}-${minigame.stage}` : `watch-${this.plays}`) : this.scene(),
      timer: this.timer(),
      data: {
        coins: this.of(player),
        ghost: this.ghosts.has(player),
        question: own && (this.phase === 'question' || this.phase === 'answer')
          ? { text: own.text, options: own.options, picked: this.answers.get(player), right: this.phase === 'answer' ? own.right : undefined }
          : undefined,
        minigame: minigame && {
          ...this.minigameView(inGame && playing ? minigame.phone(player) : undefined),
          playing: minigame.players.includes(player),
        },
        fate: this.fates.get(player),
        chase: runner && {
          step: runner.step,
          steps: CHASE_STEPS,
          monster: this.monster,
          frozen: runner.frozen,
          puzzle: { id: runner.puzzles, text: runner.puzzle.text, options: runner.puzzle.options },
        },
        won: this.winners.includes(player),
      },
    };
  }
}

const HARD_ROUNDS = ROUNDS - MEDIUM_ROUNDS;

export const monster: GameDefinition<Content> = {
  id: 'monster',
  name: 'Monster Trivia',
  tagline: 'Wrong answers feed the monster.',
  inspiredBy: 'Trivia Murder Party',
  min: 2,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'quiz', 'quick'],
  intro: 'monsterIntro',
  lines: Object.values(QUESTIONS).flatMap((all) => all.map((q) => q.id)),
  prepare() {
    const content: Content = {
      easy: pickUnused('monster-easy', QUESTIONS.easy, ROUNDS),
      medium: pickUnused('monster-medium', QUESTIONS.medium, MEDIUM_ROUNDS),
      hard: pickUnused('monster-hard', QUESTIONS.hard, HARD_ROUNDS),
    };
    const asked = [...content.medium, ...content.hard];
    return { content, lines: asked.flatMap((q, i) => [q.id, content.easy[i].id]) };
  },
  create(ctx, content) {
    if (ctx.players.some((p) => p.junior)) markUsed('monster-easy', content.easy);
    if (ctx.players.some((p) => !p.junior)) {
      markUsed('monster-medium', content.medium);
      markUsed('monster-hard', content.hard);
    }
    return new MonsterGame(ctx, content);
  },
};
