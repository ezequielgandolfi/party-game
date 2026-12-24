export const CHEATS = ['swap', 'sleeve', 'twin', 'peek', 'drop', 'steal', 'count'] as const;
export type Cheat = (typeof CHEATS)[number];
export type Claim = Cheat | 'nothing';

/** For the buttons on the phone and for the TV. */
export const CLAIMS: Record<Claim, string> = {
  swap: 'Swapped his open card',
  sleeve: 'Card from his sleeve',
  twin: 'A card that exists twice',
  peek: 'Peeked at the deck',
  drop: 'Dropped a card',
  steal: 'Took somebody\'s chip',
  count: 'Counted wrong',
  nothing: 'Nothing. He was honest',
};
export const TOLD: Record<Claim, string> = {
  swap: 'He swapped his open card',
  sleeve: 'He had a card up his sleeve',
  twin: 'One of his cards exists twice',
  peek: 'He peeked at the deck',
  drop: 'He dropped a card under the table',
  steal: 'He took a chip that was not his',
  count: 'He counted wrong on purpose',
  nothing: 'He did not cheat at all',
};

export const STAKES = [10, 20, 50];
export const CATCH_BONUS = 30;
export const WRONG_COST = 20;
export const HONEST_BONUS = 10;
export const STOLEN = 10;

export type Outcome = 'caught' | 'natural' | 'win' | 'tie' | 'lose' | 'bust';

export interface HouseSeat {
  id: string;
  chips: number;
  stake: number;
  cards: number[];
  /** Has nothing left to decide in this stage. */
  done: boolean;
  claim?: Claim;
  outcome?: Outcome;
  /** Chips won or lost in this hand. */
  gained?: number;
}

export interface HouseView {
  stage: 'stake' | 'play' | 'turn' | 'call' | 'result';
  hand: number;
  hands: number;
  seats: HouseSeat[];
  /** Norbert's cards. The second one is closed until his turn. */
  norbert: (number | null)[];
  /** What he says that they are worth. */
  claimed?: number;
  /** The last thing his arm did, which the TV shows once. Some of it is innocent. */
  act: { n: number; kind?: Cheat | 'tap' | 'wipe'; victim?: string };
  truth?: Claim;
}

export interface HousePhone {
  stage: HouseView['stage'];
  hand: number;
  me: HouseSeat;
  done: boolean;
  claim?: Claim;
  truth?: Claim;
}
