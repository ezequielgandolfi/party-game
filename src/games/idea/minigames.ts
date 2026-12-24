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
  hair: { gesture: 'fast', shouts: ['Your hair is on fire!', 'Put out your hair!', 'You are on fire! Tap!'], ms: 5500, n: (l) => 10 + l, sfx: 'sizzle' },
  tower: { gesture: 'fast', shouts: ['Climb the tower!', 'Left, right, up you go!', 'To the top! Quickly!'], ms: 5500, n: (l) => 8 + l, sfx: 'fall' },
  coin: { gesture: 'nothing', shouts: ['Leave the coin alone!', 'It is a trap! Hands off!', 'Do not take the coin!'], ms: 4500, steady: true, sfx: 'clang' },
  popups: { gesture: 'nothing', shouts: ['You have won nothing!', 'Do not click anything!', 'It is not a prize! Hands off!'], ms: 4800, steady: true, sfx: 'overload' },
  hurdles: { gesture: 'moment', shouts: ['Jump the fences!', 'Electric fences! Jump!', 'Do not touch the fence!'], ms: 6000, n: (l) => (l < 2 ? 2 : 3), steady: true, sfx: 'zap' },
  train: { gesture: 'moment', shouts: ['Mind the gap!', 'Step in when the door comes!', 'Get on the train, not under it!'], ms: 6000, sfx: 'tram' },
  cannon: { gesture: 'moment', shouts: ['Hit the ship!', 'Fire when the ship is there!', 'You are the cannonball!'], ms: 6000, sfx: 'bang' },
  brake: { gesture: 'moment', shouts: ['Brake before the cliff!', 'Brake! But not yet!', 'Stop after the sign!'], ms: 5500, sfx: 'crash' },
  photo: { gesture: 'moment', shouts: ['Photograph the moose!', 'Wait for the moose!', 'Only the moose! Smile!'], ms: 6000, n: (l) => (l < 2 ? 1 : 2), sfx: 'shutter' },
  goose: { gesture: 'calm', shouts: ['Goose! Freeze when it looks!', 'Walk only when it looks away!', 'Do not let the goose see you!'], ms: 6500, n: (l) => 7 + half(l), sfx: 'scream' },
  burgers: { gesture: 'right', shouts: ['Flip the burgers!', 'Turn the ones that smoke!', 'The burgers are burning!'], ms: 5500, n: (l) => 3 + half(l), sfx: 'sizzle' },
  meteors: { gesture: 'right', shouts: ['Break the meteors!', 'The sky is falling! Tap it!', 'Save the town!'], ms: 6500, n: (l) => 4 + half(l), sfx: 'boom' },
  eggs: { gesture: 'right', shouts: ['Take the good eggs!', 'Fresh eggs only!', 'Not the green ones!'], ms: 6000, n: (l) => 4 + half(l), sfx: 'slime' },
  key: { gesture: 'right', shouts: ['Find the right key!', 'Which key? Quickly!', 'Open the door! The bear is coming!'], ms: 6000, n: (l) => (l < 3 ? 2 : 3), sfx: 'lock' },
  corks: { gesture: 'right', shouts: ['Push the corks back!', 'The volcano is awake! Corks!', 'Keep it closed!'], ms: 6000, n: (l) => 4 + half(l), sfx: 'boom' },
  doors: { gesture: 'remember', shouts: ['Open the panda\'s door!', 'Where was the panda?', 'Find the panda!'], ms: 5500, n: (l) => (l < 3 ? 3 : 4), sfx: 'door' },
  chests: { gesture: 'remember', shouts: ['Follow the coin!', 'Watch the chest with the coin!', 'Where is the coin now?'], ms: 7000, n: (l) => 3 + half(l), sfx: 'creak' },
  potions: { gesture: 'remember', shouts: ['Mix the potion! In order!', 'Remember the colours!', 'Same order! Do not improvise!'], ms: 7000, n: (l) => (l < 3 ? 3 : 4), sfx: 'slime' },
  torch: { gesture: 'move', shouts: ['Who is in the cellar?', 'Find your friend in the dark!', 'Light! Find them!'], ms: 6500, sfx: 'ghost' },
  lawn: { gesture: 'rub', shouts: ['Mow the lawn!', 'Mow! But not the flowers!', 'Cut the grass, spare the flowers!'], ms: 7000, n: (l) => 1 + half(l), sfx: 'stomp' },
  campfire: { gesture: 'rub', shouts: ['Light the campfire!', 'Rub the stick! Faster!', 'It is freezing! Make fire!'], ms: 5500, sfx: 'sizzle' },
  laces: { gesture: 'trace', shouts: ['Tie your shoelaces!', 'Make a nice bow!', 'Laces! The race is starting!'], ms: 6500, sfx: 'fall' },
  heart: { gesture: 'trace', shouts: ['Cut out the heart!', 'Follow the line! It is for grandma!', 'Scissors! Stay on the line!'], ms: 7000, sfx: 'paper' },
  laser: { gesture: 'careful', shouts: ['Steal the painting!', 'Do not touch the lasers!', 'Between the lasers! Slowly!'], ms: 7500, n: (l) => (l < 2 ? 2 : 3), sfx: 'alarm' },
  wires: { gesture: 'place', shouts: ['Connect the wires!', 'Same colour! Quickly!', 'No light! Fix the wires!'], ms: 7000, n: (l) => (l < 3 ? 3 : 4), sfx: 'zap' },
  snowman: { gesture: 'place', shouts: ['Finish the snowman!', 'He needs a nose!', 'Carrot, hat, arms! Quick!'], ms: 6500, n: (l) => (l < 3 ? 3 : 4), sfx: 'crash' },
  vase: { gesture: 'place', shouts: ['Hide the broken vase!', 'Under the rug! Quickly!', 'Nothing happened! Hide it!'], ms: 6000, n: (l) => 4 + half(l), sfx: 'crash' },
  steak: { gesture: 'flick', shouts: ['Feed the bear!', 'Throw the steak in its mouth!', 'Flick! The bear is hungry!'], ms: 6000, n: (l) => (l < 3 ? 1 : 2), sfx: 'chomp' },
  stale: { gesture: 'flick', shouts: ['Throw out the old food!', 'If it has hair, throw it out!', 'Clean the fridge!'], ms: 6500, n: (l) => 3 + half(l), sfx: 'slime' },
  mines: { gesture: 'hold', shouts: ['Dive under the mines!', 'Hold to dive, let go to rise!', 'Do not touch the mines!'], ms: 7000, n: () => 3, steady: true, sfx: 'boom' },
  sneeze: { gesture: 'hold', shouts: ['Do not sneeze!', 'Hold your nose!', 'Shh! The bear is asleep!'], ms: 7000, n: () => 2, steady: true, sfx: 'boing' },
  pump: { gesture: 'pump', shouts: ['Pump up the balloon!', 'Pump! The bear is coming!', 'Bigger! Up and down!'], ms: 6000, n: (l) => 5 + half(l), sfx: 'whistle' },
  dryer: { gesture: 'spin', shouts: ['Stop the dryer!', 'Turn it the other way!', 'Somebody is in the dryer!'], ms: 6000, n: (l) => 2 + half(l), sfx: 'rattle' },
  sweets: { gesture: 'move', shouts: ['Catch the sweets!', 'Sweets! But not the green bottle!', 'Catch! Not the poison!'], ms: 6500, n: (l) => 3 + half(l), sfx: 'slime' },
  plane: { gesture: 'air', shouts: ['Keep the plane in the air!', 'Tap to fly!', 'Not too high! Not too low!'], ms: 6000, steady: true, sfx: 'crash' },
  waiter: { gesture: 'balance', shouts: ['Hold the plates!', 'Do not drop the plates!', 'Dinner is wobbling!'], ms: 6000, steady: true, sfx: 'crash' },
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
