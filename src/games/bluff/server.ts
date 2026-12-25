import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { LieRound } from '../../server/lies.ts';
import { pick } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { FACTS, type Fact } from './facts.ts';
import type { BluffPhone, BluffTv } from './view.ts';

const MULTIPLIERS = [1, 1, 2, 2, 3];
const TRUTH_POINTS = 1000;
const FOOL_POINTS = 500;
const LIE_MS = 75_000;
const VOTE_MS = 40_000;
const VIRTUAL_LIES = [
  'a very polite goose', 'seventeen spoons', 'my uncle', 'soup', 'a haunted sandwich', 'tiny trousers', 'the moon',
  'competitive napping', 'a wet sock', 'jazz', 'cheese with opinions', 'a suspicious potato',
];

type Phase = 'intro' | 'lie' | 'vote' | 'reveal' | 'scores' | 'final';

class BluffGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private round = 0;
  private lies: LieRound;
  private scores: Scoreboard;

  constructor(ctx: GameContext, private facts: Fact[]) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    this.lies = new LieRound(ctx, this.fact, ctx.players);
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
    this.ctx.say('bluffIntro');
    this.step.hold(() => this.startLies());
  }

  private startLies() {
    this.phase = 'lie';
    this.lies = new LieRound(this.ctx, this.fact, this.ctx.players);
    this.scores.newRound();
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    const question = { text: this.fact.text };
    const raised = this.multiplier !== MULTIPLIERS[this.round - 1] && this.round > 0;
    const opener = this.round === this.facts.length - 1 ? 'bluffFinal' : 'bluffDouble';
    const spoken = raised ? this.ctx.say(opener, question) : this.ctx.say(question);
    this.collect(LIE_MS + spoken, () => this.startVote());
  }

  private startVote() {
    this.phase = 'vote';
    this.lies.openVote();
    this.ctx.sfx('whoosh');
    this.collect(VOTE_MS + this.ctx.say('bluffVote'), () => this.startReveal());
  }

  private startReveal() {
    this.phase = 'reveal';
    this.ctx.music('none');
    this.lies.play(this.step, {
      truthPoints: TRUTH_POINTS * this.multiplier,
      foolPoints: FOOL_POINTS * this.multiplier,
      lines: {
        truth: 'bluffTruth', allRight: 'bluffAllRight', someRight: 'bluffSomeRight', noneRight: 'bluffNoneRight',
        lie: 'bluffLie', liar: 'bluffLiar', robotLie: 'bluffRobotLie',
      },
      award: (p, points) => this.scores.award(p, points),
    }, () => this.showScores());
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
    this.scores.finale(this.ctx, this.step, 'bluffWinner', 'bluffLoser');
  }

  protected isDone(player: Player) {
    return this.phase === 'vote' ? this.lies.hasVoted(player) : this.lies.hasLied(player);
  }

  action(player: Player, action: string, value: unknown) {
    const accepted =
      (this.phase === 'lie' && action === 'lie' && this.lies.submit(player, value)) ||
      (this.phase === 'lie' && action === 'suggest' && this.lies.suggest(player)) ||
      (this.phase === 'vote' && action === 'vote' && this.lies.vote(player, value));
    if (accepted) this.submitted();
  }

  autoplay(player: Player) {
    if (Math.random() > 0.3) return;
    if (this.phase === 'lie') this.action(player, 'lie', pick([...this.fact.decoys, ...VIRTUAL_LIES]));
    else if (this.phase === 'vote') this.action(player, 'vote', pick(this.lies.votable(player)));
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    const round = { id: 'round', label: 'Wins the round', player: true };
    return [...(this.phase === 'scores' ? [] : [round]), { id: 'game', label: 'Wins the game', player: true }];
  }

  dev(action: string, winner?: Player) {
    if (!winner) return;
    this.stop();
    this.ctx.music('none');
    if (this.phase !== 'scores') this.scores.fakeRound(winner, TRUTH_POINTS * this.multiplier);
    if (action === 'round') {
      this.showScores();
      return;
    }
    this.scores.putFirst(winner, FOOL_POINTS);
    this.round = this.facts.length - 1;
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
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
        ...this.lies.tv(),
        ...this.scores.tv(),
      },
    };
  }

  playerView(player: Player): SceneView<BluffPhone> {
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: { text: this.fact.text, ...this.lies.phone(player), ...this.scores.phone(player) },
    };
  }
}

export const bluff: GameDefinition<Fact[]> = {
  id: 'bluff',
  name: 'Bluff Facts',
  tagline: 'Invent a lie. Spot the truth.',
  inspiredBy: 'Fibbage',
  min: 3,
  max: 10,
  minutes: 10,
  party: 'rivals',
  tags: ['kids', 'lies', 'quiz'],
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
