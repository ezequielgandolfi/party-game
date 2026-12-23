import type { ScorePhone, ScoresTv, ScoreView } from '../games/common/view.ts';
import type { LineKey } from '../narration/lines.ts';
import type { GameContext, Player, Step } from './game.ts';
import { nameOf } from './narrator.ts';

export class Scoreboard {
  private total = new Map<Player, number>();
  private gained = new Map<Player, number>();
  private falling?: string;
  private squashed?: string;

  constructor(private players: Player[]) {}

  of(player: Player) {
    return this.total.get(player) ?? 0;
  }

  award(player: Player, points: number) {
    this.total.set(player, this.of(player) + points);
    this.gained.set(player, (this.gained.get(player) ?? 0) + points);
  }

  newRound() {
    this.gained.clear();
  }

  /** For dev mode: replaces whatever happened in this round with a made-up result. */
  fakeRound(winner: Player, points: number) {
    for (const [p, won] of this.gained) this.total.set(p, this.of(p) - won);
    this.gained.clear();
    this.award(winner, points);
    for (const p of this.players) if (p !== winner && Math.random() < 0.5) this.award(p, points / 2);
  }

  /** For dev mode: gives a player just enough to be the only leader. */
  putFirst(player: Player, margin: number) {
    const best = Math.max(0, ...this.players.filter((p) => p !== player).map((p) => this.of(p)));
    if (this.of(player) <= best) this.total.set(player, best + margin);
  }

  ranking(): ScoreView[] {
    return this.players
      .map((p) => ({ id: p.id, score: this.of(p), gained: this.gained.get(p) ?? 0 }))
      .sort((a, b) => b.score - a.score);
  }

  /** Announces the winner, then drops a piano on whoever is last. */
  finale(ctx: GameContext, step: Step, winner: LineKey, loser: LineKey) {
    const ranking = this.ranking();
    const last = ranking[ranking.length - 1];
    const winners = this.players.filter((p) => this.of(p) === ranking[0].score);
    ctx.music('none');
    ctx.sfx('fanfare');
    const spoken = ctx.say(winner, ...winners.map(nameOf));
    ctx.push();
    if (last.score === ranking[0].score) return;
    step.after(spoken + 800, () => {
      this.falling = last.id;
      ctx.say(loser);
      ctx.sfx('fall');
      step.after(1700, () => {
        ctx.sfx('piano');
        this.squashed = last.id;
        ctx.push();
      });
      ctx.push();
    });
  }

  tv(): ScoresTv {
    return { scores: this.ranking(), falling: this.falling, squashed: this.squashed };
  }

  phone(player: Player): ScorePhone {
    const score = this.of(player);
    const rank = this.ranking().findIndex((r) => r.score === score) + 1;
    return { score, rank, gained: this.gained.get(player) ?? 0 };
  }
}
