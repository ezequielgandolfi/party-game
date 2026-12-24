import type { Sfx } from '../../shared/protocol.ts';
import type { Gesture } from './view.ts';

interface Minigame {
  gesture: Gesture;
  /** What Norbert shouts. */
  shouts: [string, string, string];
  /** How long it takes at the first speed. */
  ms: number;
  n?(level: number): number;
  /** It always lasts until the end, so nobody can be faster. */
  steady?: boolean;
  /** The sound of the accident. */
  sfx: Sfx;
}

const half = (level: number) => level >> 1;

export const MINIGAMES = {
  bear: { gesture: 'fast', shouts: ['Outrun the bear!', 'Run! It is a bear!', 'The bear is faster! Tap!'], ms: 5500, n: (l) => 10 + l, sfx: 'roar' },
  scissors: { gesture: 'fast', shouts: ['Run with scissors!', 'Left, right, left, right!', 'Win the scissors race!'], ms: 5500, n: (l) => 8 + l, sfx: 'chop' },
  button: { gesture: 'nothing', shouts: ['Do not press it!', 'Leave the button alone!', 'Whatever you do, do not press!'], ms: 4500, steady: true, sfx: 'boom' },
  pole: { gesture: 'nothing', shouts: ['Do not lick the pole!', 'Keep your tongue in!', 'No licking!'], ms: 4500, steady: true, sfx: 'boing' },
  duck: { gesture: 'moment', shouts: ['Duck!', 'Duck when it swings!', 'Mind your head!'], ms: 5500, n: (l) => (l < 3 ? 1 : 2), steady: true, sfx: 'punch' },
  sharks: { gesture: 'moment', shouts: ['Jump the sharks!', 'Jump over them!', 'Sharks! Jump!'], ms: 6000, n: (l) => (l < 2 ? 2 : 3), steady: true, sfx: 'chomp' },
  pool: { gesture: 'calm', shouts: ['Walk! Do not run!', 'No running by the pool!', 'Slowly. The floor is wet!'], ms: 6000, n: () => 5, sfx: 'splash' },
  wasps: { gesture: 'right', shouts: ['Swat the wasps!', 'Wasps! Tap them twice!', 'Get them off me! I mean, you!'], ms: 6500, n: (l) => Math.min(4, 2 + half(l + 1)), sfx: 'buzzing' },
  avalanche: { gesture: 'right', shouts: ['Shut the windows!', 'Avalanche! Close everything!', 'Snow is coming! Shut them all!'], ms: 5500, n: (l) => 4 + l, sfx: 'storm' },
  sick: { gesture: 'rub', shouts: ['Clean it up!', 'Who did this? Wipe it!', 'Rub it all away!'], ms: 6000, sfx: 'slime' },
  mustard: { gesture: 'trace', shouts: ['Mustard, please!', 'Follow the line!', 'Decorate the sausage!'], ms: 6000, n: (l) => 1 + half(l), sfx: 'slime' },
  toast: { gesture: 'careful', shouts: ['Rescue the toast!', 'Get the toast out! Touch nothing!', 'Careful with that fork!'], ms: 6500, sfx: 'zap' },
  edge: { gesture: 'place', shouts: ['Get back from the edge!', 'Pull them back!', 'The cliff is breaking! Pull!'], ms: 6000, n: (l) => (l < 3 ? 3 : 4), sfx: 'fall' },
  dynamite: { gesture: 'place', shouts: ['Give it to the goose!', 'The goose wants the dynamite!', 'Dynamite! To the goose, quickly!'], ms: 5500, n: (l) => (l < 2 ? 3 : 4), sfx: 'boom' },
  balloons: { gesture: 'place', shouts: ['Hold the balloons!', 'Lead the strings to the hand!', 'Do not lose the balloons!'], ms: 6500, n: (l) => 2 + half(l), sfx: 'whistle' },
  fish: { gesture: 'flick', shouts: ['Flick the fish away!', 'They are eating your toes! Flick!', 'Hungry fish! Get rid of them!'], ms: 6000, n: (l) => 3 + half(l), sfx: 'chomp' },
  leaks: { gesture: 'hold', shouts: ['Plug the leaks!', 'A finger on every hole!', 'The boat is leaking! Hold them all!'], ms: 6000, n: (l) => (l < 2 ? 2 : 3), sfx: 'splash' },
  dive: { gesture: 'hold', shouts: ['Hit the pool!', 'Hold, then let go!', 'Aim for the water!'], ms: 5500, sfx: 'boing' },
  marshmallow: { gesture: 'hold', shouts: ['Toast the marshmallow!', 'Not too hot! Not too cold!', 'Golden brown, please!'], ms: 7000, sfx: 'sizzle' },
  hammer: { gesture: 'spin', shouts: ['Spin the hammer!', 'Round and round! Faster!', 'Swing it in circles!'], ms: 6000, n: (l) => 3 + half(l), sfx: 'clang' },
  salmon: { gesture: 'move', shouts: ['Catch the salmon!', 'Dinner is falling! Catch it!', 'Do not drop a fish!'], ms: 6500, n: (l) => 2 + half(l), steady: true, sfx: 'roar' },
  downhill: { gesture: 'move', shouts: ['Mind the trees!', 'Steer! Those are trees!', 'Do not hug a tree!'], ms: 6000, n: (l) => (l < 3 ? 3 : 4), steady: true, sfx: 'crash' },
  piano: { gesture: 'move', shouts: ['Look out above!', 'Get out of the shadow!', 'Pianos! Move!'], ms: 6000, n: (l) => (l < 3 ? 2 : 3), steady: true, sfx: 'piano' },
  dolphin: { gesture: 'balance', shouts: ['Stay on the dolphin!', 'Do not fall off!', 'Keep your balance!'], ms: 5500, steady: true, sfx: 'splash' },
} satisfies Record<string, Minigame>;

export type MinigameId = keyof typeof MINIGAMES;
export const IDS = Object.keys(MINIGAMES) as MinigameId[];
export const minigame = (id: MinigameId): Minigame => MINIGAMES[id];

/** Everything that Norbert can shout, to record it before the game. */
export const SHOUTS = Object.values(MINIGAMES).flatMap((m) => m.shouts);

/** Recent mini-games stay away for this many rounds. After that, they can come back. */
const REST = 8;

/** Chooses at random. New mini-games come up more often, and the same gesture never comes twice in a row. */
export function chooseNext(played: readonly MinigameId[]): MinigameId {
  const last = played[played.length - 1];
  const open = IDS.filter((id) => !played.slice(-REST).includes(id) && (!last || minigame(id).gesture !== minigame(last).gesture));
  const tickets = open.flatMap((id) => (played.includes(id) ? [id] : [id, id, id, id]));
  return tickets[Math.floor(Math.random() * tickets.length)];
}
