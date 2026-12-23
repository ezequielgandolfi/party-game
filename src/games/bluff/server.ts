import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { Step } from '../../server/game.ts';
import { pick, shuffle } from '../../server/random.ts';
import { nameOf } from '../../server/narrator.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { FACTS, type Fact } from './facts.ts';
import type { BluffPhone, BluffTv, RevealView, ScoreView } from './view.ts';

const MULTIPLIERS = [1, 1, 2, 2, 3];
const TRUTH_POINTS = 1000;
const FOOL_POINTS = 500;
const LIE_MS = 75_000;
const VOTE_MS = 40_000;
const HURRY_MS = 15_000;
const MIN_OPTIONS = 5;
const MAX_LIE_LENGTH = 40;
const VIRTUAL_LIES = [
  'a very polite goose', 'seventeen spoons', 'my uncle', 'soup', 'a haunted sandwich', 'tiny trousers', 'the moon',
  'competitive napping', 'a wet sock', 'jazz', 'cheese with opinions', 'a suspicious potato',
];

type Phase = 'intro' | 'lie' | 'vote' | 'reveal' | 'scores' | 'final';

interface Option {
  id: number;
  text: string;
  truth: boolean;
  author?: Player;
}

export const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\b(a|an|the)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

class BluffGame implements Game {
  private phase: Phase = 'intro';
  private step = new Step();
  private hurry = new Step();
  private round = 0;
  private lies = new Map<Player, string>();
  private votes = new Map<Player, Option>();
  private options: Option[] = [];
  private reveal?: RevealView;
  private scores = new Map<Player, number>();
  private gained = new Map<Player, number>();
  private falling?: string;
  private squashed?: string;

  constructor(private ctx: GameContext, private facts: Fact[]) {
    for (const p of ctx.players) this.scores.set(p, 0);
  }

  private get fact() {
    return this.facts[this.round];
  }

  private get multiplier() {
    return MULTIPLIERS[this.round];
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.step.after(this.ctx.say('bluffIntro') + 1000, () => this.startLies());
  }

  private startLies() {
    this.phase = 'lie';
    this.lies.clear();
    this.votes.clear();
    this.gained.clear();
    this.reveal = undefined;
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    const question = { text: this.fact.text };
    const raised = this.multiplier !== MULTIPLIERS[this.round - 1] && this.round > 0;
    const opener = this.round === this.facts.length - 1 ? 'bluffFinal' : 'bluffDouble';
    const spoken = raised ? this.ctx.say(opener, question) : this.ctx.say(question);
    this.countdown(LIE_MS + spoken, () => this.startVote());
  }

  private countdown(ms: number, done: () => void) {
    this.step.after(ms, () => {
      this.ctx.sfx('timeup');
      done();
    });
    this.hurry.after(ms - HURRY_MS, () => {
      const late = this.ctx.players.filter((p) => !this.isDone(p));
      if (late.length === 1 && late[0].connected) this.ctx.say('bluffWaiting', nameOf(late[0]));
      else this.ctx.say('bluffHurry');
      for (const p of late) this.ctx.buzz(p, 200);
    });
    this.ctx.push();
  }

  private startVote() {
    this.phase = 'vote';
    const lies = shuffle([...this.lies]).map(([author, text]) => ({ text, author, truth: false }));
    const taken = new Set(lies.map((l) => normalize(l.text)));
    const spare = shuffle(this.fact.decoys).filter((d) => !taken.has(normalize(d)));
    const decoys = spare.slice(0, Math.max(0, MIN_OPTIONS - 1 - lies.length)).map((text) => ({ text, truth: false }));
    this.options = shuffle([...lies, ...decoys, { text: this.fact.truth, truth: true }]).map((o, id) => ({ ...o, id }));
    this.ctx.sfx('whoosh');
    this.countdown(VOTE_MS + this.ctx.say('bluffVote'), () => this.startReveal());
  }

  private startReveal() {
    this.phase = 'reveal';
    this.ctx.music('none');
    const picked = this.options.filter((o) => !o.truth && this.pickers(o).length > 0);
    picked.sort((a, b) => this.pickers(a).length - this.pickers(b).length);
    this.revealNext([...picked, this.options.find((o) => o.truth)!]);
  }

  private revealNext([option, ...rest]: Option[]) {
    if (!option) {
      this.showScores();
      return;
    }
    const pickers = this.pickers(option);
    this.reveal = {
      id: option.id,
      text: option.text,
      stage: 'picked',
      truth: false,
      pickers: pickers.map((p) => p.id),
      authors: [],
      robot: false,
      points: 0,
    };
    this.ctx.sfx(option.truth ? 'drumroll' : 'pop');
    const pause = option.truth ? this.ctx.say('bluffTruth') + 900 : this.options.length > 7 ? 1500 : 2200;
    this.step.after(pause, () => this.revealAnswer(option, pickers, rest));
    this.ctx.push();
  }

  private revealAnswer(option: Option, pickers: Player[], rest: Option[]) {
    const points = option.truth ? TRUTH_POINTS * this.multiplier : FOOL_POINTS * this.multiplier * pickers.length;
    if (option.truth) for (const p of pickers) this.award(p, points);
    else if (option.author) this.award(option.author, points);

    this.reveal = {
      ...this.reveal!,
      stage: 'answer',
      truth: option.truth,
      authors: option.author ? [option.author.id] : [],
      robot: !option.truth && !option.author,
      points: option.truth || option.author ? points : 0,
    };
    let spoken = 0;
    if (option.truth) {
      this.ctx.sfx('truth');
      if (pickers.length === 0) spoken = this.ctx.say('bluffNoneRight');
      else if (pickers.length === this.ctx.players.length) spoken = this.ctx.say('bluffAllRight');
    } else {
      this.ctx.sfx('stamp');
      if (!option.author) spoken = this.ctx.say('bluffRobotLie');
      else if (Math.random() < 0.5) spoken = this.ctx.say('bluffLiar', nameOf(option.author));
      else spoken = this.ctx.say('bluffLie');
    }
    this.step.after(Math.max(option.truth ? 4500 : 3000, spoken + 800), () => this.revealNext(rest));
    this.ctx.push();
  }

  private showScores() {
    this.phase = 'scores';
    this.ctx.sfx('whoosh');
    const last = this.round === this.facts.length - 1;
    const spoken = last ? 0 : this.ctx.say('bluffScores');
    this.step.after(Math.max(5000, spoken + 1500), () => {
      if (last) {
        this.showFinal();
        return;
      }
      this.round++;
      this.startLies();
    });
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    const ranking = this.ranking();
    const [winner, loser] = [ranking[0], ranking[ranking.length - 1]];
    this.ctx.sfx('fanfare');
    const spoken = this.ctx.say('bluffWinner', nameOf(this.player(winner.id)));
    this.ctx.push();
    if (loser.score === winner.score) return;
    this.step.after(spoken + 800, () => {
      this.falling = loser.id;
      this.ctx.say('bluffLoser');
      this.ctx.sfx('fall');
      this.step.after(1700, () => {
        this.ctx.sfx('piano');
        this.squashed = loser.id;
        this.ctx.push();
      });
      this.ctx.push();
    });
  }

  private player(id: string) {
    return this.ctx.players.find((p) => p.id === id)!;
  }

  private award(player: Player, points: number) {
    this.scores.set(player, this.scores.get(player)! + points);
    this.gained.set(player, (this.gained.get(player) ?? 0) + points);
  }

  private pickers(option: Option) {
    return this.ctx.players.filter((p) => this.votes.get(p) === option);
  }

  private isDone(player: Player) {
    return this.phase === 'vote' ? this.votes.has(player) : this.lies.has(player);
  }

  private advanceIfAllDone() {
    if (this.phase !== 'lie' && this.phase !== 'vote') return;
    const active = this.ctx.players.filter((p) => p.connected);
    if (active.length === 0 || !active.every((p) => this.isDone(p))) return;
    this.hurry.cancel();
    if (this.phase === 'lie') this.startVote();
    else this.startReveal();
  }

  action(player: Player, action: string, value: unknown) {
    if (action === 'lie' && this.phase === 'lie') this.submitLie(player, value);
    if (action === 'suggest' && this.phase === 'lie') this.suggest(player);
    if (action === 'vote' && this.phase === 'vote' && !this.votes.has(player)) {
      const option = this.options.find((o) => o.id === value);
      if (!option || option.author === player) return;
      this.votes.set(player, option);
      this.ctx.sfx('submit');
      this.ctx.push();
      this.advanceIfAllDone();
    }
  }

  private submitLie(player: Player, value: unknown) {
    if (typeof value !== 'string' || this.lies.has(player)) return;
    const text = value.replace(/\s+/g, ' ').trim().slice(0, MAX_LIE_LENGTH);
    const key = normalize(text) || text;
    if (!text) return;
    if ([this.fact.truth, ...this.fact.alts].some((t) => normalize(t) === key)) {
      this.ctx.reject(player, 'Whoa, that is the TRUTH! Keep it secret and invent a lie.');
      return;
    }
    if ([...this.lies.values()].some((l) => normalize(l) === key)) {
      this.ctx.reject(player, 'Someone already wrote that. Great minds! Try another.');
      return;
    }
    this.lies.set(player, text);
    this.ctx.sfx('submit');
    this.ctx.push();
    this.advanceIfAllDone();
  }

  private suggest(player: Player) {
    if (this.lies.has(player)) return;
    const taken = new Set([...this.lies.values()].map(normalize));
    const [idea] = shuffle(this.fact.decoys).filter((d) => !taken.has(normalize(d)));
    if (!idea) {
      this.ctx.reject(player, 'Norbert is out of ideas. You are on your own.');
      return;
    }
    this.submitLie(player, idea);
  }

  autoplay(player: Player) {
    if (Math.random() > 0.3) return;
    if (this.phase === 'lie') this.submitLie(player, pick([...this.fact.decoys, ...VIRTUAL_LIES]));
    else if (this.phase === 'vote') this.action(player, 'vote', pick(this.options.filter((o) => o.author !== player)).id);
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const round = { id: 'round', label: 'Wins the round', player: true };
    return [...(this.phase === 'scores' ? [] : [round]), { id: 'game', label: 'Wins the game', player: true }];
  }

  dev(action: string, winner?: Player) {
    if (!winner) return;
    this.hurry.cancel();
    this.ctx.music('none');
    if (this.phase !== 'scores') this.fakeRound(winner);
    if (action === 'round') {
      this.showScores();
      return;
    }
    const best = Math.max(...this.scores.values());
    if (this.ranking()[0].id !== winner.id || this.ranking()[1].score === best) this.scores.set(winner, best + FOOL_POINTS);
    this.round = this.facts.length - 1;
    this.showFinal();
  }

  /** Replaces whatever happened in this round with a made-up result. */
  private fakeRound(winner: Player) {
    for (const [p, points] of this.gained) this.scores.set(p, this.scores.get(p)! - points);
    this.gained.clear();
    this.award(winner, TRUTH_POINTS * this.multiplier);
    for (const p of this.ctx.players) if (p !== winner && Math.random() < 0.5) this.award(p, FOOL_POINTS * this.multiplier);
  }

  presence() {
    this.advanceIfAllDone();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  skip() {
    this.step.fire();
  }

  dispose() {
    this.step.cancel();
    this.hurry.cancel();
  }

  private ranking(): ScoreView[] {
    return this.ctx.players
      .map((p) => ({ id: p.id, score: this.scores.get(p)!, gained: this.gained.get(p) ?? 0 }))
      .sort((a, b) => b.score - a.score);
  }

  private timer() {
    return this.phase === 'lie' || this.phase === 'vote' ? this.step.view() : undefined;
  }

  private scene() {
    return this.phase === 'intro' || this.phase === 'final' ? this.phase : `${this.phase}-${this.round}`;
  }

  tvView(): SceneView<BluffTv> {
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        round: this.round + 1,
        rounds: this.facts.length,
        multiplier: this.multiplier,
        text: this.fact.text,
        done: this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id),
        options: this.phase === 'vote' || this.phase === 'reveal' ? this.options.map(({ id, text }) => ({ id, text })) : [],
        reveal: this.reveal,
        scores: this.ranking(),
        falling: this.falling,
        squashed: this.squashed,
      },
    };
  }

  playerView(player: Player): SceneView<BluffPhone> {
    const ranking = this.ranking();
    const score = this.scores.get(player)!;
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        text: this.fact.text,
        score,
        submitted: this.lies.get(player),
        options:
          this.phase === 'vote' ? this.options.map(({ id, text, author }) => ({ id, text, mine: author === player })) : [],
        voted: this.votes.get(player)?.id,
        rank: ranking.findIndex((r) => r.score === score) + 1,
        gained: this.gained.get(player) ?? 0,
      },
    };
  }
}

export const bluff: GameDefinition<Fact[]> = {
  id: 'bluff',
  name: 'Bluff Facts',
  tagline: 'Invent a lie. Spot the truth.',
  min: 3,
  max: 10,
  intro: 'bluffIntro',
  lines: FACTS.map((f) => f.text),
  prepare() {
    const facts = pickUnused('facts', FACTS, MULTIPLIERS.length);
    return { content: facts, lines: facts.map((f) => f.text) };
  },
  create(ctx, facts) {
    markUsed('facts', facts);
    return new BluffGame(ctx, facts);
  },
};
