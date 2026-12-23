import type { AccusationPhone, AccusationTv } from '../games/common/view.ts';
import type { Player } from './game.ts';

export const NOBODY = 'nobody';

interface Options {
  /** Voters may also accuse nobody. */
  nobody?: boolean;
  /** Voters may accuse themselves. */
  self?: boolean;
}

/** Everybody secretly accuses one player. Nothing here tells the TV who was accused until the votes are shown. */
export class Accusation {
  private votes = new Map<Player, string>();

  constructor(readonly suspects: Player[], readonly voters: Player[], private options: Options = {}) {}

  private may = (voter: Player, id: unknown) =>
    id === NOBODY ? Boolean(this.options.nobody) : this.suspects.some((s) => s.id === id && (s !== voter || this.options.self));

  isDone = (player: Player) => this.votes.has(player) || !this.voters.includes(player);

  /** A vote is final. */
  vote(player: Player, id: unknown): boolean {
    if (this.isDone(player) || !this.may(player, id)) return false;
    this.votes.set(player, id as string);
    return true;
  }

  against = (id: string) => this.voters.filter((v) => this.votes.get(v) === id);

  /** Whoever has the most votes: several after a tie, and none without any vote. It can include `NOBODY`. */
  most(): string[] {
    const ids = [...this.suspects.map((s) => s.id), ...(this.options.nobody ? [NOBODY] : [])];
    const top = Math.max(0, ...ids.map((id) => this.against(id).length));
    return top ? ids.filter((id) => this.against(id).length === top) : [];
  }

  phone = (player: Player): AccusationPhone => ({
    suspects: this.voters.includes(player) ? this.suspects.filter((s) => this.may(player, s.id)).map((s) => s.id) : [],
    nobody: Boolean(this.options.nobody),
    vote: this.votes.get(player),
  });

  /** Only who has voted, until `shown`. */
  tv = (shown: boolean): AccusationTv => ({
    suspects: this.suspects.map((s) => ({ id: s.id, by: shown ? this.against(s.id).map((v) => v.id) : [] })),
    nobody: this.options.nobody ? (shown ? this.against(NOBODY).map((v) => v.id) : []) : undefined,
    voted: this.voters.filter((v) => this.votes.has(v)).map((v) => v.id),
    waiting: this.voters.filter((v) => !this.votes.has(v)).map((v) => v.id),
    shown,
  });
}
