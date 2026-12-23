import type { PodiumPhone, PodiumTv } from '../games/common/view.ts';
import type { LineKey } from '../narration/lines.ts';
import type { GameContext, Player, Step } from './game.ts';
import { nameOf } from './narrator.ts';

export interface Place {
  player: Player;
  place: number;
  note?: string;
}

/** The end of a game without points: announces the winner, then drops a piano on whoever is last. */
export class Podium {
  private falling?: string;
  private squashed?: string;

  /** `places` starts with the winner. */
  constructor(private places: Place[], private headline?: string) {}

  start(ctx: GameContext, step: Step, winner: LineKey, loser: LineKey) {
    ctx.music('none');
    ctx.sfx('fanfare');
    const last = this.places[this.places.length - 1];
    const spoken = ctx.say(winner, ...this.places.filter((p) => p.place === 1).map((p) => nameOf(p.player)));
    ctx.push();
    if (last.place === 1) return;
    step.after(spoken + 800, () => {
      this.falling = last.player.id;
      ctx.say(loser);
      ctx.sfx('fall');
      step.after(1700, () => {
        this.squashed = last.player.id;
        ctx.sfx('piano');
        ctx.push();
      });
      ctx.push();
    });
  }

  tv(): PodiumTv {
    const places = this.places.map(({ player, place, note }) => ({ id: player.id, place, note }));
    return { places, headline: this.headline, falling: this.falling, squashed: this.squashed };
  }

  phone(player: Player): PodiumPhone {
    const { place, note } = this.places.find((p) => p.player === player)!;
    return { place, note };
  }
}
