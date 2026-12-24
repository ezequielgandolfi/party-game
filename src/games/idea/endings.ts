import type { MinigameId } from './minigames.ts';

/** How an accident looks. The drawings are in `src/client/lib/idea.css`. */
export type Act =
  | 'burnt' | 'boom' | 'away' | 'sink' | 'eaten' | 'squashed' | 'frozen' | 'swollen' | 'slip' | 'stuck' | 'covered' | 'zapped' | 'hugged'
  | 'shrunk' | 'floating' | 'tied';

interface Endings {
  saved: [string, string, string];
  accidents: [[Act, string], [Act, string], [Act, string]];
}

export const ENDINGS: Record<MinigameId, Endings> = {
  bear: {
    saved: ['The bear only wanted to give back a wallet', 'The bear needs a rest', 'New record. The bear is impressed'],
    accidents: [['hugged', 'It only wanted a hug. A long one'], ['eaten', 'Lunch'], ['away', 'The bear plays golf']],
  },
  scissors: {
    saved: ['First! And still in one piece', 'Gold medal in bad ideas', 'Cut the ribbon in style'],
    accidents: [['slip', 'And that is why we walk'], ['covered', 'Cut the wrong curtain'], ['away', 'Cut the wrong rope']],
  },
  button: {
    saved: ['Nothing happened. Well done', 'The world says thank you', 'It was the button for the lights'],
    accidents: [['boom', 'It said do not press'], ['away', 'It was the ejector seat'], ['covered', 'It was the custard button']],
  },
  pole: {
    saved: ['A dry tongue is a happy tongue', 'The pole is disappointed', 'Self-control. How rare'],
    accidents: [['stuck', 'See you in spring'], ['frozen', 'A new statue for the park'], ['stuck', 'It tastes like regret']],
  },
  duck: {
    saved: ['The bear was swatting a fly', 'Missed by a hair', 'High five. Sort of'],
    accidents: [['away', 'Home run'], ['slip', 'That was not the moment'], ['squashed', 'Shorter than before']],
  },
  sharks: {
    saved: ['The sharks give it a nine', 'Dry socks and everything', 'The sharks want lessons'],
    accidents: [['eaten', 'Crunchy'], ['sink', 'Landed among friends'], ['eaten', 'Today, the shark eats out']],
  },
  pool: {
    saved: ['The lifeguard is in tears of joy', 'Slow, and still alive', 'A perfectly boring walk'],
    accidents: [['slip', 'The sign was very clear'], ['sink', 'Clothes and all'], ['away', 'Wet floor, fast exit']],
  },
  wasps: {
    saved: ['The wasps have left a bad review', 'Not a single sting', 'They only wanted your jam'],
    accidents: [['swollen', 'Twice the size, half the fun'], ['swollen', 'They were not bees'], ['away', 'Carried away by wasps']],
  },
  avalanche: {
    saved: ['Warm, dry and slightly smug', 'The snow knocked, and left', 'Hot chocolate time'],
    accidents: [['covered', 'One window was enough'], ['frozen', 'The heating is off'], ['covered', 'Found again in April']],
  },
  sick: {
    saved: ['Nobody saw anything', 'Cleaner than before', 'You could eat off that. Please do not'],
    accidents: [['slip', 'Slippery, and warm'], ['covered', 'It was contagious'], ['covered', 'There was more']],
  },
  mustard: {
    saved: ['A masterpiece. Eat it', 'The sausage looks elegant', 'Art you can bite'],
    accidents: [['covered', 'Wrong end of the bottle'], ['covered', 'The sausage is dry. You are not'], ['slip', 'Stepped on the sausage']],
  },
  toast: {
    saved: ['Toast. Perfect toast', 'Breakfast is saved', 'Next time, unplug it'],
    accidents: [['zapped', 'Now you glow in the dark'], ['burnt', 'Well done. You, not the toast'], ['zapped', 'Forks are not tools']],
  },
  edge: {
    saved: ['Everybody is safe, and very bored', 'Nice view. From here', 'The selfie can wait'],
    accidents: [['away', 'The view was better below'], ['slip', 'One step too many'], ['away', 'Great photo, though']],
  },
  dynamite: {
    saved: ['The goose has plans', 'The goose says thank you', 'Never ask what it was for'],
    accidents: [['boom', 'It was not a candle'], ['burnt', 'The goose is laughing'], ['boom', 'Too long a goodbye']],
  },
  balloons: {
    saved: ['Happy birthday to somebody', 'All of them. Even the ugly one', 'Do not let go. Ever'],
    accidents: [['away', 'Bye bye'], ['away', 'Held on for too long'], ['slip', 'Ran after a balloon']],
  },
  fish: {
    saved: ['Ten toes. Count them', 'The fish have ordered pizza', 'A free pedicure'],
    accidents: [['eaten', 'They finished everything'], ['sink', 'A little lighter now'], ['eaten', 'The fish recommend you']],
  },
  leaks: {
    saved: ['Dry enough', 'You may never let go', 'The captain is asleep'],
    accidents: [['sink', 'It is a submarine now'], ['sink', 'Glug'], ['eaten', 'A fish has moved in']],
  },
  dive: {
    saved: ['Hardly a splash', 'The judges are awake now', 'Ten points for the hair'],
    accidents: [['squashed', 'That was the car park'], ['slip', 'The pool was over there'], ['away', 'Too much spring']],
  },
  marshmallow: {
    saved: ['Golden brown. Like a sunset', 'The bear would like one too', 'Chef of the forest'],
    accidents: [['burnt', 'Everything is toasted now'], ['burnt', 'It was a marshmallow. Once'], ['hugged', 'The bear smelled it']],
  },
  hammer: {
    saved: ['It is still flying', 'A satellite has complained', 'New world record'],
    accidents: [['squashed', 'What goes up comes down'], ['away', 'Forgot to let go'], ['slip', 'Very dizzy']],
  },
  salmon: {
    saved: ['Dinner for everybody', 'The bear is jealous', 'Smells terrible. Well done'],
    accidents: [['hugged', 'That fish was the bear\'s'], ['sink', 'The fish has won'], ['eaten', 'No fish, so the bear had you']],
  },
  downhill: {
    saved: ['Not one tree was hugged', 'The trees are relieved', 'Stylish, and alive'],
    accidents: [['slip', 'The tree did not move'], ['covered', 'Now you are a snowman'], ['frozen', 'Rescue comes on Monday']],
  },
  piano: {
    saved: ['Not today, piano', 'Norbert is disappointed', 'That one was out of tune'],
    accidents: [['squashed', 'In a very flat key'], ['squashed', 'I usually save that for the end'], ['squashed', 'A sharp hit, a flat player']],
  },
  dolphin: {
    saved: ['The dolphin wants to keep you', 'Hands free. How brave', 'Best taxi in the ocean'],
    accidents: [['sink', 'The dolphin did not notice'], ['away', 'The dolphin sneezed'], ['eaten', 'That was not a dolphin']],
  },
  hair: {
    saved: ['A bold new hairstyle', 'The fire brigade is impressed', 'Slightly crispy, but alive'],
    accidents: [['burnt', 'It was the hairspray'], ['burnt', 'Extra crispy'], ['covered', 'Wrong bucket. That was paint']],
  },
  tower: {
    saved: ['What a view. What a queue', 'There was a lift', 'The flag is yours'],
    accidents: [['away', 'The quick way down'], ['squashed', 'It leans because of you'], ['slip', 'The last step was missing']],
  },
  coin: {
    saved: ['Poor, but with ten fingers', 'The mouse is disappointed', 'It was made of chocolate'],
    accidents: [['squashed', 'Snap'], ['away', 'That is a strong spring'], ['slip', 'One coin, ten bandages']],
  },
  popups: {
    saved: ['You really are the millionth visitor', 'The prince found another friend', 'No prize, and no virus'],
    accidents: [['zapped', 'You have won a virus'], ['covered', 'Forty more windows'], ['eaten', 'It ate your homework, and you']],
  },
  hurdles: {
    saved: ['The cows are clapping', 'Olympic, in a farm sort of way', 'The bull changed his mind'],
    accidents: [['zapped', 'It was switched on'], ['burnt', 'Medium rare'], ['slip', 'Both feet, one fence']],
  },
  train: {
    saved: ['You even got a seat', 'Mind the gap. You did', 'It is the wrong train, but well done'],
    accidents: [['squashed', 'That was not the door'], ['away', 'Next stop, the moon'], ['slip', 'The gap was minded by nobody']],
  },
  cannon: {
    saved: ['You are the captain now', 'A soft landing, on a pirate', 'Post has arrived'],
    accidents: [['sink', 'The ship was over there'], ['eaten', 'Special delivery for the shark'], ['burnt', 'Forgot to leave the cannon']],
  },
  brake: {
    saved: ['Parked like a professional', 'The front wheels are enjoying the view', 'The brakes send a bill'],
    accidents: [['away', 'The car can almost fly'], ['squashed', 'The sign is very hard'], ['slip', 'Forgot the seat belt']],
  },
  photo: {
    saved: ['The moose wants a copy', 'Its good side. Both are good', 'Front page of Moose Monthly'],
    accidents: [['away', 'The moose does not like flash'], ['squashed', 'It wanted a selfie'], ['slip', 'You have photographed your foot']],
  },
  goose: {
    saved: ['The goose suspects nothing', 'You are now a bush, officially', 'Sneaky. Even the goose nods'],
    accidents: [['away', 'The goose saw everything'], ['slip', 'Chased by a goose. In public'], ['covered', 'Never ask where that came from']],
  },
  burgers: {
    saved: ['Dinner is served', 'Nobody asked for ketchup', 'The cow would be proud. Maybe not'],
    accidents: [['burnt', 'Chef\'s special, with smoke'], ['covered', 'That is a lot of ketchup'], ['eaten', 'The guests were very hungry']],
  },
  meteors: {
    saved: ['The dinosaurs should have tried that', 'The town never noticed', 'Space has said sorry'],
    accidents: [['boom', 'Ask the dinosaurs'], ['squashed', 'A star fell. On you'], ['burnt', 'Warm for the time of year']],
  },
  eggs: {
    saved: ['The best omelette in town', 'The hen would like a word', 'Not one of them said hello'],
    accidents: [['covered', 'That one was from last summer'], ['slip', 'The smell alone did that'], ['covered', 'It was ripe']],
  },
  key: {
    saved: ['Home. Close the door', 'It was open all along', 'The bear has to knock'],
    accidents: [['eaten', 'The bear had a key'], ['hugged', 'The bear lives here'], ['zapped', 'It was the alarm']],
  },
  corks: {
    saved: ['The volcano has fallen asleep', 'Closed until Monday', 'It only had to burp'],
    accidents: [['burnt', 'Hot feet'], ['away', 'Best seat on the volcano'], ['boom', 'It had been waiting for years']],
  },
  doors: {
    saved: ['The panda says hello', 'Panda found. Bamboo not included', 'The other doors are still angry'],
    accidents: [['eaten', 'That was the bear\'s door'], ['hugged', 'Wrong bear. Same arms'], ['away', 'The goose lives here']],
  },
  chests: {
    saved: ['Rich. By one coin', 'The pirate is crying', 'Your eyes work. Good to know'],
    accidents: [['eaten', 'The chest was hungry'], ['squashed', 'It was full of piano'], ['covered', 'It was full of jam']],
  },
  potions: {
    saved: ['It cures boredom. Take two', 'Smells like feet. Perfect', 'You are now a wizard, legally'],
    accidents: [['shrunk', 'A little too much blue'], ['floating', 'That was the balloon potion'], ['covered', 'It has started to move']],
  },
  torch: {
    saved: ['They were looking for you too', 'Found. They only wanted crisps', 'Two scared people. Much better'],
    accidents: [['eaten', 'Those were not friendly eyes'], ['hugged', 'The bear is afraid of the dark'], ['slip', 'You found the stairs']],
  },
  lawn: {
    saved: ['The neighbours are jealous', 'Not a leaf out of place', 'The flowers send flowers'],
    accidents: [['covered', 'Grass in every pocket'], ['away', 'The mower had other plans'], ['slip', 'Grandma saw what you did']],
  },
  campfire: {
    saved: ['Warm hands, proud face', 'Fire. Now you may invent the wheel', 'The bear brought marshmallows'],
    accidents: [['frozen', 'Rub faster next time'], ['burnt', 'A bit too much fire'], ['hugged', 'The bear will keep you warm']],
  },
  laces: {
    saved: ['Two loops, zero accidents', 'Your mother can stop calling', 'A bow worth framing'],
    accidents: [['slip', 'They were loose after all'], ['tied', 'You have tied everything'], ['slip', 'Left shoe, right shoe, floor']],
  },
  heart: {
    saved: ['Somebody will be very happy', 'Grandma has put it on the fridge', 'Straight from the heart'],
    accidents: [['covered', 'The glue won'], ['slip', 'A broken heart, and a broken chair'], ['tied', 'Too much ribbon']],
  },
  laser: {
    saved: ['It was only a copy', 'The guard held the door for you', 'It looks better in your kitchen'],
    accidents: [['zapped', 'The lasers are not decoration'], ['tied', 'The guards like knots'], ['burnt', 'You are art now']],
  },
  wires: {
    saved: ['Let there be light', 'The fridge is back. Dinner is saved', 'A real electrician is crying'],
    accidents: [['zapped', 'Red does not go with blue'], ['burnt', 'The light is on. So are you'], ['boom', 'That was the gas']],
  },
  snowman: {
    saved: ['He is alive. Oh no', 'Better looking than most of us', 'He asks for a summer house'],
    accidents: [['covered', 'The snowman built you'], ['frozen', 'He wanted company'], ['covered', 'That was his head']],
  },
  vase: {
    saved: ['What vase?', 'The cat will be blamed', 'The rug has always looked like that'],
    accidents: [['slip', 'Fell over the evidence'], ['tied', 'Grounded. With rope'], ['away', 'Mother is home']],
  },
  steak: {
    saved: ['The bear wants the dessert menu', 'You are off the menu', 'It said thank you, with its mouth full'],
    accidents: [['eaten', 'You were the main course'], ['hugged', 'It hugs its food first'], ['away', 'The bear sends it back']],
  },
  stale: {
    saved: ['The fridge smells of nothing. Lovely', 'The cheese waved goodbye', 'You found the back wall'],
    accidents: [['eaten', 'The leftovers were hungry'], ['covered', 'It was alive'], ['swollen', 'Best before last year']],
  },
  mines: {
    saved: ['The mines feel ignored', 'The captain opened one eye', 'Smooth. Like an expensive fish'],
    accidents: [['boom', 'It only wanted a friend'], ['sink', 'The wrong way down'], ['away', 'You are a plane now']],
  },
  sneeze: {
    saved: ['The bear is still dreaming', 'The sneeze went back inside', 'Bless you, silently'],
    accidents: [['eaten', 'Bless you. And goodbye'], ['away', 'That was a very big sneeze'], ['hugged', 'The bear said bless you']],
  },
  pump: {
    saved: ['Up, up, and no idea where to', 'The bear is waving', 'First class, no legroom'],
    accidents: [['eaten', 'The balloon was too late'], ['boom', 'A bit too much air'], ['floating', 'You pumped the wrong end']],
  },
  dryer: {
    saved: ['Clean, dry, and very dizzy', 'He was looking for his sock', 'Fluffy. Do not touch'],
    accidents: [['shrunk', 'Washed too hot'], ['slip', 'The room is still turning'], ['tied', 'Found all the lost socks']],
  },
  sweets: {
    saved: ['Dinner is cancelled', 'The dentist is happy too', 'Not one of them was green'],
    accidents: [['swollen', 'That was not lemonade'], ['floating', 'Fizzy. Very fizzy'], ['shrunk', 'It said drink me']],
  },
  plane: {
    saved: ['Please thank your pilot', 'It was my homework, but fine', 'Landed on somebody\'s desk'],
    accidents: [['slip', 'The ground was in the way'], ['zapped', 'The clouds were busy'], ['covered', 'Landed in the soup']],
  },
  waiter: {
    saved: ['Table four sends a tip', 'Not even a spoon fell', 'The chef has opened his eyes'],
    accidents: [['covered', 'Soup of the day'], ['squashed', 'That was all of the plates'], ['slip', 'Dinner is on the floor']],
  },
};
