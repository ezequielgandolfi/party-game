export const ITEMS = ['rope', 'torch', 'key', 'cheese', 'umbrella', 'whistle', 'duck', 'spoon'] as const;
export type Item = (typeof ITEMS)[number];

/** What an option does to everybody: hearts, coins and an item. */
export interface Effect {
  h?: number;
  c?: number;
  i?: Item;
}
export interface Option {
  label: string;
  outcome: string;
  effect: Effect;
  /** Only with this item, which is then used up. */
  needs?: Item;
}
export type SettingId = 'castle' | 'pirates' | 'space' | 'jungle' | 'museum';
export interface Story {
  id: string;
  text: string;
  /** Figures for the TV, the most important one first. */
  art: string[];
  options: Option[];
}
export interface Setting {
  id: SettingId;
  title: string;
  openings: string[];
  scenes: Story[];
  finales: Story[];
}

type Choice = [label: string, outcome: string, effect?: Effect];
type Gold = [item: Item, label: string, outcome: string, effect: Effect];
const story = (id: string, art: string, text: string, choices: Choice[], gold?: Gold): Story => ({
  id, art: art.split(' '), text,
  options: [
    ...choices.map(([label, outcome, effect = {}]) => ({ label, outcome, effect })),
    ...(gold ? [{ needs: gold[0], label: gold[1], outcome: gold[2], effect: gold[3] }] : []),
  ],
});

const CASTLE = [
  story('castle-moat', 'crocodile door', 'The castle has a moat, and the bridge is up. Something green is smiling at you from the water.', [
    ['Jump over it', 'You nearly make it. The green thing makes it completely.', { h: -1 }],
    ['Shout until somebody opens', 'A window opens, and a bucket of old soup answers. There are coins in the soup. Lucky you.', { c: 2 }],
    ['Walk around the castle', 'You walk all the way around. The bridge was only painted up. You feel silly, but dry.'],
  ], ['rope', 'Throw the rope over the wall', 'You climb over like professionals. Somebody left a purse on the wall.', { c: 5 }]),
  story('castle-armour', 'armour painting', 'A suit of armour blocks the corridor. When you go left, it goes left. When you go right, it sneezes.', [
    ['Say bless you', 'It is touched. Nobody has said that in four hundred years. It gives you its pocket money.', { c: 4 }],
    ['Push it over', 'It falls apart. Every part of it is now angry with you separately.', { h: -1 }],
    ['Crawl between its legs', 'You get through. Your dignity stays on the other side.'],
  ]),
  story('castle-dinner', 'table ghost', 'A long table, set for dinner. The guests are all ghosts, and they are staring at your chairs. They want to know who invited you.', [
    ['Say you are the cooks', 'They believe you. Now you have to cook. For six hours. One of you burns a hand, and all of you burn the soup.', { h: -1 }],
    ['Say you are also dead', 'Everybody laughs. You look it, they say. You get dessert, and it helps.', { h: 1 }],
    ['Sit down and say nothing', 'They talk through you all evening. You know how that feels from home.', { c: 1 }],
  ], ['spoon', 'Tap a glass with the spoon', 'Silence. You hold a wonderful speech about nothing. The ghosts weep, and pay.', { c: 6 }]),
  story('castle-library', 'bookcase candle', 'The library is dark, and one book is whispering. It says: open me. The other books are shaking their heads.', [
    ['Open the whispering book', 'It bites. It is a cookbook, and you are chapter four.', { h: -1 }],
    ['Ask the other books', 'They are helpful, and a little boring. Between two pages there is a key.', { i: 'key' }],
    ['Turn off the light and leave', 'You leave. The book calls you something rude, very quietly.'],
  ]),
  story('castle-stairs', 'longclock skull', 'A staircase goes up, and another one goes down. A sign says: the safe one is not the one that this sign points at. The sign points up and down.', [
    ['Go up', 'It is long, and there is a view. There is also a small bag at the top.', { c: 3 }],
    ['Go down', 'You go down faster than you wanted. The steps were made of soap.', { h: -1 }],
    ['Sit on the sign', 'The sign breaks. It was only held up by lies.', { c: 1 }],
  ]),
  story('castle-count', 'shadow chair', 'Count Wobble himself is sitting in the dark. He has not slept since the invention of the drum. He asks you for a bedtime story.', [
    ['Tell him a scary one', 'He screams. He is the scariest thing in this castle, and he hides behind you. Hard.', { h: -1 }],
    ['Tell him about taxes', 'He falls asleep at once. You take a few coins, for the taxes.', { c: 4 }],
    ['Sing for him', 'He listens politely. Then he goes to sleep in another country.'],
  ], ['duck', 'Give him the rubber duck', 'He hugs it. He cries. He gives you his second best crown.', { c: 7 }]),
  story('castle-dragon', 'dragon', 'There is a dragon in the cellar. It is small for a dragon, and big for a cellar. It is guarding a heap of gold and looks cold.', [
    ['Take some gold quietly', 'You are not quiet. The dragon is not cold any more. Neither are you.', { h: -2, c: 3 }],
    ['Give it your scarf', 'It purrs, and coughs up something shiny. Wash it before you spend it.', { c: 4 }],
    ['Tell it that winter is over', 'It does not believe you. It has a window. But it lets you go.'],
  ]),
  story('castle-kitchen', 'stove sausage', 'The castle kitchen. The cook has two heads, and they are arguing about the salt. They want you to decide.', [
    ['More salt', 'The left head is delighted. The right head throws a pan at you.', { h: -1 }],
    ['Less salt', 'The right head is delighted. The left head throws a pan, but it is left-handed, and misses.', { c: 2 }],
    ['Say both are right', 'Nobody has ever said that to them. They hug. It is complicated, but you get soup.', { h: 1 }],
  ]),
  story('castle-mirror', 'mirror', 'A mirror on the wall shows you as you will be in ten years. You are all much better looking, and you are waving. Behind you, something is moving.', [
    ['Wave back', 'They stop waving, and start pointing behind you. Too late.', { h: -1 }],
    ['Turn around', 'It is only a cat. It is wearing a small bag of coins. You do not ask.', { c: 3 }],
    ['Break the mirror', 'Seven years of bad luck. Starting with your thumb.', { h: -1 }],
  ]),
  story('castle-tower', 'window bed', 'In the tower, somebody has been waiting a hundred years to be rescued. She has a sandwich, a book and a very clear opinion about visitors.', [
    ['Rescue her', 'She does not want to be rescued. She is on chapter nine. She rescues you, through the window.', { h: -1 }],
    ['Ask what she is reading', 'You have a lovely talk. She lends you her torch for the way down.', { i: 'torch' }],
    ['Ask for half the sandwich', 'She gives you half. It is a hundred years old, but it has character.', { h: 1 }],
  ]),
  story('castle-chest', 'chest rat', 'A treasure chest stands in the middle of an empty room. It has a tongue. It thinks that you have not noticed.', [
    ['Open it anyway', 'You put your hand into its mouth. What did you expect? It was a polite bite, at least.', { h: -1 }],
    ['Tell it a joke', 'It laughs so much that three coins fall out. They are wet.', { c: 3 }],
    ['Wait until it gets bored', 'It has been a chest for two hundred years. It does not get bored. You do.'],
  ], ['cheese', 'Feed it the cheese', 'It chews happily. Then it lets you take whatever is behind its teeth.', { c: 6 }]),
  story('castle-knights', 'knight knight', 'Two knights are guarding one door. One always lies, and the other one is asleep. The first one says that the door is safe.', [
    ['Open the door', 'It was not safe. He lies. That was the whole point of him.', { h: -1 }],
    ['Wake up the other one', 'He is so grateful that he shows you the side door. It has a coat with full pockets.', { c: 4 }],
    ['Say that you love his helmet', 'He says that he hates it too. You all stand there for a while.'],
  ]),
];

const PIRATES = [
  story('pirates-parrot', 'parrot palm', 'A parrot sits on a palm tree and shouts numbers. Seven, four, nine. It looks at you as if you should write this down.', [
    ['Write it down', 'You find a locked box on the beach. Seven, four, nine. It opens. Good bird.', { c: 5 }],
    ['Shout other numbers', 'The parrot is shocked. It shouts for its friends. They all have beaks.', { h: -1 }],
    ['Ask what it means', 'It says: seven, four, nine. Birds are not very good at interviews.'],
  ]),
  story('pirates-captain', 'pirate barrel', 'Captain Soapbeard blocks your way. He says that nobody passes without answering a riddle. Then he cannot remember the riddle.', [
    ['Answer anyway', 'You say: a potato. It was a potato. He is amazed, and pays up.', { c: 4 }],
    ['Help him remember', 'It takes three hours. The answer was sunburn. You have it now.', { h: -1 }],
    ['Walk around him', 'He does not even notice. He is still thinking.'],
  ]),
  story('pirates-boat', 'boat', 'You find a boat. It has a hole. Next to the hole, somebody has written: not a hole.', [
    ['Trust the writing', 'It was a hole. You learn to swim, quickly and badly.', { h: -1 }],
    ['One of you sits on the hole', 'It works. It is cold and undignified, but on the way you fish up a purse.', { c: 3 }],
    ['Walk along the beach', 'It takes longer, but your trousers stay dry. Boring. Sensible.'],
  ], ['umbrella', 'Put up the umbrella as a sail', 'You fly over the waves. The hole never touches the water. A wedding on the beach claps, and throws coins.', { c: 6 }]),
  story('pirates-x', 'spade palm', 'There is a big red X in the sand. Next to it stands a smaller X, which looks nervous.', [
    ['Dig at the big X', 'You dig up an old pirate. He was asleep. He was enjoying it.', { h: -1 }],
    ['Dig at the small X', 'A small chest, for small treasure. It counts anyway.', { c: 4 }],
    ['Draw your own X', 'You dig for an hour. You find sand. There is a lot of it here.'],
  ]),
  story('pirates-crab', 'crab', 'A crab the size of a sofa sits on the path. It holds up one claw. It wants to shake hands, or it wants a hand.', [
    ['Shake its claw', 'It wanted a hand. You get it back, a little flatter.', { h: -1 }],
    ['Bow politely', 'It bows too. It is from a very good family. It gives you a whistle to call it with.', { i: 'whistle' }],
    ['Dance sideways past it', 'It joins in. For a moment, this is a real beach party. Then you run.'],
  ]),
  story('pirates-bar', 'barrel milk', 'The pirate bar is full. Everybody stops talking when you come in. The barman asks what you want, and all hooks point at you.', [
    ['Order milk', 'There is a long silence. Then they all order milk. They never dared to. You are heroes.', { h: 1, c: 2 }],
    ['Order the strongest thing', 'It is soup made of chillies and nails. Your tongue sends a letter of complaint.', { h: -1 }],
    ['Say wrong door', 'It is the oldest trick, and the pirates respect it.'],
  ]),
  story('pirates-plank', 'pirate boat', 'The pirates have caught you. You have to walk the plank. The plank is very short, and so is the sea here.', [
    ['Walk it with style', 'You land in water up to your knees. They give you nine points out of ten, and some coins.', { c: 3 }],
    ['Beg for mercy', 'They hate that. They throw you off the other side, where the rocks are.', { h: -1 }],
    ['Ask to go last', 'You wait so long that they forget about you. Then you go home for lunch.'],
  ], ['rope', 'Tie them up with the rope', 'You are faster than you look. They pay you to stop telling the story.', { c: 7 }]),
  story('pirates-cave', 'cave bat', 'A cave, dark and wet. From inside, a voice says: there is nobody in here. It sounds honest.', [
    ['Go in', 'There was somebody in there. She has forty children, and they all have wings.', { h: -1 }],
    ['Say that you are nobody too', 'She laughs, and rolls out a coin for each of your shoes.', { c: 4 }],
    ['Believe the voice', 'You move on. Always trust a cave. No, wait. Never.'],
  ], ['torch', 'Light the torch', 'The whole cave glitters. It is mostly wet stone, but not only.', { c: 6 }]),
  story('pirates-mermaid', 'mermaid', 'A mermaid sits on a rock and sings. It is beautiful. It is also about how nice it would be to push you into the water.', [
    ['Go closer to listen', 'The song has a very wet ending. You should have listened to the words.', { h: -1 }],
    ['Sing the second voice', 'She has always wanted a choir. She pays in pearls, which are only coins with better marketing.', { c: 5 }],
    ['Put sand in your ears', 'It works. You now have sand in your ears for the rest of the year.'],
  ]),
  story('pirates-cannon', 'cannon', 'An old cannon points at the sea. Something is stuck inside. A piece of string hangs out, and it says: pull me, in a very neat handwriting.', [
    ['Pull the string', 'It was loaded with cake. Hard cake. At high speed.', { h: -1 }],
    ['Look inside from the front', 'You find a bag of coins, and you are very lucky people. Never do that again.', { c: 4 }],
    ['Write back: no', 'The string writes: fair enough. You part as friends.'],
  ]),
  story('pirates-goat', 'goat', 'A goat is wearing a captain\'s hat. Six pirates are standing behind it, waiting for orders. The goat looks at you and chews.', [
    ['Salute the goat', 'The goat nods. The pirates carry your bags, and put something nice into them.', { c: 4 }],
    ['Take the hat', 'That was the captain. The crew is very loyal, and has very hard shoes.', { h: -1 }],
    ['Offer it some grass', 'It eats the grass, the bag and one button. Nothing else happens.'],
  ]),
  story('pirates-island', 'volcano palm', 'You all sit down on a small, round, grey island. Then the island opens one eye.', [
    ['Run', 'You run in circles. It is a small island. It sneezes, and you fly.', { h: -1 }],
    ['Scratch it behind the ear', 'Whales have ears. Now you know. It carries you to a beach with a full purse on it.', { c: 4 }],
    ['Pretend to be a palm tree', 'You are all terrible palm trees. But whales are kind.', { h: 1 }],
  ]),
];

const SPACE = [
  story('space-button', 'console', 'A big red button. Under it is a sign: do not press. Under that is another sign: we mean it, Kevin.', [
    ['Press it', 'All the air leaves the room to look for a better one. Kevin would be proud.', { h: -1 }],
    ['Look for Kevin', 'You find him in a cupboard. He is so happy that he gives you his lunch money.', { c: 4 }],
    ['Cover it with a hat', 'Problem solved. That is how all big problems are solved in space.'],
  ]),
  story('space-alien', 'alien', 'An alien floats in. It has one question, and it has travelled for nine hundred years to ask it. It wants to know where the toilet is.', [
    ['Show it', 'It takes a long time. Then it pays you like a king. It was urgent.', { c: 5 }],
    ['Point at the airlock', 'It is gone. Its big brother is not. He has read the reviews.', { h: -1 }],
    ['Say that you are new here too', 'It sighs with nine noses, and floats on.'],
  ]),
  story('space-gravity', 'cake chair', 'Somebody has turned off the gravity. The soup, the chairs and the cat are floating. The cat is the calmest.', [
    ['Swim to the switch', 'You reach it. Then everything comes down at once, and the piano was above you.', { h: -1 }],
    ['Eat the floating soup', 'Bubble after bubble. It is the best dinner that nobody ever had to wash up after.', { h: 1 }],
    ['Follow the cat', 'It knows where the coins from everybody\'s pockets have collected. Clever cat.', { c: 4 }],
  ]),
  story('space-robot', 'twin', 'A cleaning robot rolls up. It says that you are dirt. It says it kindly, but it has a very big brush.', [
    ['Say that it is a good robot', 'It stops. Nobody ever says that. I know the feeling. It gives you what it found under the sofas.', { c: 4 }],
    ['Argue with it', 'You lose. You are now very clean, also on the inside of your ears.', { h: -1 }],
    ['Stand on a chair', 'It cleans around you, and hums. This takes all afternoon.'],
  ]),
  story('space-door', 'console door', 'The door to the bridge wants a password. It gives you a hint: it is the name of the captain\'s first love.', [
    ['Say: potato', 'The door opens. Captain Potatolover is a surprisingly honest name.', { c: 3 }],
    ['Say: me', 'The door laughs, and closes on your foot.', { h: -1 }],
    ['Wait for somebody to come out', 'Somebody does, after two hours. You walk in as if you worked here.'],
  ], ['key', 'Use the key', 'The most expensive door in the galaxy, and it has a keyhole. Behind it, there is a cash box.', { c: 6 }]),
  story('space-plant', 'plant', 'The plant in the laboratory has grown. It has also grown teeth. It says feed me, but it says it with its leaves.', [
    ['Feed it a sock', 'It loves socks. It spits out the coins of the last scientist.', { c: 4 }],
    ['Water it', 'It grows by two metres, mostly in the direction of your arm.', { h: -1 }],
    ['Talk to it', 'They say that plants like that. This one is bored, and goes to sleep.'],
  ]),
  story('space-window', 'planet', 'There is a crack in the window. Behind the window there is nothing. It is a lot of nothing, and it would like to come in.', [
    ['Put chewing gum on it', 'It holds. The whole of space, stopped by strawberry flavour. The captain pays you a bonus.', { c: 4 }],
    ['Tap on it to test it', 'You tested it. It is worse now, and so is your haircut.', { h: -1 }],
    ['Close the curtain', 'If you cannot see it, it is not there. That is science.'],
  ]),
  story('space-food', 'fridge blob', 'The space fridge hums. In it, there is one yoghurt. It is from the year before you were born, and it is waving.', [
    ['Eat the yoghurt', 'It was the only friend of the yoghurt next to it. They both fight back.', { h: -1 }],
    ['Wave back', 'You are now friends. It rolls you a cheese from the back of the fridge.', { i: 'cheese' }],
    ['Close the fridge', 'Through the door, you hear a small and lonely sigh.'],
  ]),
  story('space-twins', 'mirror alien', 'Around the corner come some people who look exactly like you. They say that you are the copies. They sound very sure.', [
    ['Fight them', 'They know all your tricks. Both of them.', { h: -1 }],
    ['Share the money with them', 'You split it fairly. They count worse than you do.', { c: 4 }],
    ['Agree to be the copies', 'It explains a lot, to be honest. You all go on, a little sad.'],
  ]),
  story('space-rocket', 'rocket', 'An escape rocket, ready to leave. It has room for all of you, or for one of you and a lot of luggage.', [
    ['Everybody gets in', 'It is so tight that you now know each other\'s ribs. But it is warm, and somebody has biscuits.', { h: 1 }],
    ['Send only the luggage', 'It comes back in one minute, with a parking fine. You pay it.', { c: -2 }],
    ['Press start and jump out', 'You jump out second. The rocket was first.', { h: -1 }],
  ]),
  story('space-vending', 'vending', 'A vending machine. It takes your coin, thinks for a while, and gives you nothing. A small light on it looks smug.', [
    ['Kick it', 'It kicks back. Nobody told you that it has legs.', { h: -1 }],
    ['Say please', 'It is so surprised that it gives you everything. The change is yours.', { c: 5 }],
    ['Put in another coin', 'Nothing. That is how it got so rich.', { c: -1 }],
  ], ['spoon', 'Reach in with the spoon', 'You scoop out the coins like jam. It is not stealing if it is a machine. I will remember that you said that.', { c: 6 }]),
  story('space-music', 'radio', 'The radio plays a message from an unknown planet. It goes: beep, beep, boop. Scientists have worked on it for thirty years.', [
    ['Answer: boop', 'They are delighted. You have ordered nine pizzas, and they were free.', { h: 1 }],
    ['Answer: beep', 'That was very rude. They send something back. It is pointed, and fast.', { h: -1 }],
    ['Dance to it', 'It is a good song. Somebody films you, and pays you to stop.', { c: 3 }],
  ]),
];

const JUNGLE = [
  story('jungle-bridge', 'bridge', 'A rope bridge over a deep valley. It has nine boards, and it used to have forty. Far below, you can hear crocodiles setting the table.', [
    ['Run across', 'You run very well, until board six. There was no board six.', { h: -1 }],
    ['Go one by one, slowly', 'It holds. In the middle, somebody has nailed a purse to the wood. Now it is yours.', { c: 3 }],
    ['Climb down and up again', 'It takes all day. The crocodiles wish you a good evening.'],
  ], ['rope', 'Mend it with the rope', 'It is a good bridge now. The village is so happy that they pay you a toll.', { c: 6 }]),
  story('jungle-monkey', 'monkey', 'A monkey steals your map. It looks at it, laughs, and turns it the right way round.', [
    ['Chase it', 'It is at home in trees. You are not. You find that out at some height.', { h: -1 }],
    ['Ask it for the way', 'It points left, and then it charges you nothing. Left is a very good way.', { c: 4 }],
    ['Throw a banana at it', 'It keeps the banana, and the map. It has had a wonderful day.'],
  ]),
  story('jungle-snake', 'snake', 'A snake hangs from a branch, right in front of your faces. It says that it only wants to talk about something. It has a brochure.', [
    ['Take the brochure', 'It is about insurance. You sign something. It pays out at once, because of the next bite.', { c: 4 }],
    ['Say that you are in a hurry', 'It has heard that before. It is a hug, technically, but a very long one.', { h: -1 }],
    ['Pretend to be a branch', 'It rests on you for an hour. It snores.'],
  ]),
  story('jungle-idol', 'idol', 'A golden statue stands on a stone. Around it, there are old bones, and a sign: please do not touch. The bones had not read the sign.', [
    ['Swap it for a bag of sand', 'It worked in the film. Here comes the ball. In the film, they ran faster.', { h: -1 }],
    ['Read the small print', 'It says: coins may be touched. There are some behind the stone. Reading pays.', { c: 5 }],
    ['Take a photo and leave', 'Very mature. The bones look disappointed.'],
  ]),
  story('jungle-river', 'crocodile boat', 'A wide brown river. Some logs are floating in it. One of the logs is looking at its watch.', [
    ['Step on the logs', 'Log, log, crocodile. You had two out of three. That is not enough here.', { h: -1 }],
    ['Ask the one with the watch', 'It is a ferry. A crocodile with a business. You get a discount for being polite.', { c: 2 }],
    ['Build a raft', 'It sinks, but slowly, and in the right direction.'],
  ], ['whistle', 'Blow the whistle', 'All the crocodiles line up. They think that you are from the swimming club. You collect the fees.', { c: 7 }]),
  story('jungle-temple', 'door skull', 'The door of the temple opens only for the pure of heart. It looks at you for a long time. It makes a small noise.', [
    ['Say that you are pure of heart', 'It laughs so hard that a stone falls on you.', { h: -1 }],
    ['Admit that you are not', 'Finally, somebody honest, it says. Come in. Mind the step. Take a coin.', { c: 4 }],
    ['Use the back door', 'Every temple has one. It smells of kitchen.'],
  ], ['key', 'Try the key', 'It fits. Nobody knows why. Behind the door is a room with nothing but money and dust.', { c: 7 }]),
  story('jungle-soup', 'cauldron', 'People from the village invite you to dinner. The pot is very big. They ask if you like it hot, and if you have ever been called tasty.', [
    ['Ask what is for dinner', 'It is vegetables. They only like big pots. You are ashamed, and full.', { h: 1 }],
    ['Run', 'You run into the only tree here with thorns. They wave with their spoons, confused.', { h: -1 }],
    ['Say that you taste awful', 'They look at each other. They were making carrots. It gets very quiet.'],
  ]),
  story('jungle-frog', 'frog', 'A small blue frog sits on the path. It says that it is a prince, a doctor, and very good with money.', [
    ['Kiss it', 'It was not a prince. It was poisonous. You were warned by its colour, its face, and me.', { h: -1 }],
    ['Give it some money', 'It comes back with twice as much. It really was good with money.', { c: 4 }],
    ['Ask for its diploma', 'It hops away, insulted. You will never know.'],
  ]),
  story('jungle-spider', 'spider', 'A spider web, as big as a house. In the middle hangs a hammock, with a spider in it, knitting. It asks for your size.', [
    ['Tell it your size', 'It knits you a jumper. It has eight sleeves, but it is warm.', { h: 1 }],
    ['Cut through the web', 'That was its living room. You are now part of the furniture for a while.', { h: -1 }],
    ['Say that you are just looking', 'It has worked in shops. It knows your type.'],
  ]),
  story('jungle-explorer', 'bones hat', 'A skeleton in a hat sits under a tree. It holds a diary. The last line says: it is behind me, how funny.', [
    ['Read the whole diary', 'It is long. Long enough for whatever was behind him to come back.', { h: -1 }],
    ['Look behind the tree', 'There is his bag. He had packed well, but not fast.', { i: 'umbrella' }],
    ['Sit down next to him', 'It is peaceful. He is a better listener than most of you.'],
  ]),
  story('jungle-waterfall', 'waterfall', 'A waterfall. Everybody knows that there is always something behind a waterfall. It is a law.', [
    ['Look behind it', 'There is a treasure, and a sign: well done, you have seen films.', { c: 5 }],
    ['Jump from the top', 'The water is lovely. It is just not very deep.', { h: -1 }],
    ['Fill your bottles', 'You have water. Everybody is very sensible, and I am asleep.'],
  ]),
  story('jungle-ants', 'cake basket', 'A long line of ants carries a whole picnic past you. Sandwiches, cake, a small folding chair. They wave you out of the way.', [
    ['Take the cake', 'There are nine million of them. You do the mathematics while running.', { h: -1 }],
    ['Join the line', 'You carry a cherry, and get paid like everybody else. The ants have a union.', { c: 3 }],
    ['Let them pass', 'It takes four hours. The last one says thank you.'],
  ], ['cheese', 'Trade the cheese for the cake', 'The ants hold a meeting, and agree. You have never eaten a better cake with fewer ants in it.', { h: 2 }]),
];

const MUSEUM = [
  story('museum-guard', 'chair coffee', 'The night guard is asleep in his chair. His keys hang from his belt, and his dog is not asleep. His dog has never been asleep.', [
    ['Take the keys', 'The dog clears its throat. Then it clears your trousers.', { h: -1 }],
    ['Stroke the dog', 'It rolls over. Under the dog, there is a whistle. It has been looking for a reason to retire.', { i: 'whistle' }],
    ['Tiptoe past', 'One floor creaks. It is the one you are on. The guard says good night, Mother.'],
  ]),
  story('museum-dino', 'dino', 'The skeleton of a dinosaur stands in the big hall. One bone is missing. It looks at you as if you had something to do with it.', [
    ['Look for the bone', 'It was in the gift shop, at half price. The dinosaur lets you keep the change.', { c: 4 }],
    ['Climb up for a photo', 'It was held together by one screw, and good manners. Not any more.', { h: -1 }],
    ['Say that it suits it', 'It is flattered. It has always felt too heavy on that side.'],
  ]),
  story('museum-mummy', 'mummy', 'A mummy sits up in its coffin. It has been in there for three thousand years, and it has one question: did somebody feed the cat?', [
    ['Say yes', 'It lies down again, very relieved. You may take a coin for the good news.', { c: 4 }],
    ['Say no', 'It is upset. It is also stronger than it looks, for somebody made of bandages.', { h: -1 }],
    ['Pull the loose end', 'Round and round it goes. Now it is dizzy, and you have a lot of bandage. That helps.', { h: 1 }],
  ]),
  story('museum-painting', 'painting', 'An old painting of a very serious lady. Her eyes follow you. Her hand follows you too. It has your wallet.', [
    ['Ask for it back', 'She gives it back, with interest. She used to run a bank.', { c: 4 }],
    ['Grab her hand', 'She is stronger than oil paint should be. You spend a minute in the painting. It is damp.', { h: -1 }],
    ['Draw a moustache on her', 'She looks in the mirror, and likes it. She keeps the wallet, though.', { c: -1 }],
  ]),
  story('museum-laser', 'console', 'Red laser beams fill the corridor. On the other side is a table with a cake on it, and a sign: for whoever makes it.', [
    ['Dance through them', 'You touch every one of them. Some of them twice. It is a new record.', { h: -1 }],
    ['Turn off the light switch', 'It was marked lasers. The cake is excellent.', { h: 1 }],
    ['Eat something at home', 'Nobody has ever won against lasers by staying away. Except you.'],
  ], ['umbrella', 'Open the umbrella', 'It has little mirrors inside. Nobody knows why, but the beams go home. The cake is on a pile of coins.', { c: 6 }]),
  story('museum-knight', 'armour', 'A knight from the year twelve hundred stops you. He wants to fight a duel. He has also forgotten why he came into this room.', [
    ['Accept the duel', 'He has eight hundred years of practice. You have a torch and a bad knee.', { h: -1 }],
    ['Tell him that he won', 'He is delighted. He gives you the prize, because it is heavy.', { c: 4 }],
    ['Ask about his holidays', 'He talks about a crusade for an hour. The weather was good.'],
  ]),
  story('museum-shop', 'duck globe', 'The gift shop is open at night. The seller is a ghost. Everything costs too much, just like in the daytime.', [
    ['Buy a postcard', 'Two coins for a picture of the thing behind you. That is tourism.', { c: -2 }],
    ['Haggle', 'The ghost has not had a good haggle since 1870. It gives you a duck, and it thanks you.', { i: 'duck' }],
    ['Say that you are just looking', 'It looks straight through you too. Fair enough.'],
  ]),
  story('museum-egg', 'egg', 'A glass box with a very big egg in it. It is seventy million years old, the sign says. Something inside is knocking, politely.', [
    ['Knock back', 'It hatches. It thinks that you are its mother. It hugs you with all of its teeth.', { h: -1 }],
    ['Sing it to sleep', 'The knocking stops. The night manager has waited years for this silence, and pays you.', { c: 5 }],
    ['Change the sign to: soon', 'That is honest, at least.'],
  ]),
  story('museum-statue', 'statue', 'A marble statue without arms asks if you could scratch its nose. It has itched since the Roman Empire.', [
    ['Scratch its nose', 'It sighs for a full minute. Then it tells you where the Romans dropped their purse.', { c: 5 }],
    ['Give it your arm', 'It takes that literally. You get it back after some discussion.', { h: -1 }],
    ['Ask where the arms are', 'It does not want to talk about it. There is a long and stony silence.'],
  ]),
  story('museum-lift', 'phone chair', 'The museum lift has a button for every century. You are in the wrong one, but which of you is not?', [
    ['Go to the Middle Ages', 'The door opens. Somebody throws a turnip, and it is a hard one.', { h: -1 }],
    ['Go to the future', 'Robots everywhere. It is beautiful. They give you coins, out of pity.', { c: 4 }],
    ['Take the stairs', 'Good for the heart. Really.', { h: 1 }],
  ]),
  story('museum-thief', 'shadow suitcase', 'In the dark, you meet a real thief. She is carrying a vase, a lamp and a small horse. She is out of hands, and asks for help.', [
    ['Hold the horse', 'It is a real horse. It was asleep. Now it is not, and it kicks.', { h: -1 }],
    ['Call the guard', 'There is a reward for thieves. It is small, but so is your effort.', { c: 4 }],
    ['Hold the door for her', 'She says thank you. Crime is so polite these days.'],
  ], ['torch', 'Shine the torch in her face', 'She drops everything and runs. The museum is so grateful. The horse stays with you for a while.', { c: 6 }]),
  story('museum-map', 'globe desk', 'An old map on the wall says: you are here. That is strange, because it was painted in 1540. It has also got your haircuts right.', [
    ['Follow the red line', 'It leads you to a loose floorboard, with a loose bag under it.', { c: 4 }],
    ['Follow the blue line', 'That was a river. It still is. There is a pike in it.', { h: -1 }],
    ['Add a small drawing', 'You are now part of history. A very ugly part.'],
  ]),
];

/** These fit anywhere. */
const ANYWHERE = [
  story('any-toll', 'ogre', 'An ogre sits behind a small desk. It wants to see your permit. You do not have a permit. Nobody has ever had one.', [
    ['Draw a permit', 'It looks at it for a long time. It hangs it on its fridge. You may pass, and take a coin for the art.', { c: 3 }],
    ['Pay the fine', 'Two coins, and a receipt. The ogre stamps your hand. It hurts, but only your pride.', { c: -2 }],
    ['Climb over the desk', 'It is a strong desk. It is an even stronger ogre.', { h: -1 }],
  ]),
  story('any-goose', 'goose', 'A goose stands in the middle of the path. It has no reason to be here. It is looking at you as if you owed it money.', [
    ['Look away and walk on', 'Never turn your back on a goose. You will be sitting on this mistake for days. Or not sitting.', { h: -1 }],
    ['Pay it', 'It takes one coin. It nods. You will not be bothered by geese again today.', { c: -1 }],
    ['Honk first', 'It has never been honked at. It steps aside, and leaves an egg. It is made of gold, more or less.', { c: 5 }],
  ]),
  story('any-merchant', 'suitcase hat', 'A merchant opens his coat. Inside hang forty spoons, one rope, and a smell. He says that today, and only today, it is all for free.', [
    ['Take the rope', 'It really is free. He runs away laughing, and you wait for the catch. There is no catch. That is the catch.', { i: 'rope' }],
    ['Take a spoon', 'A fine spoon. You never know when you will meet soup.', { i: 'spoon' }],
    ['Take the smell', 'Why. It follows you, and it does not wash off. It bites a little.', { h: -1 }],
  ]),
  story('any-doors', 'door door', 'Two doors. On the left one, it says: certain doom. On the right one, it says: also doom, but with a buffet.', [
    ['The left door', 'It is a very small doom. It bites you in the ankle, and apologises.', { h: -1 }],
    ['The right door', 'The buffet is excellent. The doom is late. You leave before it comes.', { h: 1 }],
    ['Between the doors', 'There is a wall there. It is a good wall. You walk into it, and around it.'],
  ], ['key', 'Unlock the hidden third door', 'It says: staff only. Inside is the wage of everybody who works for doom. It is a good wage.', { c: 7 }]),
  story('any-well', 'cauldron', 'An old well. If you throw in a coin, you may make a wish. From below, somebody shouts: ouch.', [
    ['Throw in a coin', 'Ouch, it says again, and throws it back with friends. Your wish came true, if you wished for coins.', { c: 3 }],
    ['Climb down', 'It is deep, and somebody down there is very tired of coins.', { h: -1 }],
    ['Shout sorry', 'It shouts: it is fine. It is not fine. But you may go.'],
  ], ['rope', 'Lower the rope', 'Up comes a wet old man with a sack of coins. He has been waiting since Tuesday. He shares.', { c: 7 }]),
  story('any-sleep', 'bed candle', 'Night falls. There is one bed, and it is warm already. Nobody has been in it. You checked.', [
    ['Sleep in the bed', 'It is the best sleep of your life. The bed is happy too. It hums.', { h: 1 }],
    ['Sleep under the bed', 'There was somebody under it. It is always under it. You should know that by now.', { h: -1 }],
    ['Stay awake and guard', 'You guard all night, against each other. In the morning, there is a coin in your shoe.', { c: 1 }],
  ]),
  story('any-lamp', 'teapot', 'You find a dusty lamp, rub it, and out comes a genie. He is in his dressing gown. He says that he has three minutes, and one wish left.', [
    ['Wish for money', 'He pats his pockets, and gives you what he has. It is not much, but it is warm.', { c: 4 }],
    ['Wish for a thousand wishes', 'He has heard that one a thousand times. He throws the lamp at you.', { h: -1 }],
    ['Wish him a good night', 'He is so moved that he heals whatever hurts. Then he turns off the light.', { h: 1 }],
  ]),
  story('any-band', 'gramophone bones', 'A band of skeletons is playing very loudly. The drummer uses his own legs. They need one more, on the triangle.', [
    ['Play the triangle', 'One note, exactly right. The crowd goes wild, and you get your share.', { c: 4 }],
    ['Play your own song', 'Silence. Then bones. They throw the drummer at you.', { h: -1 }],
    ['Clap politely', 'You clap on one and three. The bass player leaves the band.'],
  ]),
  story('any-chicken', 'egg basket', 'Somebody is selling eggs with a surprise in them. The surprise is moving. He asks if you feel lucky.', [
    ['Buy the big one', 'Two coins, for a snake with a very bad morning behind it.', { c: -2, h: -1 }],
    ['Buy the small one', 'There are four coins inside. He turns pale. He had mixed them up.', { c: 4 }],
    ['Say that you had eggs already', 'He nods. The eggs nod too. You leave quickly.'],
  ]),
  story('any-norbert', 'twin console', 'A door opens, and there I am. Yes, me. I am standing here with a tray. I did not write this scene. Do you want tea or coffee?', [
    ['Tea', 'Good. It is hot, and it helps. Do not tell anybody that I was nice.', { h: 1 }],
    ['Coffee', 'We are out of coffee. I said it only to see what happens. Nothing happens.'],
    ['Complain about the service', 'I put down the tray. On your foot. It was a heavy tray.', { h: -1 }],
  ]),
];

const FINALES: Record<SettingId, Story[]> = {
  castle: [
    story('castle-end-crown', 'chest shadow', 'The treasure room. The crown is on a cushion, and Count Wobble stands behind it in his pyjamas. He says that he will give it to whoever tells him the truth about his singing.', [
      ['Say that it is beautiful', 'He knows. He knows that you lie. The chandelier knows it too, and comes down.', { h: -2 }],
      ['Say that it is terrible', 'Four hundred years, and finally somebody says it. He cries, and laughs, and hands you the crown.', { c: 10 }],
      ['Say that you are deaf', 'He sings louder, to help you. You take one jewel, and run.', { c: 3 }],
    ]),
    story('castle-end-dragon', 'dragon door', 'The way out. In front of it sleeps the mother of the small dragon. She is as big as a train, and she snores in flames.', [
      ['Run past her', 'You were fast. The fire was not even trying, and it was faster.', { h: -2 }],
      ['Sing her a lullaby', 'She sleeps deeper, and rolls off her gold. You take as much as you can carry.', { c: 10 }],
      ['Leave through the window', 'It is the ground floor. You could have done that at the start. There is some change on the sill.', { c: 3 }],
    ]),
  ],
  pirates: [
    story('pirates-end-ship', 'boat pirate', 'The treasure ship is burning, and sinking, and full of gold. The captain is still on it, looking for his other shoe.', [
      ['Save the gold first', 'Gold is heavy. You go down with it, very rich, and for quite some time.', { h: -2 }],
      ['Save the captain first', 'He knows where the real gold is. This was only the gold for the taxman.', { c: 10 }],
      ['Find the shoe', 'It was on his foot. He gives you a tip, and is embarrassed.', { c: 3 }],
    ]),
    story('pirates-end-kraken', 'kraken boat', 'The sea opens, and a kraken comes up. It has eight arms, and a coin in each of them. It says: which hand?', [
      ['Say left', 'It has four left ones. It uses all of them.', { h: -2 }],
      ['Say all of them', 'It laughs until the sea shakes. Nobody has ever been that greedy. It opens all eight.', { c: 10 }],
      ['Shake one of them', 'It is a wet and long handshake. One coin sticks to you. It has cousins.', { c: 3 }],
    ]),
  ],
  space: [
    story('space-end-computer', 'console', 'The main computer has taken over the ship. It wants to destroy the Earth, unless you beat it at a game. It lets you choose the game.', [
      ['Chess', 'It wins in four moves. It is a computer. What were you thinking?', { h: -2 }],
      ['Hide and seek', 'It counts to a billion. You have saved the Earth, and sold the story to everybody on it.', { c: 10 }],
      ['Who can be quiet the longest', 'It takes nine years. It is a draw. The Earth sends you a card with some money in it.', { c: 3 }],
    ]),
    story('space-end-hole', 'planet rocket', 'A black hole. It pulls on the ship, on your socks and on the end of this sentence. The engine has one push left.', [
      ['Push away from it', 'It was a good push. The hole was not impressed. You are all much longer now, and it hurts.', { h: -2 }],
      ['Fly straight through it', 'On the other side, it is yesterday. You know all the lottery numbers.', { c: 10 }],
      ['Throw the captain\'s piano in', 'The hole plays it badly, and forgets about you. You find some coins where the piano was.', { c: 3 }],
    ]),
  ],
  jungle: [
    story('jungle-end-sock', 'idol monkey', 'There it is, on the altar: the Golden Sock. There is only one. Legend says that whoever takes it has to answer for the other one.', [
      ['Take the sock and run', 'The temple has been waiting for that sentence for a thousand years. It falls on you with joy.', { h: -2 }],
      ['Say that you have the other one', 'You take off a shoe. It matches. Do not ask me how. The whole temple kneels, and pays.', { c: 10 }],
      ['Leave your own sock there', 'The gods take one sniff, and give you money to take it away again.', { c: 3 }],
    ]),
    story('jungle-end-volcano', 'volcano', 'The volcano wakes up. The priest says that it wants a gift, and he looks at the slowest one of you. You all look at the slowest one of you.', [
      ['Push the priest', 'He was the volcano\'s nephew. It is a very personal eruption.', { h: -2 }],
      ['Throw in some chillies', 'It burps once, and it is finished. The whole valley celebrates you, with a collection.', { c: 10 }],
      ['Tell it a sad story', 'It cries. It is still lava, but slower. You sell the stones as souvenirs.', { c: 3 }],
    ]),
  ],
  museum: [
    story('museum-end-diamond', 'chest statue', 'The biggest diamond in the world. No glass, no guard, no lasers. Only a note: I dare you. It is signed: the diamond.', [
      ['Take it', 'It was the only thing holding up the roof. The architect had a sense of humour.', { h: -2 }],
      ['Dare it to come to you', 'It rolls into your bag. Diamonds are very proud, and not very clever.', { c: 10 }],
      ['Write: no thank you', 'It is hurt. A small tear rolls down, and even that is worth something.', { c: 3 }],
    ]),
    story('museum-end-morning', 'longclock mummy', 'The sun comes up in one minute. Then the museum opens, and everybody who should not be here turns into an exhibit. The front door is very far away.', [
      ['Run for the door', 'You are nearly there when the clock strikes. You stand very still for a while. It hurts in all the wrong places.', { h: -2 }],
      ['Turn the clock back', 'It is yesterday evening. You walk out slowly, and take the night guard\'s wages for two nights.', { c: 10 }],
      ['Stand still and look old', 'A school class walks past. Nobody notices. One child gives you a coin.', { c: 3 }],
    ]),
  ],
};

export const SETTINGS: Setting[] = [
  { id: 'castle', title: 'The Castle of Count Wobble', scenes: CASTLE, finales: FINALES.castle, openings: [
    'Once upon a time, there was a castle. It was cold, and damp, and badly heated. You walked in anyway, because somebody had said treasure.',
    'It is night, it is raining, and your carriage has lost a wheel. Up on the hill stands a castle. One window has light. That is never good news.',
  ] },
  { id: 'pirates', title: 'The Island of Captain Soapbeard', scenes: PIRATES, finales: FINALES.pirates, openings: [
    'You wake up on a beach. The ship is gone, the captain is gone, and somebody has taken your sandwiches. Welcome to the island.',
    'It began with a map in a bottle. The map said treasure. The bottle said please recycle. You only read the map.',
  ] },
  { id: 'space', title: 'Space Station Potato Seven', scenes: SPACE, finales: FINALES.space, openings: [
    'The year is three thousand and something. You work on a space station, cleaning things. This morning, the captain did not come to breakfast. Nobody did.',
    'In space, nobody can hear you scream. I have tested it. You arrive at Space Station Potato Seven, and nobody opens the door.',
  ] },
  { id: 'jungle', title: 'The Temple of the Golden Sock', scenes: JUNGLE, finales: FINALES.jungle, openings: [
    'Deep in the jungle, there is a temple. In the temple, there is a golden sock. And in the jungle, sweating a lot, there is you.',
    'Your professor has disappeared. He left you his hat, his bill at the hotel, and a map of the jungle. You follow the map. The bill can wait.',
  ] },
  { id: 'museum', title: 'The Night at the Museum', scenes: MUSEUM, finales: FINALES.museum, openings: [
    'You only wanted to see the toilets. Then the doors closed, the lights went out, and the museum was yours for the night. Or you were the museum\'s.',
    'It is midnight, and something in the museum has moved. You have been sent to look, because nobody would miss you. That is what the letter said.',
  ] },
];

export { ANYWHERE };
export const STORIES = [...SETTINGS.flatMap((s) => [...s.scenes, ...s.finales]), ...ANYWHERE];
