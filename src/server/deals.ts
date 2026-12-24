import type { OfferView, OffersPhone } from '../games/common/view.ts';
import type { Player } from './game.ts';

/** The money of every player. It never goes below zero. */
export class Purses {
  private money = new Map<Player, number>();

  constructor(players: Player[], start: number) {
    for (const p of players) this.money.set(p, start);
  }

  of = (player: Player) => this.money.get(player) ?? 0;

  add(player: Player, amount: number) {
    this.money.set(player, Math.max(0, this.of(player) + amount));
  }

  /** Pays as much as possible, and returns how much that was. Without `to`, the bank gets it. */
  pay(from: Player, to: Player | undefined, amount: number): number {
    const paid = Math.max(0, Math.min(this.of(from), amount));
    this.add(from, -paid);
    if (to) this.add(to, paid);
    return paid;
  }
}

interface Offer {
  id: number;
  from: Player;
  to: Player;
  amount: number;
  note?: string;
  state: OfferView['state'];
}

/** Private offers of money between two phones. Money in an open offer can't be promised to anybody else. */
export class Offers {
  private all: Offer[] = [];
  private nextId = 1;

  constructor(private purses: Purses) {}

  /** What a player has left to offer. */
  free = (player: Player, except?: Player) =>
    this.purses.of(player) - this.open().filter((o) => o.from === player && o.to !== except).reduce((sum, o) => sum + o.amount, 0);

  open = () => this.all.filter((o) => o.state === 'open');

  /** Replaces what the same player offered to the same person and is still open. */
  make(from: Player, to: Player, amount: unknown, note?: string): boolean {
    if (from === to || !Number.isInteger(amount) || (amount as number) < 0 || (amount as number) > this.free(from, to)) return false;
    this.withdraw(from, to);
    this.all.push({ id: this.nextId++, from, to, amount: amount as number, note, state: 'open' });
    return true;
  }

  withdraw(from: Player, to?: Player) {
    this.all = this.all.filter((o) => o.state !== 'open' || o.from !== from || (to && o.to !== to));
  }

  /** Moves the money when the offer is taken, and returns the offer. */
  answer(to: Player, id: unknown, yes: boolean) {
    const offer = this.open().find((o) => o.id === id && o.to === to);
    if (!offer) return undefined;
    offer.state = yes ? 'taken' : 'refused';
    if (yes) this.purses.pay(offer.from, to, offer.amount);
    return offer;
  }

  clear() {
    this.all = [];
  }

  /** Only for the phones of the two people of each offer: nobody else should know about it. */
  phone = (player: Player): OffersPhone => {
    const view = ({ id, from, to, amount, note, state }: Offer): OfferView => ({ id, who: (from === player ? to : from).id, amount, note, state });
    return {
      sent: this.all.filter((o) => o.from === player).map(view),
      received: this.all.filter((o) => o.to === player).map(view),
      free: this.free(player),
    };
  };
}
