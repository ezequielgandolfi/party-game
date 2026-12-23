export type GameId = 'bluff' | 'ship';

export interface PublicPlayer {
  id: string;
  name: string;
  nick: string;
  look: number;
  junior: boolean;
  connected: boolean;
  vip: boolean;
}

/** Remaining time instead of an absolute date, so device clocks never matter. */
export interface TimerView {
  endsIn: number;
  total: number;
}

export interface GameInfo {
  id: GameId;
  name: string;
  tagline: string;
  min: number;
  max: number;
}

/** `scene` identifies a screen: clients rebuild it when the value changes and update it in place otherwise. */
export interface SceneView<D = any> {
  scene: string;
  timer?: TimerView;
  data: D;
}

export interface UpdateView {
  state: 'available' | 'working' | 'failed';
  version: string;
  step?: string;
}

export interface TvState {
  t: 'state';
  version: string;
  update?: UpdateView;
  room: string;
  joinUrl: string;
  qr: string;
  game: GameId | 'lobby';
  players: PublicPlayer[];
  games: GameInfo[];
  view: SceneView;
}

export interface PhoneState {
  t: 'state';
  version: string;
  room: string;
  game: GameId | 'lobby' | 'waiting';
  me: PublicPlayer;
  players: PublicPlayer[];
  games: GameInfo[];
  canSkip: boolean;
  view: SceneView;
}

export interface Clip {
  text: string;
  ms: number;
  file?: string;
}

export type Sfx =
  | 'join' | 'leave' | 'tick' | 'tock' | 'timeup' | 'submit' | 'whoosh' | 'pop' | 'drumroll' | 'stamp'
  | 'truth' | 'fanfare' | 'fall' | 'piano' | 'start' | 'good' | 'damage' | 'alarm' | 'boom' | 'warp'
  | 'levelup';

export type Music = 'lobby' | 'think' | 'ship' | 'none';

export type ToTv =
  | TvState
  | { t: 'say'; clips: Clip[] }
  | { t: 'sfx'; name: Sfx }
  | { t: 'music'; name: Music }
  | { t: 'notice'; message: string };

export type ToPhone =
  | PhoneState
  | { t: 'joined'; token: string; room: string }
  | { t: 'error'; code: 'no-room' | 'full' | 'bad-name' | 'rejected'; message: string }
  | { t: 'buzz'; ms: number };

export type FromClient =
  | { t: 'tv'; room?: string }
  | { t: 'update' }
  | { t: 'join'; room: string; name?: string; token?: string }
  | { t: 'act'; a: string; v?: unknown };
