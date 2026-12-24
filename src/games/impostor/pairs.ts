export type Kind = 'word' | 'number' | 'who' | 'finish' | 'rate';

/** Two questions that can get the same answer. Either of them can be the real one. */
export interface Pair {
  id: string;
  kind: Kind;
  questions: [string, string];
  /** Answers that suit both questions, for players who do not answer and for virtual ones. */
  both: string[];
  /** Only for numbers: the highest one, and the range of answers that suit both. */
  max: number;
  usual: [low: number, high: number];
}

const rows = (raw: string) => raw.trim().split('\n').map((line) => line.split('|').map((part) => part.trim()));

const WORD = `
Name something you find in a fridge.|Name something you find in a bathroom.|water, cream, a light, something sticky
What would you take to a desert island?|What would you take to a boring wedding?|a book, water, snacks, a friend
Name something that smells terrible.|Name something you would hide from your parents.|old socks, stinky cheese, a dead fish, my shoes
Which animal would you like as a pet?|Which animal would be a terrible teacher?|a parrot, a cat, an owl, a monkey
Name something bigger than a car.|Name something you could never hide under a bed.|a whale, a house, a volcano, a dinosaur
What would you put on a pizza?|What would you put in the sandwich of an enemy?|onions, fish, hot chilli, mushrooms
What do you shout when you win?|What do you shout when you hurt your toe?|come on, oh my goodness, I knew it, aaah
What is a good name for a dog?|What is a good name for a pirate?|Captain, Rex, Buster, Patch
What is a good name for a boat?|What is a good name for a cow?|Daisy, Bubbles, Big Bertha, Princess
What do you need for a good party?|What do you need to rob a bank?|music, friends, bags, a plan
What would a ghost complain about?|What would your neighbour complain about?|the noise, the cold, other people, the dog
What does a king do all day?|What does a cat do all day?|sleep, eat, stare at people, give orders
Name something you should never lick.|Name something you should never sit on.|a cactus, a battery, a hedgehog, a frozen pole
Name something that is always too short.|Name something that is always too expensive.|holidays, trousers, a haircut, a cinema trip
What do you do when nobody is looking?|What do you do when you are bored?|eat biscuits, sing, dance, pick my nose
Name something babies do all the time.|Name something grandfathers do all the time.|sleep, burp, dribble, lose their teeth
What is in the pocket of a wizard?|What is in the bag of a teacher?|an old sweet, keys, a strange book, a handkerchief
Name something that makes a lot of noise.|Name something you would not want on your head.|a drum, a baby, an elephant, a helicopter
Name something people do on a beach.|Name something people should not do in a museum.|run, shout, eat ice cream, take off their shoes
What do people queue for?|What do people fight about?|toilets, tickets, food, new phones
What can you do with a spoon?|What can you do with a shoe?|hit a drum, dig a hole, throw it, squash a pea
What would you buy with a million?|What would you steal from a castle?|a crown, a horse, a huge bed, a painting
What would you eat at the cinema?|What would you throw at a bad singer?|popcorn, ice cream, crisps, grapes
Name a good reason to be late.|Name a good reason to leave a party early.|a headache, feeding the cat, I was tired, the last bus
Name something soft.|Name something you could throw at a brother or sister.|a pillow, a sock, a teddy bear, a sponge
Name something you see in the sky.|Name something that scares a dog.|thunder, a plane, a big bird, fireworks
What would you take into space?|What would you take to the dentist?|a toothbrush, music, courage, my mum
What do people do in the bath?|What do people do in a traffic jam?|sing, fall asleep, think, look at their phone
Name something that has legs but cannot walk.|Name something you find in an attic.|a table, an old chair, a bed, trousers
Name something very slow.|Name something that lives under a stone.|a snail, a worm, a tortoise, my uncle
What do you never share?|What do you lose all the time?|my phone, my chocolate, my socks, my toothbrush
Name something a robot cannot do.|Name something you cannot do with your mouth full.|sing, whistle, laugh, tell a joke
Which job is harder than it looks?|Which job would you never give to a monkey?|pilot, teacher, clown, hairdresser
What is the best thing about winter?|What is the best thing about being ill?|staying in bed, hot chocolate, soup, no school
What would you do first if you were invisible?|What would you do first as ruler of the world?|scare my friends, take free sweets, move into a palace, travel for free
Name something that goes up and down.|Name something that makes you feel sick.|a lift, a roller coaster, a boat, my uncle driving
What do you say to a baby?|What do you say to your phone?|good morning, please stop, not now, what do you want
What do you not want in your soup?|What do you not want in your bed?|a spider, a hair, a frog, sand
What is better when it is cold?|What is better when somebody else makes it?|lemonade, pizza, a sandwich, ice cream
What is a terrible present for your mother?|What is a terrible present for a fish?|a towel, an umbrella, a bicycle, a cat
Name something you see at a wedding.|Name something you see at a funeral.|flowers, crying people, cake, a long speech
What does a dragon have for breakfast?|What does a very rich person have for breakfast?|eggs, a whole cow, burnt toast, something golden
What can you do with your nose?|What can you do with a balloon?|blow it, squeeze it, paint it, poke it
Name something that is hard to carry.|Name something that is hard to wrap as a present.|a ladder, a horse, a piano, a snowman
What do you do the day before a holiday?|What would you do the day before the end of the world?|pack a bag, call my mum, panic, empty the fridge
What does a superhero need?|What does a plumber need?|gloves, a belt, strong arms, a van
`;

const FINISH = `
The worst thing to find in my shoe is ____|The worst thing to find in my sandwich is ____|a spider, a snail, a toe, chewing gum
I would never trust a person with ____|I would never trust a dog with ____|my dinner, my shoes, sharp teeth, my homework
If I were a king or queen, I would ban ____|If I were a teacher, I would ban ____|homework, Mondays, loud chewing, phones
My superpower would be ____|My worst habit is ____|sleeping anywhere, talking too much, eating very fast, vanishing when there is work
At night, my sofa secretly ____|When I am out, my family secretly ____|dances, laughs at me, eats my snacks, plans something
The secret ingredient of my soup is ____|The secret ingredient of my perfume is ____|old socks, garlic, love, lemon
On my first day as a pirate, I would ____|On my first day as prime minister, I would ____|steal something, take a nap, buy a parrot, shout at everybody
The Moon is secretly made of ____|School food is secretly made of ____|cheese, cardboard, dust, leftovers
My last words will be ____|My first words were ____|no, more cake, where is mum, it was not me
Never go to bed without ____|Never go into the jungle without ____|a torch, a blanket, socks, a snack
The best way to wake somebody up is ____|The best way to scare a bear is ____|shouting, a trumpet, cold water, singing badly
The film about my life is called ____|The horror film about a potato is called ____|Too Hungry, Alone in the Kitchen, Slowly Getting Old, Help
A good friend always ____|A good dog always ____|listens, shares the sofa, waits for me, comes when I call
Real adults never ____|Real pirates never ____|cry, ask for directions, eat vegetables, tidy up
If animals could talk, they would ask for ____|If babies could talk, they would ask for ____|more food, a hug, silence, a better name
I knew the party was over when I saw ____|I knew the ship was sinking when I saw ____|everybody running, water everywhere, the band leaving, my cake swim away
My neighbour is probably ____|My first teacher was probably ____|a spy, a robot, a vampire, very tired
For my birthday, please do not give me ____|For my last meal, please do not give me ____|broccoli, cold soup, a cactus, an old fish
The first thing I would teach an alien is ____|The first thing I would teach a baby is ____|to say hello, to dance, how to use a spoon, football
In the future, people will only eat ____|On my pirate ship, people only eat ____|insects, soup, dry bread, fish
My mother always says ____|My stomach always says ____|more, hurry up, not again, where is dinner
Nothing is more beautiful than ____|Nothing is louder than ____|my voice, the sea, a baby, my grandma laughing
The dentist laughed, because I had ____|The police stopped me, because I had ____|a fish in my pocket, a banana in my ear, green teeth, a toy sword
If I were a ghost, I would live in ____|If I were a millionaire, I would live in ____|a castle, a bakery, my old school, a hotel
The worst place to fall asleep is ____|The worst place to sneeze is ____|on a stage, in a helicopter, at the dentist, in a lion cage
My secret plan for tomorrow is ____|My secret plan for world peace is ____|free cake, a long nap, doing nothing, hugging everybody
You know that somebody is rich by their ____|You know that somebody is evil by their ____|shoes, laugh, cat, teeth
I would be brave enough to fight ____|I would be silly enough to marry ____|a goose, a small dragon, my neighbour, a snowman
A racing car runs on ____|My brain runs on ____|coffee, sugar, hope, old chips
Under my bed, there is ____|In my garden, there is ____|a monster, a lost sock, a hole, a very old cake
A perfect sandwich needs ____|A perfect holiday needs ____|cheese, salt, nobody to share it with, far too much butter
I cannot sleep because of ____|I cannot dance because of ____|my knees, my neighbours, my feet, the dog
Cats think that people are ____|Aliens think that people are ____|stupid, servants, delicious, very slow
My favourite sound is ____|The most annoying sound is ____|my own voice, rain, snoring, an ice cream van
The secret hobby of my grandmother is ____|The secret hobby of a vampire is ____|knitting, boxing, singing at night, collecting teeth
The best excuse for being late is ____|The best reason to call the fire brigade is ____|a cat in a tree, a small fire, a locked door, my brother
I would swap my best friend for ____|I would swap my oldest sock for ____|a sandwich, a pony, one euro, nothing
On my statue, it will say ____|On my front door, it should say ____|go away, do not touch, welcome, beware of the dog
Snow is really just ____|Homework is really just ____|a nuisance, a punishment, white paper, work for my parents
A robot in my house would have to ____|A servant in my castle would have to ____|clean my room, sing to me, carry me, tell me I am great
I would miss my own wedding because of ____|I would end up in prison because of ____|my hair, cake, my brother, a very fast horse
A good magician always hides ____|A good parent always hides ____|the sweets, a rabbit, the truth, the scissors
My worst haircut looked like ____|My first cake looked like ____|a nest, a hedgehog, a volcano, an accident
`;

const NUMBER = `
How many biscuits are too many?|How many cousins are too many?|50|6|20
How many pillows does a bed need?|How many cats does a house need?|20|1|5
How many minutes should a shower take?|How many minutes should a goodbye take?|60|3|15
How many times a day do you look in the mirror?|How many times a day do you look in the fridge?|50|3|12
How many hours a day should a child sleep?|How many hours a day should a cat sleep?|24|8|16
How many friends does a person need?|How many pairs of shoes does a person need?|50|3|10
How many days could you live without your phone?|How many days could you live without cheese?|100|2|30
How many people fit in your bathroom?|How many people could you cook for?|30|3|8
At what age is somebody too old for a bouncy castle?|At what age is somebody too old to drive?|100|60|90
How many ducks could you beat in a fight?|How many pancakes could you eat in one go?|50|4|15
How many seconds can you stand on one leg?|How many seconds can you keep a secret?|100|10|60
How many sweets should a child have every day?|How many vegetables should a child have every day?|20|2|5
How many times should you knock before you walk in?|How many times should you say sorry for a broken vase?|20|2|5
How many balloons do you need for a party?|How many balloons do you need to lift a dog?|100|15|60
How many minutes late is rude?|How many minutes would you wait for a slow friend?|60|10|25
How many eggs can you carry without a bag?|How many eggs can you eat in one day?|20|3|8
How many questions may a child ask before breakfast?|How many times may an alarm clock ring before you get up?|20|2|6
How many spiders live in your home?|How many pens are there in your home?|100|5|40
How many jokes do you know?|How many songs can you sing from start to end?|50|3|15
How many wheels should a really good car have?|How many legs should a really good pet have?|20|4|8
How many metres can you run before you need a rest?|How many metres can you swim before you need a rest?|100|20|80
How many teeth does a shark need?|How many chips are a proper portion?|100|20|60
How many people should know the code of your phone?|How many people have seen you cry this year?|20|1|4
How many days can you wear the same socks?|How many days can you use the same towel?|20|2|7
How many marshmallows fit in your mouth?|How many marshmallows belong in one hot chocolate?|20|3|9
How many minutes do you need to get dressed?|How many minutes do you need to find your keys?|60|3|15
How many months should a holiday last?|How many months should a winter last?|12|1|4
How many penguins would you invite to a party?|How many aunts would you invite to a party?|30|2|10
How many scoops of ice cream should be allowed?|How many pets per person should be allowed?|20|2|5
How many hours could you talk without stopping?|How many hours could you stay silent?|24|1|5
How many buttons does a remote control need?|How many pockets does a pair of trousers need?|50|4|12
How many wasps does it take to ruin a picnic?|How many children does it take to ruin a picnic?|20|1|5
How many stairs can you climb before you complain?|How many kilos can you carry before you complain?|100|10|40
How many doors does a castle need?|How many ghosts does a castle need?|100|5|40
How many dinosaurs should a zoo have?|How many guests fit in your home?|50|8|25
How many weeks before Christmas may somebody sing about it?|How many weeks before Christmas do you buy presents?|50|1|8
How many bites do you need for a banana?|How many bites do you need for a hamburger?|20|4|10
How many towels does a family need?|How many chairs does a family need?|50|4|15
How many times have you fallen off something?|How many times has an insect stung you?|50|2|10
How many words should a parrot know?|How many words does a good thank-you letter need?|100|10|60
How many hats should a person own?|How many umbrellas should a person own?|20|1|4
How many seconds should a hug last?|How many seconds should a handshake last?|60|2|8
How many monkeys could do your job or your homework?|How many monkeys does it take to run a school?|50|3|20
`;

const WHO = `
Who would survive longest on a desert island?|Who would cry first in a horror film?
Who would be the best president?|Who would be the best pirate?
Who would laugh at a funeral?|Who would fall asleep at a wedding?
Who would get lost in a supermarket?|Who would make friends in a supermarket?
Who would forget their own birthday?|Who would plan their own birthday a year ahead?
Who would win a fight against a goose?|Who would lose a fight against a goose?
Who would eat something from the floor?|Who would send food back in a restaurant?
Who would be a good spy?|Who would be a good clown?
Who would be the worst babysitter?|Who would be the worst burglar?
Who would adopt ten cats?|Who would spend all their money in one day?
Who would sleep through an earthquake?|Who would scream loudest in an earthquake?
Who would break an expensive vase?|Who would glue a broken vase and say nothing?
Who would be the strictest teacher?|Who would be sent out of the classroom first?
Who would eat a worm for money?|Who would pay somebody to eat a worm?
Who would you want with you when the zombies come?|Who would be the first to become a zombie?
Who would take the longest to pack a suitcase?|Who would miss a plane by one minute?
Who would tell a secret first?|Who would tell the best lie?
Who could become a famous singer?|Who could become famous for something embarrassing?
Who would stop to help a lost snail?|Who would lose a race against a snail?
Who will be the grumpiest grandparent?|Who will be the wildest grandparent?
Who would cheat at cards?|Who would get angry about a game of cards?
Who belongs in a circus?|Who belongs in a royal palace?
Who would get stuck in a chimney?|Who would climb on the roof to get a ball?
Who would make friends with a ghost?|Who would run away from a ghost the fastest?
Who would you trust with your last biscuit?|Who would steal your last biscuit?
Who would win a cooking competition?|Who would set a kitchen on fire?
Who would buy something completely useless?|Who would sell you something completely useless?
Who laughs at their own jokes?|Who would understand a joke one day later?
Who would be happy in a tree house?|Who would be happy in a shopping centre?
Who would be the best detective?|Who looks guilty even when they did nothing?
Who would wave at a stranger by mistake?|Who practises waving like a king or queen?
Who would win a shouting contest?|Who would win a staring contest?
Who would pack too much for one weekend?|Who would forget to pack any socks?
Who would teach a parrot bad manners?|Who would teach a parrot to sing?
Who would jump into a cold lake first?|Who would only put one toe in a cold lake?
Who would be the best boss?|Who would lose their job on the first day?
Who would argue with a robot?|Who would say thank you to a robot?
Who would fly to the Moon tomorrow?|Who would feel sick on a boat?
Who would wear a costume to a normal dinner?|Who would wear pyjamas to an important meeting?
Who would find a buried treasure?|Who would bury a treasure and forget where?
Who would you choose as your lawyer?|Who will need a lawyer one day?
Who do dogs love?|Who would be chased by a small dog?
Who would write a very long letter of complaint?|Who would write a very long poem about themselves?
Who could stay silent for one hour?|Who could live for one week without a phone?
`;

const RATE = `
how brave are you?|how hungry are you?
how much do you like Mondays?|how much do you like spiders?
how good are you at dancing?|how good are you at cooking?
how tidy is your room?|how tidy is your hair?
how scary is a clown?|how scary is a goose?
how much do you trust the people in this room?|how much do you trust a pigeon?
how useful is mathematics?|how useful is a unicorn?
how well can you keep a secret?|how well can you sing?
how good would you be as a spy?|how good would you be as a babysitter?
how bad is cold soup?|how bad are wet socks?
how funny are you?|how funny is it when somebody falls over?
how strong are you?|how strong is your grandmother?
how nice is the smell of rain?|how nice is the smell of your feet?
how dangerous is a hungry child?|how dangerous is a hungry swan?
how much do you like surprises?|how much do you like early mornings?
how good are you at losing?|how good are you at waiting?
how cute is a baby?|how cute is a hamster?
how much would you enjoy life in a castle?|how much would you enjoy life in a submarine?
how annoying is a mosquito?|how annoying is Norbert?
how well would you survive an attack by zombies?|how well would you survive a week without a phone?
how tasty is pineapple on a pizza?|how tasty is broccoli?
how clever is an octopus?|how clever is your best friend?
how hard is it to get out of bed?|how hard is it to stop eating crisps?
how much do you like your own voice?|how much do you like your own nose?
how fast can you run?|how fast can you eat?
how important is breakfast?|how important is a nap?
how good is your memory?|how good is your handwriting?
how embarrassing is it to fall over in the street?|how embarrassing is it to forget the name of somebody?
how much do you believe in ghosts?|how much do you believe in aliens?
how loud are you?|how loud is your family?
how patient are you with computers?|how patient are you with small children?
how much fun is a museum?|how much fun is a supermarket?
how good would you be as a king or queen?|how good would you be as a football referee?
how bad is it to burp at dinner?|how bad is it to sing at dinner?
how comfortable is a tent?|how comfortable is a bus?
how good are you at giving presents?|how good are you at giving advice?
how much do you like raisins?|how much do you like mushrooms?
how angry do slow walkers make you?|how angry does slow internet make you?
how likely is it that your neighbour is a spy?|how likely is it that you will be famous?
how good is a picnic in the rain?|how good is a holiday with the whole family?
how well would you do in a quiz about your family?|how well would you do in a quiz about dinosaurs?
how much would you like to read minds?|how much would you like to talk to pigeons?
`;

export const RATINGS = 10;

function pairs(kind: Kind, raw: string): Pair[] {
  return rows(raw).map(([a, b, ...more]) => {
    const [max, low, high] = kind === 'number' ? more.map(Number) : [RATINGS, 3, 8];
    const texts = kind === 'word' || kind === 'finish';
    const full = (text: string) => (kind === 'rate' ? `From 1 to 10, ${text}` : text);
    return {
      id: `${kind}: ${a}`, kind, questions: [full(a), full(b)], both: texts ? more[0].split(',').map((t) => t.trim()) : [], max, usual: [low, high],
    };
  });
}

export const KINDS: Record<Kind, Pair[]> = {
  word: pairs('word', WORD),
  number: pairs('number', NUMBER),
  who: pairs('who', WHO),
  finish: pairs('finish', FINISH),
  rate: pairs('rate', RATE),
};
export const PAIRS = Object.values(KINDS).flat();
