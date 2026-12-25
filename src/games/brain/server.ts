import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { pick } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { typed } from '../../server/text.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import type { LineKey } from '../../narration/lines.ts';
import { sameAnswer } from './match.ts';
import { QUESTIONS, type Question } from './questions.ts';
import type { BrainPhone, BrainTv, GroupView, RoundKind } from './view.ts';

const ROUNDS: { kind: RoundKind; multiplier: number }[] = [
  { kind: 'same', multiplier: 1 },
  { kind: 'same', multiplier: 1 },
  { kind: 'flip', multiplier: 1 },
  { kind: 'same', multiplier: 1 },
  { kind: 'same', multiplier: 1 },
  { kind: 'flip', multiplier: 1 },
  { kind: 'same', multiplier: 1 },
  { kind: 'same', multiplier: 2 },
];
/** For each other player with the same answer. */
const MATCH_POINTS = 250;
const EVERYBODY_BONUS = 500;
const UNIQUE_POINTS = 500;
const WRITE_MS = 45_000;
const SORT_MS = 45_000;
const MAX_LENGTH = 24;
const VIRTUAL_ANSWERS = ['Potato', 'potatoes', 'Cheese', 'My uncle', 'A cat', 'the cat', 'Socks'];

type Phase = 'intro' | 'write' | 'sort' | 'reveal' | 'scores' | 'final';

interface Group {
  id: number;
  members: Player[];
}

class BrainGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private round = 0;
  private answers = new Map<Player, string>();
  private groups: Group[] = [];
  private nextId = 0;
  private ready = new Set<Player>();
  private objections = new Map<Player, Set<Player>>();
  private scores: Scoreboard;

  constructor(ctx: GameContext, private questions: Question[]) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
  }

  private get rules() {
    return ROUNDS[this.round];
  }

  private get last() {
    return this.round === ROUNDS.length - 1;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.ctx.say('brainIntro');
    this.step.hold(() => this.startWriting());
  }

  private startWriting() {
    this.phase = 'write';
    this.answers.clear();
    this.ready.clear();
    this.objections.clear();
    this.groups = [];
    if (this.round % 2 === 0) this.scores.newRound();
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    const question = { text: this.questions[this.round].text };
    const opener: LineKey | undefined = this.last ? 'brainFinal' : this.rules.kind === 'flip' ? 'brainFlip' : undefined;
    const spoken = opener ? this.ctx.say(opener, question) : this.ctx.say(question);
    this.collect(WRITE_MS + spoken, () => this.startSorting());
  }

  private startSorting() {
    for (const p of this.ctx.players) {
      const text = this.answers.get(p);
      if (!text) continue;
      const twin = this.groups.find((g) => g.members.some((m) => sameAnswer(this.answers.get(m)!, text)));
      if (twin) twin.members.push(p);
      else this.groups.push({ id: this.nextId++, members: [p] });
    }
    if (this.groups.length <= 1 && this.rules.kind === 'same') {
      this.startReveal();
      return;
    }
    this.phase = 'sort';
    this.ctx.sfx('whoosh');
    this.collect(SORT_MS + this.ctx.say('brainSort'), () => this.startReveal(), false);
  }

  private struck(group: Group) {
    const others = this.ctx.players.filter((p) => p.connected && !group.members.includes(p)).length;
    const against = group.members.map((m) => this.objections.get(m)?.size ?? 0);
    return this.rules.kind === 'flip' && others > 0 && Math.min(...against) > others / 2;
  }

  private points(group: Group) {
    const { kind, multiplier } = this.rules;
    if (kind === 'flip') return group.members.length === 1 && !this.struck(group) ? UNIQUE_POINTS * multiplier : 0;
    const everybody = group.members.length === this.ctx.players.length ? EVERYBODY_BONUS : 0;
    return ((group.members.length - 1) * MATCH_POINTS + everybody) * multiplier;
  }

  private startReveal() {
    this.phase = 'reveal';
    this.ctx.music('none');
    this.groups.sort((a, b) => a.members.length - b.members.length);
    for (const g of this.groups) for (const p of g.members) this.scores.award(p, this.points(g));
    const scored = this.groups.filter((g) => this.points(g) > 0);
    this.ctx.sfx(scored.length ? 'truth' : 'timeup');
    const spoken = this.ctx.say(this.comment(scored));
    this.step.after(Math.max(5500, spoken + 1500), () => {
      if (this.round % 2 || this.last) this.showScores();
      else this.nextRound();
    });
    this.ctx.push();
  }

  private comment(scored: Group[]): LineKey {
    if (this.rules.kind === 'flip') return scored.length ? 'brainUnique' : 'brainNotUnique';
    if (!scored.length) return 'brainNoneSame';
    return scored[0].members.length === this.ctx.players.length ? 'brainAllSame' : 'brainSomeSame';
  }

  private nextRound() {
    this.round++;
    this.startWriting();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    const spoken = this.last ? 0 : this.ctx.say('brainScores');
    this.step.after(Math.max(5000, spoken + 1500), () => (this.last ? this.showFinal() : this.nextRound()));
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'brainWinner', 'brainLoser');
  }

  protected isDone(player: Player) {
    return this.phase === 'write' ? this.answers.has(player) : this.ready.has(player);
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'write' && action === 'answer') {
      const text = typed(value, MAX_LENGTH);
      if (!text || this.answers.has(player)) return;
      this.answers.set(player, text);
      this.submitted();
    }
    if (this.phase !== 'sort') return;
    if (action === 'ready') {
      this.ready.add(player);
      this.submitted();
    } else if (action === 'join') this.join(value);
    else if (action === 'split') this.split(value);
    else if (action === 'object') this.object(player, value);
  }

  private group = (id: unknown) => this.groups.find((g) => g.id === id);

  private join(value: unknown) {
    const [a, b] = Array.isArray(value) ? value.map(this.group) : [];
    if (!a || !b || a === b) return;
    this.groups = this.groups.filter((g) => g !== a && g !== b);
    this.regrouped({ id: this.nextId++, members: [...a.members, ...b.members] });
  }

  private split(value: unknown) {
    const group = this.group(value);
    if (!group || this.texts(group).length < 2) return;
    this.groups = this.groups.filter((g) => g !== group);
    const parts = this.texts(group).map((text) => ({
      id: this.nextId++,
      members: group.members.filter((m) => this.answers.get(m)!.toLowerCase() === text.toLowerCase()),
    }));
    this.regrouped(...parts);
  }

  /** Everybody has to agree again after a change. */
  private regrouped(...groups: Group[]) {
    this.groups.push(...groups);
    this.ready.clear();
    this.ctx.sfx('pop');
    this.ctx.push();
  }

  private object(player: Player, value: unknown) {
    const group = this.group(value);
    if (!group || group.members.includes(player) || this.rules.kind !== 'flip') return;
    const withdraw = this.objects(player, group);
    for (const m of group.members) {
      const against = this.objections.get(m) ?? new Set<Player>();
      if (withdraw) against.delete(player);
      else against.add(player);
      this.objections.set(m, against);
    }
    this.ctx.sfx('pop');
    this.ctx.push();
  }

  private objects = (player: Player, group: Group) => group.members.every((m) => this.objections.get(m)?.has(player));

  private texts(group: Group) {
    const byKey = new Map(group.members.map((m) => [this.answers.get(m)!.toLowerCase(), this.answers.get(m)!]));
    return [...byKey.values()];
  }

  autoplay(player: Player) {
    if (Math.random() > 0.3) return;
    if (this.phase === 'write') this.action(player, 'answer', pick(VIRTUAL_ANSWERS));
    else if (this.phase === 'sort' && !this.ready.has(player)) this.action(player, 'ready', undefined);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const flip = ROUNDS.findIndex((r, i) => r.kind === 'flip' && i > this.round);
    return [
      ...(flip > 0 ? [{ id: 'flip', label: 'Go to a flip round' }] : []),
      ...(this.phase === 'scores' ? [] : [{ id: 'round', label: 'Wins the round', player: true }]),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    this.stop();
    if (action === 'flip') {
      this.round = ROUNDS.findIndex((r, i) => r.kind === 'flip' && i > this.round);
      this.startWriting();
      return;
    }
    if (!winner) return;
    this.ctx.music('none');
    if (this.phase !== 'scores') this.scores.fakeRound(winner, 1000);
    if (action === 'round') {
      this.showScores();
      return;
    }
    this.scores.putFirst(winner, MATCH_POINTS);
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'reveal' || this.phase === 'scores';
  }

  private scene() {
    return this.phase === 'intro' || this.phase === 'final' ? this.phase : `${this.phase}-${this.round}`;
  }

  private groupView = (group: Group): GroupView => ({
    id: group.id,
    texts: this.texts(group),
    members: group.members.map((m) => m.id),
    struck: this.struck(group),
    points: this.phase === 'reveal' ? this.points(group) : 0,
  });

  tvView(): SceneView<BrainTv> {
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        round: this.round + 1,
        rounds: ROUNDS.length,
        ...this.rules,
        text: this.questions[this.round].text,
        done: this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id),
        groups: this.groups.map(this.groupView),
        ...this.scores.tv(),
      },
    };
  }

  playerView(player: Player): SceneView<BrainPhone> {
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        kind: this.rules.kind,
        text: this.questions[this.round].text,
        submitted: this.answers.get(player),
        groups: this.groups.map((g) => ({
          ...this.groupView(g), mine: g.members.includes(player), objected: this.objects(player, g),
        })),
        ready: this.ready.has(player),
        ...this.scores.phone(player),
      },
    };
  }
}

export const brain: GameDefinition<Question[]> = {
  id: 'brain',
  name: 'Same Brain',
  tagline: 'Think what everybody else is thinking.',
  inspiredBy: 'Herd Mentality and Just One',
  min: 3,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'words', 'people'],
  intro: 'brainIntro',
  lines: QUESTIONS.map((q) => q.text),
  prepare() {
    const questions = pickUnused('brain', QUESTIONS, ROUNDS.length);
    return { content: questions, lines: questions.map((q) => q.text) };
  },
  create(ctx, questions) {
    markUsed('brain', questions);
    return new BrainGame(ctx, questions);
  },
};
