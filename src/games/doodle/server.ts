import type { Game, GameContext, GameDefinition, Player } from '../../server/game.ts';
import { LieRound } from '../../server/lies.ts';
import { pick, shuffle } from '../../server/random.ts';
import { Scoreboard } from '../../server/scoreboard.ts';
import { TimedGame } from '../../server/timed.ts';
import { markUsed, pickUnused } from '../../server/used.ts';
import { COLORS, editDrawing, type Stroke } from '../../shared/drawing.ts';
import type { DevAction, SceneView } from '../../shared/protocol.ts';
import { PROMPTS, type Prompt } from './prompts.ts';
import type { DoodlePhone, DoodleTv } from './view.ts';

const MAX_PLAYERS = 8;
const TRUTH_POINTS = 1000;
const FOOL_POINTS = 500;
const ARTIST_POINTS = 500;
const DRAW_MS = 110_000;
const TITLE_MS = 50_000;
const VOTE_MS = 35_000;

/** How often everybody draws, and how many times the scores show in between. Large groups draw once to keep it short. */
const plan = (players: number) => (players <= 3 ? { draws: 3, parts: 1 } : players <= 6 ? { draws: 2, parts: 1 } : { draws: 1, parts: 2 });
const MAX_PROMPTS = Math.max(...Array.from({ length: MAX_PLAYERS + 1 }, (_, n) => plan(n).draws * n));

type Phase = 'intro' | 'draw' | 'title' | 'vote' | 'reveal' | 'scores' | 'final';

interface Drawing {
  artist: Player;
  prompt: Prompt;
  strokes: Stroke[];
  finished: boolean;
}

/** For virtual players: a few curly lines. */
function scribble(): Stroke {
  const [cx, cy, size] = [150 + Math.random() * 300, 150 + Math.random() * 300, 40 + Math.random() * 110];
  const [turns, squash] = [1 + Math.random() * 3, 0.5 + Math.random()];
  const p = Array.from({ length: 40 }, (_, i) => {
    const angle = (i / 40) * turns * 2 * Math.PI;
    return [cx + Math.cos(angle) * size * (1 - i / 80), cy + Math.sin(angle * squash) * size].map(Math.round);
  });
  return { c: Math.floor(Math.random() * COLORS.length), w: Math.random() < 0.7 ? 0 : 1, p: p.flat() };
}

class DoodleGame extends TimedGame implements Game {
  private phase: Phase = 'intro';
  private drawRound = -1;
  private drawings: Drawing[] = [];
  /** What to show before each scoreboard, for the drawings made in this round. */
  private parts: Drawing[][] = [];
  private current?: Drawing;
  private shown = 0;
  private lies?: LieRound;
  private scores: Scoreboard;
  private plan: ReturnType<typeof plan>;

  constructor(ctx: GameContext, private prompts: Prompt[]) {
    super(ctx);
    this.scores = new Scoreboard(ctx.players);
    this.plan = plan(ctx.players.length);
  }

  /** The last drawings before the final scores are worth double. */
  private get multiplier() {
    return this.lastDraw && this.parts.length <= 1 ? 2 : 1;
  }

  private get lastDraw() {
    return this.drawRound >= this.plan.draws - 1;
  }

  start() {
    this.ctx.music('none');
    this.ctx.sfx('start');
    this.step.after(this.ctx.say('doodleIntro') + 1000, () => this.startDrawing());
  }

  private startDrawing() {
    this.phase = 'draw';
    this.drawRound++;
    this.shown = 0;
    const { players } = this.ctx;
    this.drawings = players.map((artist, i) => ({
      artist, prompt: this.prompts[this.drawRound * players.length + i], strokes: [], finished: false,
    }));
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.collect(DRAW_MS + this.ctx.say(this.drawRound ? 'doodleAgain' : 'doodleDraw'), () => this.hangDrawings());
  }

  private hangDrawings() {
    this.drawings = shuffle(this.drawings.filter((d) => d.strokes.length));
    const size = Math.max(1, Math.ceil(this.drawings.length / this.plan.parts));
    this.parts = [];
    for (let i = 0; i < this.drawings.length || !i; i += size) this.parts.push(this.drawings.slice(i, i + size));
    this.scores.newRound();
    this.nextDrawing();
  }

  private nextDrawing() {
    this.current = this.parts[0].shift();
    if (!this.current) {
      this.showScores();
      return;
    }
    this.shown++;
    this.phase = 'title';
    const { artist, prompt } = this.current;
    this.lies = new LieRound(this.ctx, prompt, this.ctx.players.filter((p) => p !== artist));
    this.ctx.music('think');
    this.ctx.sfx('whoosh');
    this.collect(TITLE_MS + this.ctx.say('doodleTitle'), () => this.startVote());
  }

  private startVote() {
    this.phase = 'vote';
    this.lies!.openVote();
    this.ctx.sfx('whoosh');
    this.collect(VOTE_MS + this.ctx.say('doodleVote'), () => this.startReveal());
  }

  private startReveal() {
    this.phase = 'reveal';
    this.ctx.music('none');
    this.lies!.play(this.step, {
      truthPoints: TRUTH_POINTS * this.multiplier,
      foolPoints: FOOL_POINTS * this.multiplier,
      lines: {
        truth: 'doodleTruth', allRight: 'doodleAllRight', someRight: 'doodleSomeRight', noneRight: 'doodleNoneRight',
        lie: 'doodleLie', liar: 'doodleLiar', robotLie: 'doodleRobotLie',
      },
      award: (p, points) => this.scores.award(p, points),
      bonus: { player: this.current!.artist, points: ARTIST_POINTS * this.multiplier },
    }, () => this.nextDrawing());
  }

  private showScores() {
    this.phase = 'scores';
    this.parts.shift();
    this.ctx.sfx('whoosh');
    const last = this.lastDraw && !this.parts.length;
    const spoken = last ? 0 : this.ctx.say('doodleScores');
    this.step.after(Math.max(5000, spoken + 1500), () => {
      if (last) this.showFinal();
      else if (this.parts.length) {
        this.scores.newRound();
        this.nextDrawing();
      } else this.startDrawing();
    });
    this.ctx.push();
  }

  private showFinal() {
    this.phase = 'final';
    this.scores.finale(this.ctx, this.step, 'doodleWinner', 'doodleLoser');
  }

  private own = (player: Player) => this.drawings.find((d) => d.artist === player);

  protected isDone(player: Player) {
    if (this.phase === 'draw') return this.own(player)!.finished;
    if (this.current?.artist === player) return true;
    return this.phase === 'vote' ? this.lies!.hasVoted(player) : Boolean(this.lies?.hasLied(player));
  }

  action(player: Player, action: string, value: unknown) {
    if (this.phase === 'draw') {
      const drawing = this.own(player)!;
      if (drawing.finished) return;
      if (action === 'draw') editDrawing(drawing.strokes, value);
      if (action !== 'finish') return;
      if (!drawing.strokes.length) {
        this.ctx.reject(player, 'That is an empty page. Very modern. Draw something.');
        return;
      }
      drawing.finished = true;
      this.submitted();
      return;
    }
    const accepted =
      (this.phase === 'title' && action === 'lie' && this.lies!.submit(player, value)) ||
      (this.phase === 'title' && action === 'suggest' && this.lies!.suggest(player)) ||
      (this.phase === 'vote' && action === 'vote' && this.lies!.vote(player, value));
    if (accepted) this.submitted();
  }

  autoplay(player: Player) {
    if (Math.random() > 0.3) return;
    if (this.phase === 'draw') {
      const drawing = this.own(player)!;
      if (drawing.strokes.length > 4) this.action(player, 'finish', undefined);
      else this.action(player, 'draw', { at: drawing.strokes.length, add: scribble() });
    } else if (this.phase === 'title' && !this.isDone(player)) this.action(player, 'suggest', undefined);
    else if (this.phase === 'vote' && !this.isDone(player)) this.action(player, 'vote', pick(this.lies!.votable(player)));
  }

  devActions(): DevAction[] {
    if (this.phase === 'final') return [];
    return [
      ...(this.phase === 'draw' ? [{ id: 'scribble', label: 'Finish all drawings' }] : []),
      ...(this.phase === 'scores' || this.phase === 'intro' ? [] : [{ id: 'round', label: 'Wins the round', player: true }]),
      { id: 'game', label: 'Wins the game', player: true },
    ];
  }

  dev(action: string, winner?: Player) {
    if (action === 'scribble') {
      this.stop();
      for (const d of this.drawings) while (d.strokes.length < 5) d.strokes.push(scribble());
      this.hangDrawings();
      return;
    }
    if (!winner) return;
    this.stop();
    this.ctx.music('none');
    if (this.phase !== 'scores') this.scores.fakeRound(winner, TRUTH_POINTS);
    if (action === 'round') {
      this.showScores();
      return;
    }
    this.scores.putFirst(winner, FOOL_POINTS);
    this.showFinal();
  }

  canSkip() {
    return this.phase === 'intro' || this.phase === 'scores';
  }

  private scene() {
    if (this.phase === 'intro' || this.phase === 'final') return this.phase;
    return `${this.phase}-${this.drawRound}-${this.shown}`;
  }

  private get onShow() {
    return this.phase === 'title' || this.phase === 'vote' || this.phase === 'reveal';
  }

  tvView(): SceneView<DoodleTv> {
    return {
      scene: this.scene(),
      timer: this.timer(),
      data: {
        drawing: this.shown,
        drawings: this.drawings.length,
        multiplier: this.multiplier,
        artist: this.current?.artist.id,
        strokes: this.onShow ? this.current!.strokes : [],
        done: this.phase === 'intro' ? [] : this.ctx.players.filter((p) => this.isDone(p)).map((p) => p.id),
        options: this.lies?.tv().options ?? [],
        reveal: this.phase === 'reveal' ? this.lies?.tv().reveal : undefined,
        ...this.scores.tv(),
      },
    };
  }

  playerView(player: Player): SceneView<DoodlePhone> {
    const own = this.phase === 'draw' ? this.own(player) : this.onShow && this.current?.artist === player ? this.current : undefined;
    // The artist gets a different screen, because they don't write or vote.
    const watching = own && (this.phase === 'title' || this.phase === 'vote');
    return {
      scene: watching ? `artist-${this.drawRound}-${this.shown}` : this.scene(),
      timer: this.timer(),
      data: {
        prompt: own?.prompt.truth,
        strokes: this.phase === 'draw' && own ? own.strokes : [],
        finished: this.phase === 'draw' && Boolean(own?.finished),
        options: [],
        ...(this.onShow ? this.lies!.phone(player) : {}),
        ...this.scores.phone(player),
      },
    };
  }
}

export const doodle: GameDefinition<Prompt[]> = {
  id: 'doodle',
  name: 'Doodle Bluff',
  tagline: 'Draw something odd. Fake its title.',
  min: 3,
  max: MAX_PLAYERS,
  minutes: 15,
  tags: ['kids', 'draw', 'lies'],
  intro: 'doodleIntro',
  prepare: () => ({ content: pickUnused('doodle', PROMPTS, MAX_PROMPTS), lines: [] }),
  create(ctx, prompts) {
    const { draws } = plan(ctx.players.length);
    markUsed('doodle', prompts.slice(0, draws * ctx.players.length));
    return new DoodleGame(ctx, prompts);
  },
};
