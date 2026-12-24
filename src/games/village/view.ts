export type Side = 'village' | 'goose';
export type Role = 'villager' | 'friend' | 'gander';
/** What a mayor may do after some goose laws. */
export type Power = 'inspect' | 'peek' | 'hat' | 'banish';

export const TO_WIN: Record<Side, number> = { village: 5, goose: 6 };
/** With this many goose laws, the Grand Gander wins by becoming the clerk. */
export const DANGER = 3;
export const MAX_FAILS = 3;

export const POWER_NAMES: Record<Power, string> = {
  inspect: 'The Feather Check', peek: 'A Peek in the Nest', hat: 'Pass the Hat', banish: 'The Long Walk',
};
export const POWER_TEXTS: Record<Power, string> = {
  inspect: 'The mayor secretly learns the side of one person',
  peek: 'The mayor secretly looks at the next 3 laws',
  hat: 'The mayor chooses who is mayor next',
  banish: 'The mayor sends one person away',
};

/** How many friends of the goose there are, besides the Grand Gander. */
export const friendsFor = (players: number) => (players <= 6 ? 1 : players <= 8 ? 2 : 3);
/** In larger groups, the Grand Gander does not know the friends. */
export const ganderKnows = (players: number) => players <= 6;

/** What each goose law unlocks, from the first to the last. */
export function powersFor(players: number): (Power | undefined)[] {
  if (players <= 6) return [undefined, undefined, 'peek', 'banish', 'banish'];
  if (players <= 8) return [undefined, 'inspect', 'hat', 'banish', 'banish'];
  return ['inspect', 'inspect', 'hat', 'banish', 'banish'];
}

export interface Law {
  id: string;
  side: Side;
  text: string;
}
export type LawView = Pick<Law, 'side' | 'text'>;

/** How many goose laws somebody says they had: the mayor of 3 cards, the clerk of 2. */
export interface Claim {
  goose: number;
  /** They said something else before. */
  changed?: boolean;
}

/** The numbers of goose laws that somebody with `of` cards can claim after this law. */
export const claimsFor = (law: Side, of: number) =>
  Array.from({ length: of + 1 }, (_, i) => i).filter((goose) => (law === 'goose' ? goose > 0 : goose < of));

/** Two honest people never tell stories like these. */
export const clashes = (mayor?: Claim, clerk?: Claim) => !!mayor && !!clerk && clerk.goose !== Math.max(0, mayor.goose - 1);

export interface PowerUse {
  kind: Power;
  target?: string;
  /** What the mayor says about it: a side, or a number of goose laws. */
  said?: Side | number;
}

/** One try to form a council, successful or not. */
export interface Round {
  n: number;
  mayor: string;
  clerk: string;
  yes: string[];
  no: string[];
  passed: boolean;
  law?: Side;
  /** From the top of the pile, after too many failed votes. */
  lucky?: boolean;
  burnt?: boolean;
  mayorClaim?: Claim;
  clerkClaim?: Claim;
  power?: PowerUse;
}

export type Phase = 'intro' | 'roles' | 'pick' | 'vote' | 'votes' | 'check' | 'draw' | 'pass' | 'veto' | 'law' | 'talk' | 'power' | 'reveal' | 'final';
export type Stage = 'suspense' | 'clear' | 'sealed' | 'open' | 'asked' | 'burnt' | 'refused' | 'choosing' | 'looking' | 'told' | 'done' | 'walk' | 'gone';

export interface VillageTv {
  phase: Phase;
  stage?: Stage;
  /** Around the table. */
  order: string[];
  banished: string[];
  /** Everybody knows that these are not the Grand Gander. */
  cleared: string[];
  laws: Record<Side, string[]>;
  powers: (Power | undefined)[];
  fails: number;
  pile: number;
  mayor?: string;
  clerk?: string;
  /** Who has voted, or read their card. */
  done: string[];
  votes?: { yes: string[]; no: string[]; passed: boolean };
  law?: LawView & { lucky: boolean };
  kind?: Power;
  target?: string;
  said?: Side | number;
  /** After the argument, the mayor uses this. */
  coming?: Power;
  rounds: Round[];
}

export interface Prize {
  id: string;
  title: string;
  text: string;
}

export interface EndTv {
  winner: Side;
  how: string;
  /** In the order of the reveal. Those still under their hood have no role. */
  people: { id: string; role?: Role; banished: boolean }[];
  prizes: Prize[];
}

export type Haunt = 'candle' | 'creak' | 'wind' | 'boo';
export interface HauntTv {
  ghost: string;
  what: Haunt;
  /** Only for `boo`. */
  at?: string;
}

export type Mark = 'trust' | 'doubt';

export interface SecretView {
  role: Role;
  /** Other friends of the goose that this player knows. */
  friends: string[];
  gander?: string;
  players: number;
}

export interface VillagePhone {
  phase: Phase;
  stage?: Stage;
  kind?: Power;
  secret: SecretView;
  banished: boolean;
  mayor?: string;
  clerk?: string;
  target?: string;
  /** Everybody else who is still at the table, for the notebook and for ghosts. */
  others: string[];
  marks: Record<string, Mark>;
  danger: boolean;
  fails: number;
  /** Whether this player's own choice has arrived. The screen never says what it was. */
  ready: boolean;
  /** Swaps the buttons, so that nobody learns a vote from where the thumb goes. */
  swap: boolean;
  passed?: boolean;
  law?: Side;
  /** Who can be chosen, or why not. */
  choices?: { id: string; why?: string }[];
  /** Only for whoever holds them. */
  cards?: LawView[];
  mayBurn?: boolean;
  /** Only for the mayor who checks somebody. */
  saw?: Side;
  /** What this player may tell everybody about their cards. */
  claim?: { of: number; options: number[]; said?: number };
  end?: { winner: Side; role: Role; prize?: string };
}
