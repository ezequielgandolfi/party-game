import { Step, type Player } from './game.ts';
import { TimedGame } from './timed.ts';

/** How long to wait for somebody whose phone is gone. */
const GRACE_MS = 6000;

/** The base of games where one player at a time decides. `collect` still works for steps where everybody does. */
export abstract class TurnGame extends TimedGame {
  /** Who has to decide now, if it's only one player. */
  protected active?: Player;
  /** `collect` stops the previous step first, so this is who becomes active after that. */
  private upNext?: Player;
  private grace = new Step(this.ctx.clock);

  /** Waits for one player to decide. The action has to call `stop`. Without one in time, `otherwise` decides. */
  protected waitFor(player: Player, ms: number, otherwise: () => void, clockless = false) {
    this.upNext = player;
    this.ctx.buzz(player, 200);
    const next = () => {
      this.stop();
      otherwise();
    };
    if (clockless) this.collect(ms, next, false, true);
    else this.collectCalmly(ms + this.ctx.talking(), next);
    if (!player.connected) this.giveUpSoon();
  }

  /** Nobody has to wait for a player who is alone, so a phone that sleeps decides nothing. */
  private giveUpSoon() {
    if (this.ctx.players.length > 1 && !this.paused) this.grace.after(GRACE_MS, () => this.step.fire());
  }

  protected pauseClock() {
    super.pauseClock();
    this.grace.cancel();
  }

  protected resumeClock() {
    super.resumeClock();
    if (this.active && !this.active.connected) this.giveUpSoon();
  }

  /** Whether this player can decide now. */
  protected mayAct(player: Player) {
    return this.active === player && this.collecting;
  }

  /** Whoever comes after this player and can play, which may be the same one again. */
  protected after(player: Player, can: (p: Player) => boolean = () => true): Player | undefined {
    const { players } = this.ctx;
    const at = players.indexOf(player);
    return [...players.slice(at + 1), ...players.slice(0, at + 1)].find(can);
  }

  /** Override it for the steps where everybody decides at once. */
  protected isDone(player: Player) {
    return player !== this.active;
  }

  protected stop() {
    super.stop();
    this.active = this.upNext;
    this.upNext = undefined;
    this.grace.cancel();
  }

  presence(player: Player) {
    if (!this.active) super.presence(player);
    else if (player === this.active && this.collecting) {
      if (player.connected) this.grace.cancel();
      else this.giveUpSoon();
    }
  }
}
