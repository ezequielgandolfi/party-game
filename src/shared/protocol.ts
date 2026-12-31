export type GameId =
  | 'bluff' | 'ship' | 'brain' | 'doodle' | 'agents' | 'monster'
  | 'dial' | 'rooms' | 'count' | 'dice' | 'clues' | 'tasks' | 'defuse' | 'sheep'
  | 'words' | 'crumbs' | 'bath' | 'offer' | 'oneword' | 'survey'
  | 'knows' | 'five' | 'costume' | 'closest' | 'skulls' | 'hire' | 'alibi' | 'friends' | 'gifts' | 'funeral' | 'queue' | 'dungeon' | 'lift' | 'quip' | 'story' | 'percent' | 'trolley' | 'snails' | 'train' | 'waiters' | 'board' | 'rent' | 'gremlin' | 'smell' | 'grandma' | 'manor' | 'island' | 'customs' | 'directors' | 'fake' | 'heist' | 'telephone' | 'oneline' | 'shirts' | 'impostor' | 'badnight' | 'village' | 'crime' | 'idea' | 'tunnel' | 'slice' | 'lockedin' | 'disappoint' | 'dogs' | 'nonsense' | 'thinking' | 'stairs' | 'potions' | 'afterdark' | 'desk' | 'overthrow' | 'removals' | 'cake' | 'vending' | 'solitaire' | 'house' | 'adventure' | 'letters' | 'roll' | 'geese' | 'peaks' | 'spot' | 'golf' | 'town' | 'brakes' | 'cellar';

/** Who plays against whom. Every game has exactly one. */
export const PARTIES = {
  rivals: 'All against all',
  together: 'All together',
  teams: 'Teams',
  one: 'One against all',
  hidden: 'Hidden enemy',
  solo: 'Solo',
};
export type Party = keyof typeof PARTIES;

/** What the lead player can filter the games by, in the order of the buttons. */
export const TAGS = {
  kids: 'Good with kids',
  dark: 'Adults',
  lies: 'Bluffing',
  roles: 'Secret roles',
  hide: 'Hide and seek',
  cards: 'Cards',
  dice: 'Dice',
  board: 'Board games',
  money: 'Money',
  risk: 'Push your luck',
  words: 'Words',
  quiz: 'Trivia',
  people: 'About us',
  talk: 'Arguing',
  draw: 'Creative',
  quick: 'Fast hands',
};
export type Tag = keyof typeof TAGS;

/** The orders that the lead player can put the games in. */
export const SORTS = { name: 'A to Z', played: 'Most played', fresh: 'Least played', short: 'Shortest first' };
export type Sort = keyof typeof SORTS;

/** Before the first round, Norbert explains the game, and then everybody waits until the lead player is ready. */
export type Opening = 'explaining' | 'ready';

/** How many avatars there are. Their drawings are in `src/client/lib/avatar.ts`. */
export const LOOK_COUNT = 24;

export interface PublicPlayer {
  id: string;
  name: string;
  nick: string;
  look: number;
  junior: boolean;
  connected: boolean;
  vip: boolean;
  /** Added in dev mode and played by the server. */
  virtual?: boolean;
}

/** Remaining time instead of an absolute date, so device clocks never matter. */
export interface TimerView {
  endsIn: number;
  total: number;
  paused?: boolean;
}

export interface GameInfo {
  id: GameId;
  name: string;
  tagline: string;
  /** The known game that this one resembles. It follows "Inspired by". */
  inspiredBy: string;
  min: number;
  max: number;
  /** How long a game usually takes. */
  minutes: number;
  party: Party;
  tags: Tag[];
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

/** A button in the host page's dev mode. `player` ones also send the chosen player's id. */
export interface DevAction {
  id: string;
  label: string;
  player?: boolean;
}

export interface DevView {
  actions: DevAction[];
  /** Orders that virtual players would be saying out loud. */
  shouts: string[];
}

/** What the lead player's remote points at, and which games it goes through. */
export interface Browse {
  /** The chosen game. While nothing matches the filters, it's the last one. */
  pick: GameId;
  /** The games that match the filters, in order. */
  shown: GameId[];
  favorites: GameId[];
  onlyFavorites: boolean;
  /** Only games for the number of players in the lobby. */
  onlyPlayable: boolean;
  sort: Sort;
}

export interface TvState extends Browse {
  t: 'state';
  version: string;
  update?: UpdateView;
  dev?: DevView;
  room: string;
  joinUrl: string;
  qr: string;
  game: GameId | 'lobby';
  players: PublicPlayer[];
  games: GameInfo[];
  /** Whether the rules of that game are open. Scrolling them comes through `stream`, as 1 or -1. */
  rules: boolean;
  /** Name of a game that waits a moment for its first recordings. */
  starting?: string;
  opening?: Opening;
  /** The lead player paused the game, so nothing moves and nobody can act. */
  paused: boolean;
  view: SceneView;
}

export interface PhoneState extends Browse {
  t: 'state';
  version: string;
  room: string;
  game: GameId | 'lobby' | 'waiting';
  me: PublicPlayer;
  players: PublicPlayer[];
  games: GameInfo[];
  rules: boolean;
  starting?: string;
  opening?: Opening;
  paused: boolean;
  canSkip: boolean;
  view: SceneView;
}

export interface Clip {
  text: string;
  ms: number;
  url?: string;
}

export type Sfx =
  | 'join' | 'leave' | 'tick' | 'tock' | 'timeup' | 'submit' | 'whoosh' | 'pop' | 'drumroll' | 'stamp'
  | 'truth' | 'fanfare' | 'fall' | 'piano' | 'start' | 'good' | 'damage' | 'alarm' | 'boom' | 'warp'
  | 'levelup' | 'roar' | 'chomp' | 'ghost'
  | 'coin' | 'door' | 'card' | 'rattle' | 'shutter' | 'beep' | 'baa' | 'ding'
  | 'paper' | 'lift' | 'overload' | 'organ' | 'chop' | 'clang' | 'trombone'
  | 'applause' | 'boo' | 'tram' | 'crash'
  | 'slime' | 'whistle' | 'punch' | 'robot' | 'dice' | 'stomp' | 'splash'
  | 'creak' | 'sniff' | 'leak' | 'storm' | 'scream' | 'lock'
  | 'till' | 'hammer' | 'latch' | 'bang' | 'click'
  | 'pencil' | 'crumple' | 'sewing'
  | 'howl' | 'church' | 'heartbeat' | 'rooster' | 'siren'
  | 'boing' | 'buzzing' | 'sizzle' | 'zap'
  | 'skid' | 'putt' | 'cup' | 'static' | 'build'
  | 'nibble' | 'slurp' | 'meow' | 'hiss';

export type Music = 'lobby' | 'think' | 'ship' | 'spooky' | 'calm' | 'tense' | 'farm' | 'race' | 'west' | 'sneak' | 'island' | 'swing' | 'lounge' | 'studio' | 'night' | 'noir' | 'mayhem' | 'none';

export type ToTv =
  | TvState
  /** Waits for the previous lines to end, unless `cut` is set. */
  | { t: 'say'; clips: Clip[]; cut?: boolean }
  | { t: 'sfx'; name: Sfx }
  | { t: 'music'; name: Music }
  /** Something that changes too often for the state, such as positions. The current scene gets it. */
  | { t: 'stream'; data: any }
  | { t: 'notice'; message: string };

export type ToPhone =
  | PhoneState
  | { t: 'joined'; token: string; room: string }
  | { t: 'error'; code: 'no-room' | 'full' | 'bad-name' | 'rejected'; message: string }
  | { t: 'buzz'; ms: number };

export type FromClient =
  | { t: 'tv'; room?: string; dev?: boolean }
  | { t: 'dev'; a: string; v?: unknown }
  | { t: 'update' }
  | { t: 'join'; room: string; name?: string; token?: string; look?: number }
  | { t: 'act'; a: string; v?: unknown };
