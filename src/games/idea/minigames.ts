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
  says: { gesture: 'moment', shouts: ['Only if Norbert says so!', 'Listen to Norbert!', 'Do what Norbert says! Only that!'], ms: 7500, n: () => 4, steady: true, sfx: 'robot' },
  letters: { gesture: 'right', shouts: ['Finish the word!', 'Which letters are missing?', 'Fill in the letters! In order!'], ms: 7000, n: (l) => (l < 3 ? 2 : 3), sfx: 'stamp' },
  switches: { gesture: 'right', shouts: ['Turn everything off!', 'Off! All but the fridge!', 'Everything is on! The fridge stays!'], ms: 6500, n: (l) => 3 + half(l), sfx: 'overload' },
  chop: { gesture: 'flick', shouts: ['Chop the vegetables!', 'Slice them in the air!', 'Vegetables only! Not the toaster!'], ms: 6500, n: (l) => 3 + half(l), sfx: 'chop' },
  pipes: { gesture: 'right', shouts: ['Connect the pipes!', 'Turn the pipes! Quickly!', 'The water has to get out!'], ms: 8500, n: (l) => 3 + half(l), sfx: 'leak' },
  cable: { gesture: 'place', shouts: ['Untangle the cable!', 'No knots! Pull it apart!', 'How did it get like this?'], ms: 8500, n: (l) => (l < 2 ? 5 : 6), sfx: 'sewing' },
  traffic: { gesture: 'moment', shouts: ['Cross the road!', 'Look left! Look right! Go!', 'Wait for a gap! Then go!'], ms: 7000, n: (l) => (l < 2 ? 2 : 3), sfx: 'tram' },
  belt: { gesture: 'moment', shouts: ['Grab your lunch!', 'Food only! Not the shoe!', 'Lunch is moving! Grab it!'], ms: 6500, n: (l) => (l < 3 ? 2 : 3), sfx: 'chomp' },
  melons: { gesture: 'moment', shouts: ['Hit the melons!', 'Bat ready! Melons!', 'Swing! Before they hit you!'], ms: 6000, n: (l) => (l < 2 ? 2 : 3), steady: true, sfx: 'bang' },
  vault: { gesture: 'moment', shouts: ['Jump over the bar!', 'Swipe up on yellow!', 'Yellow means up!'], ms: 6500, sfx: 'whoosh' },
  engine: { gesture: 'calm', shouts: ['Feed the engine!', 'More coal! Not too much!', 'Keep it in the green!'], ms: 6500, sfx: 'boom' },
  sleigh: { gesture: 'moment', shouts: ['Stack the presents!', 'Drop it on the pile!', 'Straight! Or it falls!'], ms: 8000, n: (l) => (l < 3 ? 2 : 3), sfx: 'creak' },
  sink: { gesture: 'place', shouts: ['Keep it out of the water!', 'Not into the sink!', 'Toasters cannot swim!'], ms: 6000, n: (l) => (l < 3 ? 2 : 3), steady: true, sfx: 'zap' },
  bones: { gesture: 'place', shouts: ['Put the skeleton together!', 'Where does this bone go?', 'He has fallen apart! Help!'], ms: 7500, n: (l) => (l < 3 ? 4 : 5), sfx: 'rattle' },
  ladder: { gesture: 'place', shouts: ['Fix the ladder!', 'The steps are missing!', 'The bear is coming! Fix it!'], ms: 6500, n: (l) => 3 + half(l), sfx: 'crash' },
  biscuits: { gesture: 'place', shouts: ['Dip the biscuits!', 'Into the milk, then the plate!', 'Dip it! But not for too long!'], ms: 7500, n: (l) => (l < 3 ? 2 : 3), sfx: 'splash' },
  umbrella: { gesture: 'move', shouts: ['Stay dry!', 'Keep the umbrella over you!', 'Follow yourself with the umbrella!'], ms: 6500, steady: true, sfx: 'storm' },
  rescue: { gesture: 'move', shouts: ['Catch whoever jumps!', 'Move the trampoline!', 'They jump! Be there!'], ms: 6500, n: (l) => (l < 3 ? 1 : 2), steady: true, sfx: 'boing' },
  lanes: { gesture: 'move', shouts: ['You are on the wrong side!', 'Mind the cars! Change lanes!', 'Everybody else is wrong? No!'], ms: 6000, n: (l) => (l < 3 ? 3 : 4), steady: true, sfx: 'crash' },
  hoops: { gesture: 'hold', shouts: ['Fly through the hoops!', 'Hold to rise! Hoops!', 'Right through the middle!'], ms: 7000, n: () => 3, steady: true, sfx: 'trombone' },
  penguin: { gesture: 'right', shouts: ['Keep the penguin in the air!', 'Tap it up! It cannot fly!', 'Penguins fly! If you help!'], ms: 6000, n: (l) => (l < 3 ? 1 : 2), steady: true, sfx: 'pop' },
  tightrope: { gesture: 'balance', shouts: ['Do not look down!', 'Cross the rope!', 'Birds! Keep your balance!'], ms: 6500, steady: true, sfx: 'whistle' },
  straw: { gesture: 'careful', shouts: ['Drink the milkshake!', 'Up the straw! Touch nothing!', 'Who bent this straw?'], ms: 7500, sfx: 'slime' },
  pedal: { gesture: 'spin', shouts: ['Pedal! The goose is faster!', 'Win the bicycle race!', 'Round and round! Pedal!'], ms: 6500, n: (l) => 3 + half(l), sfx: 'whistle' },
  bigfish: { gesture: 'spin', shouts: ['Reel it in!', 'Turn! Stop when it pulls!', 'A big one! Do not break the line!'], ms: 8000, n: (l) => 3 + (l >> 2), sfx: 'splash' },
  snowballs: { gesture: 'right', shouts: ['Snowball fight!', 'Throw first! Not at the goose!', 'Hit them before they hit you!'], ms: 6000, n: (l) => 3 + half(l), sfx: 'punch' },
  candles: { gesture: 'hold', shouts: ['Light the candles!', 'Hold the match! One by one!', 'Quick, before they come in!'], ms: 7000, n: (l) => 3 + half(l), sfx: 'sizzle' },
  roll: { gesture: 'flick', shouts: ['Protect the toilet paper!', 'The last roll! Flick them away!', 'Hands off the paper!'], ms: 6500, n: (l) => 4 + half(l), sfx: 'paper' },
  heavy: { gesture: 'fast', shouts: ['Push! It is too heavy!', 'Lift it! The floor is cracking!', 'Up! Up! Faster!'], ms: 6000, n: (l) => 7 + l, sfx: 'crash' },
  turkey: { gesture: 'fast', shouts: ['Eat it all!', 'They are coming! Eat faster!', 'The whole turkey! Now!'], ms: 6000, n: (l) => 14 + l, sfx: 'chomp' },
  wetpaint: { gesture: 'nothing', shouts: ['Wet paint! Do not touch!', 'Do not check if it is dry!', 'It is wet! It says so!'], ms: 4500, steady: true, sfx: 'slime' },
  tiptoe: { gesture: 'calm', shouts: ['Shh! Step when it snores!', 'Tiptoe past the bear!', 'Quiet! One step per snore!'], ms: 8000, n: (l) => 3 + half(l), sfx: 'roar' },
  spikes: { gesture: 'right', shouts: ['Stroke only the calm ones!', 'Calm? Stroke it! Angry? Do not!', 'Careful! They have moods!'], ms: 7000, n: (l) => 3 + half(l), sfx: 'punch' },
  ghosts: { gesture: 'right', shouts: ['Tap the ghosts away!', 'They split in two! Tap them all!', 'No ghosts in the bedroom!'], ms: 6500, n: (l) => (l < 3 ? 2 : 3), sfx: 'ghost' },
  helmet: { gesture: 'rub', shouts: ['Clean your helmet! Leave it on!', 'You cannot see! Wipe it!', 'Rub the space dust away!'], ms: 6500, sfx: 'warp' },
  suncream: { gesture: 'rub', shouts: ['Sun cream! Everywhere!', 'Cover it all! The sun is angry!', 'Rub it in! Quickly!'], ms: 6500, sfx: 'sizzle' },
  fizz: { gesture: 'rub', shouts: ['Shake the bottle! Then let go!', 'Shake it! Let go when it is full!', 'Up and down! And then run!'], ms: 6500, sfx: 'bang' },
  whale: { gesture: 'rub', shouts: ['Brush the whale\'s teeth!', 'Brush! But mind the mouth!', 'Hands out when it closes!'], ms: 8000, n: (l) => 4 + half(l), sfx: 'splash' },
  polar: { gesture: 'rub', shouts: ['Stroke the polar bear! Gently!', 'Not too fast! Not too slow!', 'Keep it happy! Keep stroking!'], ms: 7000, sfx: 'roar' },
  paintegg: { gesture: 'rub', shouts: ['Paint the egg!', 'It turns! Paint all of it!', 'No white spots!'], ms: 6500, sfx: 'crumple' },
  badge: { gesture: 'trace', shouts: ['Sew the badge!', 'Follow the dots, not your finger!', 'Needle ready? Sew!'], ms: 6500, sfx: 'sewing' },
  knife: { gesture: 'careful', shouts: ['Chop the carrot! Mind the paw!', 'Cut on the marks!', 'Slice! When the paw is away!'], ms: 7000, n: (l) => 3 + half(l), sfx: 'chop' },
  bicycle: { gesture: 'place', shouts: ['Dress for the bicycle!', 'Helmet! Pads! Not the fish!', 'Get ready to ride! Properly!'], ms: 7000, n: (l) => (l < 3 ? 3 : 4), sfx: 'crash' },
  petals: { gesture: 'flick', shouts: ['Pluck all the petals!', 'They love me? Pluck!', 'Petals off! Not the bee!'], ms: 6000, n: (l) => 6 + half(l), sfx: 'buzzing' },
  hare: { gesture: 'flick', shouts: ['Find the hare!', 'It is under the leaves! Flick!', 'Whose ears are those? Look!'], ms: 6500, n: (l) => 9 + l, sfx: 'boing' },
  screws: { gesture: 'hold', shouts: ['Fix the fence! The bear is near!', 'Hold! Let go in time!', 'Screws in! Not too far!'], ms: 7500, n: (l) => 3 + half(l), sfx: 'clang' },
  gluecap: { gesture: 'spin', shouts: ['Close the glue!', 'Turn! It is coming out!', 'Screw the cap on! Tight!'], ms: 6000, n: (l) => 3 + half(l), sfx: 'slime' },
  bulbs: { gesture: 'spin', shouts: ['Screw in the lights!', 'Turn every bulb!', 'No Christmas in the dark!'], ms: 7000, n: (l) => 3 + (l >> 2), sfx: 'zap' },
  bulls: { gesture: 'move', shouts: ['Get out of the way! Bulls!', 'Which row? Not that one!', 'Red means run!'], ms: 6500, n: (l) => 4 + half(l), steady: true, sfx: 'stomp' },
  canoe: { gesture: 'careful', shouts: ['Steer the canoe!', 'Stay in the river! Mind the rocks!', 'Left! Right! Paddle!'], ms: 6500, n: (l) => 3 + (l >> 2), steady: true, sfx: 'splash' },
  dishes: { gesture: 'move', shouts: ['Catch the good china!', 'Do not break a single plate!', 'Catch them! They pile up!'], ms: 6500, n: (l) => 4 + half(l), steady: true, sfx: 'crash' },
  glider: { gesture: 'air', shouts: ['Fly between the birds!', 'Mind the birds! Find the gap!', 'Steer up! Steer down!'], ms: 6500, n: (l) => 3 + half(l), steady: true, sfx: 'whistle' },
  spoon: { gesture: 'balance', shouts: ['Do not drop the egg!', 'Keep it on the spoon!', 'Egg! Spoon! Slowly!'], ms: 6500, steady: true, sfx: 'slime' },
  surf: { gesture: 'balance', shouts: ['Stay on the board!', 'Surf! There is a shark!', 'Do not fall in! Really!'], ms: 6500, steady: true, sfx: 'splash' },
  weights: { gesture: 'balance', shouts: ['Keep the weights level!', 'Tap the low side!', 'Hold it up! Straight!'], ms: 6500, steady: true, sfx: 'clang' },
  pisa: { gesture: 'balance', shouts: ['Hold the tower for the photo!', 'Push! Not too much!', 'It is falling! Smile!'], ms: 7500, sfx: 'creak' },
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
