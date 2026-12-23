export type ItemId = 'double' | 'remote' | 'ticket' | 'magnet' | 'banana' | 'glove' | 'swap' | 'sandwich' | 'umbrella';

export interface Item {
  id: ItemId;
  name: string;
  does: string;
  price: number;
  /** Needs the name of another player. */
  aimed?: boolean;
  /** Works by itself when it is needed. */
  passive?: boolean;
}

export const STEAL = 5;
export const PULL = 3;

export const ITEMS: Item[] = [
  { id: 'double', name: 'Second die', does: 'Roll two dice.', price: 4 },
  { id: 'remote', name: 'Remote control', does: 'Choose your number, from 1 to 10.', price: 7 },
  { id: 'ticket', name: 'Bus ticket', does: 'Ride to the trophy, then roll.', price: 10 },
  { id: 'magnet', name: 'Magnet', does: `Take ${PULL} coins from everybody you pass.`, price: 4 },
  { id: 'banana', name: 'Banana peel', does: 'Leave it here. Whoever passes slips.', price: 3 },
  { id: 'glove', name: 'Sticky glove', does: `Steal ${STEAL} coins from somebody.`, price: 5, aimed: true },
  { id: 'swap', name: 'Swap machine', does: 'Swap places with somebody.', price: 6, aimed: true },
  { id: 'sandwich', name: 'Bad sandwich', does: 'Halves the roll of somebody.', price: 4, aimed: true },
  { id: 'umbrella', name: 'Umbrella', does: 'Stops the next trap or trick. Works by itself.', price: 4, passive: true },
];
export const itemOf = (id: ItemId) => ITEMS.find((i) => i.id === id)!;

export type Slice = 'ten' | 'item' | 'lose' | 'five' | 'swap' | 'pay' | 'three' | 'nothing';
/** Clockwise, from the top of the wheel. */
export const WHEEL: { id: Slice; label: string }[] = [
  { id: 'ten', label: '+10' }, { id: 'lose', label: '-5' }, { id: 'item', label: 'Gift' }, { id: 'three', label: '+3' },
  { id: 'swap', label: 'Swap' }, { id: 'five', label: '+5' }, { id: 'pay', label: 'Pay all' }, { id: 'nothing', label: 'Air' },
];

export type FormatId = 'race' | 'survive' | 'best' | 'fastest' | 'bet' | 'one' | 'teams';

export interface Format {
  id: FormatId;
  name: string;
  /** How it works, for the TV and the phones. */
  how: string;
  /** Number of tiny challenges, at most. */
  games: number;
  min: number;
}

export const RACE_GOAL = 4;

export const FORMATS: Format[] = [
  { id: 'race', name: 'Speed Race', how: `Be the first to win ${RACE_GOAL} challenges. Do not wait for the others.`, games: 14, min: 2 },
  { id: 'survive', name: 'Last One Standing', how: 'Fail once and you are out. It gets faster every time.', games: 6, min: 2 },
  { id: 'best', name: 'Best of Three', how: 'Win the most of 3 challenges. The fastest wins a tie.', games: 3, min: 2 },
  { id: 'fastest', name: 'Quick Thumbs', how: 'In every challenge, only the fastest two win something good.', games: 4, min: 2 },
  { id: 'bet', name: 'Bet on Yourself', how: 'Bet your own coins. Win 2 of 3 challenges to double them.', games: 3, min: 2 },
  { id: 'one', name: 'All Against One', how: 'The leader plays against the average of all the others.', games: 4, min: 3 },
  { id: 'teams', name: 'Two Teams', how: 'The team with the best average wins the coins.', games: 4, min: 4 },
];
export const formatOf = (id: FormatId) => FORMATS.find((f) => f.id === id)!;

export type AwardId = 'champion' | 'unlucky' | 'walker' | 'spender';
export const AWARDS: Record<AwardId, { name: string; for: string }> = {
  champion: { name: 'The Champion', for: 'won the most challenges' },
  unlucky: { name: 'The Unluckiest', for: 'lost the most coins' },
  walker: { name: 'The Longest Walk', for: 'moved the most spaces' },
  spender: { name: 'The Best Customer', for: 'spent the most in the shop' },
};
