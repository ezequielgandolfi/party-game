export type TeamId = 0 | 1;
/** Who a word belongs to. Without a rival team, `rival` isn't used. */
export type Side = TeamId | 'nobody' | 'trap';
export type AgentsMode = 'versus' | 'coop';

export interface TeamView {
  name: string;
  members: string[];
  chief?: string;
  left: number;
}

export interface ClueView {
  text: string;
  count: number;
}

export interface CardView {
  word: string;
  /** Missing while it's still a secret for this screen. */
  side?: Side;
  revealed: boolean;
  /** Players who are pointing at it. */
  votes: string[];
}

export type BoardPhase = 'clue' | 'guess' | 'over';

export interface BoardTv {
  mode: AgentsMode;
  phase: BoardPhase;
  board: number;
  boards: number;
  columns: number;
  teams: TeamView[];
  turn: TeamId;
  clue?: ClueView;
  /** Words that can still be guessed in this turn. */
  guessesLeft: number;
  /** Clues left in a mission of the co-op game, counting the current one. */
  cluesLeft: number;
  cards: CardView[];
  passing: string[];
  /** The word or decision that's about to be locked in. */
  locking?: number;
  winner?: TeamId | 'nobody';
  trapped: boolean;
}

export interface TeamsView {
  teams: TeamView[];
  ready: string[];
  valid: boolean;
}

export interface FinalView {
  mode: AgentsMode;
  teams: TeamView[];
  winner?: TeamId | 'nobody';
  won: number;
  boards: number;
}

export interface AgentsPhoneBoard extends BoardTv {
  team: TeamId;
  chief: boolean;
  myTurn: boolean;
}
