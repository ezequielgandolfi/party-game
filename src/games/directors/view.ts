import type { OffersPhone, ScorePhone, ScoresTv } from '../common/view.ts';

export type Dept = 'marketing' | 'accounts' | 'legal' | 'research' | 'catering' | 'security';
export const DEPTS: Record<Dept, string> = {
  marketing: 'Marketing', accounts: 'Accounts', legal: 'Legal', research: 'Research', catering: 'Catering', security: 'Security',
};

export type Card = 'takeover' | 'cousin' | 'veto' | 'scandal' | 'press' | 'leak';
export const CARDS: Record<Card, { name: string; text: string }> = {
  takeover: { name: 'Hostile takeover', text: 'Take the place of a department in this deal.' },
  cousin: { name: 'My cousin works there', text: 'Swap a department in this deal for another one.' },
  veto: { name: 'Veto', text: 'The time is up at once: a third of the value is gone. In the last chance, the deal is dead.' },
  scandal: { name: 'Scandal', text: 'The deal loses a quarter of its value.' },
  press: { name: 'Good press', text: 'The deal gains a quarter of its value. The chair decides who gets it.' },
  leak: { name: 'Leak', text: 'The TV shows the fattest envelope of this deal, with names.' },
};

export type Note = 'sign' | 'refuse' | 'choose' | 'card' | 'quiet' | 'later';
export const NOTES: Record<Note, string> = {
  sign: 'Sign it', refuse: 'Refuse it', choose: 'Choose me', card: 'Use a card', quiet: 'Use no cards', later: 'For later',
};
/** `void`: they never had the chance to keep the promise or to break it. */
export type Verdict = 'kept' | 'broken' | 'void';

export type Role = 'chair' | 'listed' | 'out';
export type RoundStage = 'chair' | 'deal' | 'bargain' | 'closing' | 'card' | 'drop' | 'signed' | 'lost';

export interface SeatView {
  id: string;
  dept: Dept;
  role: Role;
  cards: number;
  /** Only with a place in the contract. */
  share?: number;
  signed: boolean;
  refused: boolean;
  /** Got a card, because the deal brought no money. */
  consoled: boolean;
}

export interface ShowView {
  kind: Card | 'drop' | 'lost';
  by?: string;
  title: string;
  text: string;
  /** Only for a leak that found something. */
  envelope?: { from: string; to: string; amount: number; note: Note };
}

export interface DirectorsRoundTv {
  stage: RoundStage;
  number: number;
  of: number;
  chair: string;
  /** Empty until it's on the table. */
  deal?: string;
  value: number;
  /** How many of the listed departments have to sign. */
  need: number;
  seats: SeatView[];
  lastChance: boolean;
  show?: ShowView;
  prices: number[];
  /** How many envelopes changed hands. Only once the deal is over. */
  envelopes?: number;
}

export interface MeetTv { directors: { id: string; dept: Dept }[]; start: number }

export interface BribeView {
  from: string;
  to: string;
  amount: number;
  note: Note;
  deal: number;
  verdict?: Verdict;
  why?: string;
}

export interface AwardView { title: string; id: string; text: string }

export interface AuditTv {
  stage: 'open' | 'clean' | 'small' | 'paid' | 'verdict' | 'titles';
  /** The envelopes on the table right now. */
  bribes: BribeView[];
  number: number;
  of: number;
  balances: { id: string; money: number }[];
  titles: AwardView[];
}

export type DirectorsTv = DirectorsRoundTv | MeetTv | AuditTv | ScoresTv;

export interface HandView {
  card: Card;
  playable: boolean;
  /** What to choose before playing it. */
  options: { value: string; label: string }[];
}

export interface DirectorsPhone extends ScorePhone {
  stage: RoundStage;
  dept: Dept;
  role: Role;
  money: number;
  chair: string;
  deal: string;
  value: number;
  need: number;
  /** Changes with every new contract, so nobody signs an old one. */
  version: number;
  complete: boolean;
  people: { id: string; dept: Dept; role: Role; share?: number; signed: boolean; refused: boolean }[];
  offers: OffersPhone;
  hand: HandView[];
  lastChance: boolean;
  /** After the deal. */
  gained: number;
  newCard?: Card;
}
