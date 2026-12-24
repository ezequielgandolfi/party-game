export interface ScoreView {
  id: string;
  score: number;
  gained: number;
}

export interface ScoresTv {
  scores: ScoreView[];
  falling?: string;
  squashed?: string;
}

export interface ScorePhone {
  score: number;
  rank: number;
  gained: number;
}

export interface RecordView {
  id: string;
  best: number;
  beaten: boolean;
  /** Completes "Ana ...", such as "survived 3 of 24". */
  note: string;
}

/** The end of a game that keeps records, also for 1 player. */
export interface FinalTv extends ScoresTv {
  records: RecordView[];
}
export interface FinalPhone extends ScorePhone {
  record: RecordView;
  alone: boolean;
}

export interface OptionView {
  id: number;
  text: string;
}

export interface RevealView extends OptionView {
  stage: 'picked' | 'answer';
  truth: boolean;
  pickers: string[];
  authors: string[];
  robot: boolean;
  points: number;
  /** Points for someone who didn't vote, such as the artist of a drawing that was recognised. */
  bonus?: { id: string; points: number };
}

export interface VotePhone {
  submitted?: string;
  options: (OptionView & { mine: boolean })[];
  voted?: number;
}

export interface PlaceView {
  id: string;
  place: number;
  /** A short extra, such as "3 right". */
  note?: string;
}

/** The end of a game that is about surviving instead of points. */
export interface PodiumTv {
  /** The winner first. */
  places: PlaceView[];
  headline?: string;
  falling?: string;
  squashed?: string;
}

export interface PodiumPhone {
  place: number;
  note?: string;
}

/** A vote for the best texts, as gold and silver medals or for a single favourite. */
export interface BallotPhone {
  options: (OptionView & { mine: boolean })[];
  /** How many this player gives. */
  medals: number;
  /** Option ids, gold first. */
  given?: number[];
}

export interface AccusationPhone {
  /** Whoever this player may accuse. Empty without a vote. */
  suspects: string[];
  nobody: boolean;
  vote?: string;
}

export interface AccusationTv {
  suspects: { id: string; by: string[] }[];
  /** Who accuses nobody, if that is possible. */
  nobody?: string[];
  voted: string[];
  waiting: string[];
  /** Before this, `by` is empty. */
  shown: boolean;
}

export interface OfferView {
  id: number;
  /** The other person: who gets it, or who sent it. */
  who: string;
  amount: number;
  note?: string;
  state: 'open' | 'taken' | 'refused';
}

export interface OffersPhone {
  sent: OfferView[];
  received: OfferView[];
  /** Money that isn't in an open offer. */
  free: number;
}
