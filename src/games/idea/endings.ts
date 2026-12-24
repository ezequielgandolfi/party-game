import type { MinigameId } from './minigames.ts';

/** How an accident looks. The drawings are in `src/client/lib/idea.css`. */
export type Act =
  | 'burnt' | 'boom' | 'away' | 'sink' | 'eaten' | 'squashed' | 'frozen' | 'swollen' | 'slip' | 'stuck' | 'covered' | 'zapped' | 'hugged';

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
};
