import type { BallotPhone } from '../games/common/view.ts';
import type { Player } from './game.ts';

export interface Candidate {
  id: number;
  text: string;
  /** They can't vote for it. */
  authors: Player[];
}

/** A vote for the best texts. Each voter gives one medal of each value, the best first. */
export class Ballot<T extends Candidate> {
  private votes = new Map<Player, number[]>();

  constructor(readonly options: T[], private values: number[], private voters: Player[]) {}

  private votable = (player: Player) => this.options.filter((o) => !o.authors.includes(player));

  medalsOf = (player: Player) => (this.voters.includes(player) ? Math.min(this.values.length, this.votable(player).length) : 0);

  isDone = (player: Player) => this.votes.has(player) || !this.medalsOf(player);

  vote(player: Player, value: unknown): boolean {
    if (this.isDone(player) || !Array.isArray(value) || value.length !== this.medalsOf(player)) return false;
    const allowed = this.votable(player).map((o) => o.id);
    if (new Set(value).size !== value.length || !value.every((id) => allowed.includes(id))) return false;
    this.votes.set(player, value);
    return true;
  }

  /** Who gave this option a medal: 0 is gold. */
  givers = (option: T, medal = 0) => this.voters.filter((p) => this.votes.get(p)?.[medal] === option.id);

  points = (option: T) => this.values.reduce((sum, value, i) => sum + value * this.givers(option, i).length, 0);

  /** The options with the most points. Several if it's a tie, and none without votes. */
  best(): T[] {
    const most = Math.max(...this.options.map(this.points));
    return most ? this.options.filter((o) => this.points(o) === most) : [];
  }

  phone(player: Player): BallotPhone {
    return {
      options: this.options.map(({ id, text, authors }) => ({ id, text, mine: authors.includes(player) })),
      medals: this.medalsOf(player),
      given: this.votes.get(player),
    };
  }
}
