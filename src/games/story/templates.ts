import type { GapKind, SettingId } from './view.ts';

export interface Gap {
  kind: GapKind;
  /** The fixed text, which Norbert reads. It ends with a colon, so that anything fits after it. */
  text: string;
  /** What a phone asks, without giving the story away. */
  question: string;
  /** Norbert's own, for people who are late and for his surprises. */
  answers: string[];
}

export interface Template {
  id: string;
  art: SettingId;
  title: string;
  gaps: Gap[];
}

/** One gap per line: kind | text | question | answers. */
function tale(id: string, art: SettingId, title: string, gaps: string): Template {
  return {
    id, art, title,
    gaps: gaps.trim().split('\n').map((line) => {
      const [kind, text, question, answers] = line.split('|').map((s) => s.trim());
      return { kind: kind as GapKind, text, question, answers: answers.split(' / ') };
    }),
  };
}

export const TEMPLATES: Template[] = [
  tale('bus-nowhere', 'bus', 'The Bus to Nowhere', `
who | The school trip left three hours late. The driver was: | Who should never drive a bus? | a pirate with one map / somebody's grandmother, in a hurry / a goose with a licence / the man who sold us the bus
with | In the front seat, already feeling sick, sat: | Who would you hate to sit next to for nine hours? | a very chatty dentist / the headmaster's twin / a clown on his day off / my uncle and his tuba
where | They were going to a museum. Instead, the bus stopped at: | What is the most boring place in the world? | the national gravel centre / a car park with a view of a car park / a shop that only sells beige / the world's second largest puddle
say | The teacher took the microphone and said: | What does a teacher say when everything is going wrong? | Nobody panic. I will do it for all of us. / This is all part of the lesson. / Who has eaten the map? / Look at the lovely cows, please.
thing | For lunch, everybody received: | What is the worst thing to find in your lunch box? | one warm grape / a sandwich with a zip / yesterday's soup, in a bag / a small, angry crab
wrong | On the way home, there was a tiny problem: | What could go wrong on a motorway? | the wheels went on without them / it rained custard / everybody was on the roof / the bus fell in love with a tractor
end | The parents never heard the truth. They heard this excuse: | What is a good excuse for coming home three days late? | We were very well hidden. / Time works differently in Wales. / A duck needed us. / We walked slowly.`),
  tale('bus-museum', 'bus', 'Please Do Not Touch the Dinosaur', `
where | Class 4B got off the bus in front of: | Invent a museum that nobody would visit. | the Museum of Damp / the Hall of Famous Elbows / the Sock Museum, left foot only / the House of Quiet Spoons
who | Their guide had worked there for ninety years. It was: | Who knows too much about everything? | an owl in a waistcoat / a man made mostly of dust / a librarian who never blinks / the mummy from room six
say | The first rule of the tour was: | Invent a very strange rule. | Never look at the carpet. / No whistling near the cheese. / Walk like you owe somebody money. / If it moves, apologise.
do | One boy did not listen. He was found: | What should you never do in a museum? | ironing a painting / riding the dinosaur / swapping all the labels / asleep in a Viking
wrong | The alarm rang, and at once: | What happens when you press a big red button? | the floor became a slide / every statue sneezed / all the lights turned green and rude / a choir came out of the wall
reply | The guide sighed, and only said: | What do you say when somebody breaks your favourite thing? | That was my mother's. / I will get the big broom. / It was ugly anyway. / Now I can finally go home.
end | Today, there is a new object in the museum. It is: | What from your home belongs in a museum? | the last clean towel / a remote control from before time / one sock, never explained / the class, behind glass`),
  tale('bus-camera', 'bus', 'The Class Photo', `
who | Once a year, a photographer visits the school. This year it was: | Who would take terrible photos? | a man with very long thumbs / a nervous octopus / my aunt, who only photographs feet / a cloud with a camera
do | To make everybody smile, the photographer began: | What is an odd way to make people laugh? | wrestling a balloon / reading out the phone book, sadly / dancing with a mop / showing us his bank account
with | In the back row, somebody had brought: | Who or what should not come to school with you? | a goat in a tie / three spare brothers / a cousin who bites / a cardboard copy of himself
say | Just before the flash, a small voice said: | What is the worst thing to hear just before a photo? | Is that my tooth? / Do not look down. / I need to sneeze. / There was a spider on that hat.
wrong | Nobody was ready for what happened next: | Name a disaster that takes one second. | forty sneezes at once / the wall gave up / all the hair went north / the bench remembered it was a horse
end | The photo still hangs in the school. Under it, a sign says: | Write a sign for a very embarrassing photo. | We have asked them to leave. / Before the incident. / Not for sale. We tried. / Please look away.`),

  tale('space-toilet', 'space', 'Trouble on the Starship Beige', `
who | In the year 3000, the bravest ship in space was led by: | Who would be a terrible captain? | Captain Kevin, aged six / a jellyfish with ambition / somebody who gets sick in lifts / the runner-up of a pie contest
with | The only other person on board was: | Who would you not want to be stuck in a lift with? | a robot that only complains / his old maths teacher / a man who hums / two bees in a coat
where | Their mission was to find: | What is always impossible to find? | the end of the sticky tape / a quiet place to eat crisps / the planet of lost socks / a pen that works
thing | The engine of the ship did not use fuel. It used: | What do you have far too much of at home? | birthday candles / old phone chargers / the tears of accountants / plastic bags full of plastic bags
wrong | Halfway to the moon, a red light went on. It meant: | What is the worst warning light a car could have? | your mother is calling / somebody left the door open / the tea is cold / the car is disappointed in you
say | The captain stood up, very calm, and said: | What would you say if you had to be brave right now? | I would like to go home. / Everybody hold my hand. / Press all of them. / I was never really a captain.
end | They were never seen again. But last week, a postcard came. It said: | Write a very short postcard from a strange place. | The food floats. Send forks. / We live here now. Do not visit. / The locals are cheese. / Wrong planet. Lovely weather.`),
  tale('space-guest', 'space', 'The Visitor from Planet Nine', `
where | One night, a flying saucer landed right on top of: | What would you not mind losing in an accident? | the neighbour's caravan / the dentist / a statue of nobody / the school piano
who | A door opened with a hiss, and out came: | Describe somebody you would not open the door to. | something with nine knees / a salesman from the stars / a very small king / a woman made of soup
say | It looked around, and its first words were: | What is the first thing you say when you wake up? | Is this the queue? / Five more minutes. / Who moved my legs? / I smell toast. Give it to me.
thing | As a gift for the people of Earth, it had brought: | What is the worst present you could get? | half a candle / a used toothbrush in a bow / a gym membership / a jar of somebody else's hair
news | The next morning, every newspaper had the same headline: | Write a newspaper headline about a very dull day. | MAN FINDS SPOON WHERE HE LEFT IT / RAIN EXPECTED, THEN NOT / DOG LOOKS AT OTHER DOG / WINDOW STILL OPEN, SAYS WOMAN
do | The army came, and tried to stop it by: | What is a useless way to win a fight? | throwing warm towels / walking backwards, slowly / asking for its manager / singing a lullaby in tanks
end | In the end, the visitor went home. It gave us this review: | Write a review of your own family. | Two stars. Too much shouting. / Nice garden, strange teeth. / Would not invade again. / The small one bit me.`),
  tale('space-pizza', 'space', 'Pizza Delivery to Mars', `
thing | The order came in at midnight. One large pizza with: | What should never be on a pizza? | gravel, extra crispy / toothpaste and regret / one whole boot / live olives
who | Only one driver was free. It was: | Who is always late for everything? | Slow Barry / a snail with a helmet / the woman who parks the moon / a man still tying his shoes from Tuesday
do | It is a seven month flight. To pass the time, the driver kept: | What do you do when you are terribly bored? | counting his own teeth / arguing with a lamp / writing letters to a potato / practising how to blink
wrong | Near the moon, the pizza began to: | What would be scary if food could do it? | hum the national anthem / whisper everybody's secrets / grow a small moustache / look back at him
who | The door on Mars was opened, at last, by: | Who would you least expect to find in your kitchen? | the queen, in a bathrobe / six penguins and a lawyer / the driver's own mother / a Martian with a coupon
say | The customer looked in the box and said: | What do you say when you get the wrong food? | This one is still breathing. / I ordered a taxi. / I shall eat it out of spite. / Where is the other half of the cow?
end | The driver did not get a tip. He got this advice: | Give a piece of completely useless advice. | Never trust a round window. / Chew before you arrive. / Always carry a second nose. / Buy a hat. Then wait.`),

  tale('wedding-sideways', 'wedding', 'The Wedding That Went Sideways', `
who | Everybody cried when the bride walked in. The bride was: | Who would look wonderful in a big white dress? | a retired wrestler called Doreen / the postman, by mistake / a swan with a secret / my old gym teacher
with | At the altar, sweating a little, stood: | Who is always nervous? | a scarecrow in his best hat / a man who thought it was a bank / a meerkat in a rented suit / the wrong twin
where | The church was full, so they got married in: | Name a terrible place for a party. | the lift, in groups of four / a tunnel / the reptile house / a bath shop during a sale
say | The vows were short. The first one promised: | Promise somebody something very small. | I will sometimes listen. / You may have the big spoon. / I will never sing before noon. / Half of my biscuits, on Sundays.
reply | And the other one answered: | What do you say when you have not been listening? | Could you repeat the middle part? / Yes. No. Which one is good? / I agree with the hat. / I was thinking about ham.
wrong | Then somebody at the back stood up and objected, because of: | What is a silly reason to be angry? | the shape of the cake / an argument about a ladder in 1994 / the bride's opinion on raisins / a parking space
end | They are still together. The secret of their happy marriage is: | What is the secret of a long life? | separate continents / never opening the shed / soup, twice a day / they both forgot`),
  tale('wedding-cake', 'wedding', 'Who Ate the Cake?', `
thing | The wedding cake had nine floors and tasted of: | What is the most disgusting flavour of ice cream? | wet dog and mint / candle / my grandfather's hat / Tuesday
who | At ten past three, it was gone. The last one near it was: | Who always looks guilty? | the vicar, chewing / a bridesmaid shaped like a cake / a dog who will not make eye contact / Uncle Gary, as usual
do | A witness had seen that person in the garden: | What do people only do when they think nobody is watching? | hugging a fridge / licking the furniture / practising an evil laugh / burying a spoon
say | When they asked, the answer was: | What do you say when you are caught? | It was like that when I got here. / I do not even own a mouth. / The cake started it. / Define eat.
where | The missing cake was found, half eaten, in: | Where would you hide something very big? | the organ / the groom / a boat that nobody mentioned / the dress
news | The band stopped playing, and the singer announced: | Announce something nobody wants to hear. | We only know this one song. / Somebody's car is swimming. / The toilet is now a museum. / There is a second speech.
end | Since that day, at every wedding, the guests must: | Invent a silly law. | show their teeth at the door / eat with their elbows / wear a bell / swear on a sausage roll`),
  tale('wedding-royal', 'wedding', 'The Prince and the Wrong Shoe', `
who | The prince had to marry before Friday. His mother had chosen: | Who would be hard to live with? | a countess who collects thunder / Barbara, champion of shouting / a horse from a good family / a ghost with money
thing | But the prince had only one true love. It was: | What could you never live without? | his electric blanket / a cheese he had named Linda / gravy / the big trampoline
say | On the night before the wedding, he wrote a letter. It said: | Write a goodbye letter in one sentence. | Do not feed the chair while I am gone. / I have gone to be a dolphin. / It is not you, it is your hats. / Keep the sofa, I took the stairs.
do | He escaped from the palace by: | How would you leave a very boring party? | pretending to be a lamp / rolling, mostly / digging a tunnel with a cake fork / slowly becoming a curtain
where | They looked for him for a week. He was working at: | What would be a funny place for a king to work? | a car wash called Splash Kingdom / the counter for lost umbrellas / a trampoline shop / a very small zoo
reply | When his mother found him, she only said: | What would your mother say if you became famous? | Stand up straight. / Your cousin did it first. / You look thin. Eat this swan. / And who is washing your socks?
end | The wedding went on without him. The guests were given: | What do you give people to make them go away? | a voucher and a firm handshake / cold potatoes to carry / the prince's left shoe / a tour of the car park`),

  tale('detective-fog', 'detective', 'Murder at Marmalade Manor', `
who | A stormy night. In the library lay the victim, face down in the jam. It was: | Who would play dead just to get out of work? | Lord Marmalade, only sleeping / the family snowman / a butler with no name and big feet / the piano teacher, again
with | The great detective arrived at once. It was: | Who would be a useless detective? | Inspector Fluff, afraid of doors / a man with two left eyes / a very proud pigeon / Sherlock's cousin, Trevor
thing | Next to the body, there was only one clue: | What is the strangest thing in your house? | a warm banana / a single ice skate / a map of the wrong country / a note that said Oops
do | At the time of the crime, the cook says she was: | Invent an alibi. What were you doing last night? | teaching a fish to forgive / upside down, for health reasons / ironing the lawn / losing at chess to a coat
say | The detective lit a pipe, looked at everybody, and said: | Say something that only sounds clever. | A door is only a wall that said yes. / One of us is in this room. / Every spoon has two sides. / The rain knows. It always does.
who | And the murderer was: | Who would you never suspect? | the wallpaper / a six-year-old called Mr Jenkins / all of them, taking turns / the detective's own hat
end | As they took the murderer away, the last words were: | What would you shout from the back of a police car? | Water my cactus! / I regret only the shoes! / Tell the jam I love it! / You forgot to check the fridge!`),
  tale('detective-pearl', 'detective', 'The Case of the Missing Pearl', `
who | A mysterious woman walked into the office. She looked just like: | Describe somebody that nobody forgets. | a lighthouse in a fur coat / an expensive vulture / my bank manager in high heels / a chandelier with a cough
say | She closed the door, and whispered: | Tell us a very small secret. | I have never liked music. / That is not my real knee. / I am wearing three pairs of trousers. / The biscuits are not home-made.
where | The stolen pearl was last seen in: | Where do you always lose things? | the lining of time / a bowl of peas / the third pocket / a sofa in Belgium
do | The detective followed the thief all night, dressed as: | What is a terrible disguise? | a slightly taller man / both halves of a different horse / a wet newspaper / himself, but with a moustache
wrong | They met on the roof. Then, of all things: | What is the worst moment for a phone to ring? | it was his mother / the roof remembered an appointment / both of them got hiccups / a choir of cats joined in
reply | The thief laughed, and said: | What does a villain say when he thinks he has won? | You have forgotten about my geese! / And I did it all with a teaspoon! / I am not even left-handed! / Now the moon owes me rent!
end | The pearl was never a pearl. It was: | What looks expensive, but is not? | a very old mint / a tooth with a good agent / the eye of a teddy bear / a frozen pea`),
  tale('detective-dog', 'detective', 'Sergeant Biscuit Investigates', `
who | The best police dog in the city was not a dog. It was: | Who would make a good pet? | a small man called Keith / a hamster with a siren / a retired judge / something the zoo sent back
news | One morning, there was a terrible message on the radio: | Announce something terrible that is not terrible at all. | All the bread is now square. / Somebody has moved the river. / The mayor has only one glove. / Monday is back.
where | The trail of crumbs led straight to: | Where would you hide from the police? | a shop for tall women / the inside of a tuba / the police station, back row / an unfinished swimming pool
with | In the dark sat the boss of all criminals: | Who is secretly in charge of everything? | a grandmother with a ring on every toe / the lollipop man / Fingers, who has none / a cat stroking a smaller man
say | The boss smiled, and made an offer: | Offer somebody a really bad deal. | Your car for this fine onion. / Half of nothing, but every week. / Work for me. We have a slide. / One wish, but I choose it.
do | It was a trap! They escaped by: | How would you get out of a locked room? | crying until the door gave up / becoming very, very flat / asking nicely in French / eating the wall, it was mostly cake
end | The mayor gave them a medal. On it, it says: | What would it say on your medal? | For being there, more or less. / Third place, swimming. / Please return to Janet. / He tried. We all saw it.`),

  tale('football-final', 'football', 'Ninety Minutes of Pain', `
who | It was the final of the world cup. In goal stood: | Who would be a hopeless goalkeeper? | a man afraid of circles / a tired curtain / Grandpa, facing the wrong way / an octopus with no interest in sport
say | Before the match, the coach gave a speech. It was only this: | Motivate somebody who has already given up. | Losing is also exercise. / At least the grass is nice. / Run. I will not say where. / Think of the sandwiches.
thing | The ball had burst, so they played with: | What would be fun to kick, but should not be? | a frozen chicken / the referee's lunch / a globe, and with feeling / a cushion with a zip
do | In minute 89, the striker was alone in front of the goal, and began: | What would you never do in front of a million people? | knitting a second scarf / proposing to the goalpost / doing his taxes / a very slow handstand
news | The commentator screamed: | Shout something as if it were the most exciting thing ever. | HE HAS FOUND A COIN! / SOUP! SOUP! SOUP! / IT IS MOSTLY CLOUDY! / THAT MAN HAS ELBOWS!
wrong | The match was stopped, because: | Why might a teacher stop the lesson? | the grass asked for a break / a cow had a ticket / nobody could remember the rules / the goal went home
end | Nobody won. The cup was given to: | Who deserves a prize for doing nothing? | the man who holds the door / a duck that sat down / the left goalpost / everybody at home on the sofa`),
  tale('football-ref', 'football', 'The Loneliest Referee', `
who | Nobody in the league was feared like the referee. The players called him: | Invent a scary name for a wrestler. | The Ironing Board / Sad Thunder / Mister No / Clive the Unpleasant
thing | Instead of a whistle, he used: | What makes the most annoying noise? | a bagpipe, badly / his own aunt / a balloon he rubs / two spoons and a grudge
say | He showed a red card to a baby, because it had said: | What would a baby say, if it could talk? | Your shoes are cheap. / I know what you did. / More milk, Gerald. / Is this really all there is?
where | After every match, he went home, all alone, to: | Describe the saddest place to live. | a bungalow made of parking fines / half a lighthouse / a flat above a drum school / a tent in his mother's kitchen
with | But one evening, on the bench, he met: | Who would you like to be best friends with? | a goalkeeper who never judges / a lost mascot, part badger / the woman who paints the lines / a pigeon called Susan
reply | They talked until midnight. The last thing he heard was: | Say something nice to somebody, but only a little nice. | You are less loud than I feared. / Your nose has character. / I have met worse. / I would wait for your bus.
end | Now he is happy. In his free time, he enjoys: | What is a strange hobby? | blowing gently on soup / collecting other people's lists / being a horse at weddings / shouting into a drawer`),
  tale('football-mascot', 'football', 'The Curse of the Team Mascot', `
who | The club had no money for a mascot. So they used: | What animal would nobody want on a T-shirt? | a worm with a scarf / the treasurer in a duvet / a sheep they had painted / Colin the Damp Otter
wrong | From that day on, the team was cursed. At every match: | What would make you believe in bad luck? | all shoelaces tied themselves together / it hailed peas / the ball sighed / both teams scored against a tree
with | They called an expert in curses. It was: | Who gives terrible advice? | a witch on a zero-hour contract / my neighbour, who saw a film once / Doctor Spooky, dentist / a fortune teller with a cold
say | The expert touched the grass, and said: | Predict something, but keep it very vague. | A man will own a ladder. / Soon, or a little after soon. / I see a colour. / Somebody here has legs.
do | To break the curse, all eleven players had to: | Name something very hard to do in a group. | sneeze in alphabetical order / share one trouser / apologise to a badger / whistle with their mouths full
where | At midnight, they buried the mascot suit under: | What is a good place to bury a treasure? | the away team / a car park, level minus two / the vegetable man / the dressing room of the ballet
end | They finally won a match. The score was: | Invent a strange result of a football match. | seven to potato / one all, but in shoes / nil to nil, after extra lunch / two to the left`),

  tale('hotel-check', 'hotel', 'One Night at Hotel Gloom', `
where | They only wanted a room for the night. The hotel was built on top of: | What should you never build a house on? | a cemetery for clowns / a very patient volcano / another, angrier hotel / a sleeping aunt
who | Behind the desk, without a shadow, stood: | Who would be scary to meet at midnight? | a butler with too many hands / your own reflection, but busy / a nun on roller skates / the man from the bank
say | The key was cold. The one warning was: | Give somebody a warning that makes no sense. | Do not answer the bath. / The carpet is only pretending. / Breakfast has seen you. / Never be the third towel.
thing | Under the bed, they found: | What would you not like to find under your bed? | a smaller, better bed / the last guest's knees / a ghost doing a puzzle / a bill for the bed
wrong | At exactly midnight: | What would be a scary noise, and what makes it? | the wardrobe cleared its throat / every tap began to laugh / the stairs went for a walk / somebody was chewing in the walls
reply | A voice from the wall answered: | What would a ghost complain about? | Some of us are dead, you know. / Your feet are too loud. / I had this room first. / Nobody ever brings biscuits.
end | They left at sunrise. On the bill, it said: | What should never cost extra? | screaming, two hours / use of darkness / one soul, small / the goodbye`),
  tale('hotel-lift', 'hotel', 'The Thirteenth Floor', `
who | The lift in the old hotel had an operator. It was: | Who would be annoying to spend all day with? | a skeleton with small talk / a man who reads out every button / a bat in a bow tie / Agatha, dead since the brochure
where | There is no button for floor thirteen. If you press anyway, you arrive at: | Invent a place that does not exist. | the corridor of wet carpets / Upstairs Norway / the ballroom of lost teeth / Tuesday, but indoors
with | In the dark corridor, holding a candle, waited: | Who looks good in candlelight? | a bride made of cobwebs / nine quiet children called Nigel / a chef without a head or a menu / a wolf in slippers
say | Slowly, it lifted one finger and whispered: | Whisper something that is not scary at all. | Do you have a phone charger? / We are out of small towels. / I like your bag. / It is bin day tomorrow.
do | They ran! But at every corner, they saw it: | What is a funny way to walk or move? | hopping, with dignity / skating on two fish / moonwalking into a plant / crawling, but upwards
wrong | The lift doors closed, and then: | What is the worst thing to happen in a lift? | the music started, with bagpipes / it went sideways / the floor asked for tickets / everybody faced the wrong way
end | The hotel is closed today. The owner blames: | Who or what do you blame when something goes wrong? | the internet / short ghosts / too much parsley / the moon and its attitude`),
  tale('hotel-spa', 'hotel', 'Dracula Takes a Holiday', `
do | After six hundred years, Dracula was tired of: | What are you completely tired of? | sleeping in a box like a shoe / necks / his own laugh / getting up at night for no reason
where | He booked a week at: | Where would you go on holiday if you had only five pounds? | a campsite behind a petrol station / the Costa del Fog / a farm for sad donkeys / his cousin's garage
thing | In his suitcase he packed only: | What are three things you take everywhere? | a cape, a cape and a spare cape / sun cream, factor nine thousand / a jar of night / one very long straw
with | At the buffet, he fell in love with: | What is the most beautiful thing in the world? | a tray of black pudding / Sandra from Leeds / a vampire bat with a pension / a mirror, sadly
say | He leaned over, and said in his deep voice: | What is a bad way to start a conversation? | Your blood has lovely manners. / I also have a neck. / Do you come here every century? / That is my potato.
reply | The answer was: | Say no to something, but politely. | I am allergic to capes. / Not before my pudding. / Perhaps in another life. You have several. / I would rather queue.
end | He went home after two days. In his diary, he wrote: | Write a very short diary entry about today. | Sand. Never again. / I got brown. Then I got grey. / Nobody screamed. Awful. / Bought a fridge magnet. Wept.`),

  tale('kitchen-star', 'kitchen', 'The Last Chef Standing', `
who | Welcome to the biggest cooking show in the world! Your host tonight: | Who talks far too much? | a parrot with its own perfume / Chef Volcano, very shouty / a man who has never eaten / the voice from the supermarket
thing | Every dish must contain one secret ingredient. Tonight it is: | What should you never, ever eat? | carpet, finely chopped / the number seven / a grandfather clock / wet cardboard
do | The favourite to win cooks everything by: | How do you do something without using your hands? | staring at it until it is ashamed / sitting on it, firmly / shouting at the oven / slapping it with a trout
wrong | With one minute to go: | What always happens when you are in a hurry? | the soup left the building / all the lids went on strike / a sausage rolled to freedom / the cake developed opinions
say | The judge tasted it, went pale, and said: | What do you say when the food is terrible, but you are polite? | It has a texture. / How brave of you. / I can feel my teeth leaving. / Did it suffer?
reply | The chef cried, and answered: | How do you defend yourself when you know you are wrong? | It is meant to be on fire. / You are chewing it wrong. / In my village, this is a compliment. / That was the plate.
end | The winner got a million pounds, and spent it all on: | What would be a stupid way to spend a million? | one enormous grape / a bridge to the neighbour / hats for fish / the same show, but quieter`),
  tale('kitchen-soup', 'kitchen', 'The Soup of Destiny', `
where | High on a hill, there was a restaurant called: | Invent a terrible name for a restaurant. | The Damp Fork / Mild Regret / Eat and Leave / Probably Chicken
who | Nobody was allowed in the kitchen. Inside lived: | Who or what might be living in your attic? | a troll with a gift for pastry / the chef's better brother / three raccoons under one hat / a bishop who got lost
thing | The famous soup had one ingredient that nobody knew. It was: | What is the best smell in the world, or the worst? | a hint of swimming pool / old library / the inside of a glove / hot tractor
say | One guest took a spoonful, stood up, and shouted: | What would you shout if you suddenly understood everything? | It was the spoon all along! / I can hear purple! / My name is not even Dennis! / Trousers are a prison!
do | From then on, everybody who ate the soup started: | Name something you should not do at the dinner table. | barking at the salad / growing taller, but only the neck / telling the truth in song / floating, politely
wrong | Then the health inspector came. He found: | What is hiding at the back of your fridge? | a frog with a name badge / no floor / a complaint from 1911 / the previous inspector
end | The restaurant is now: | What would you turn an old building into? | a gym for soup / a crater with good reviews / a bank. Same smell. / two smaller restaurants that do not talk`),
  tale('kitchen-gran', 'kitchen', 'Granny Against the Robots', `
who | The factory bought a robot that cooks. They tested it against the best cook alive: | Who makes the best food you know? | Granny Mavis, armed with a ladle / Aunt Rosa and her terrible knees / a man called Big Butter / my nan's nan
say | She looked at the robot, and said: | Insult somebody without using a bad word. | I have owned better toasters. / You have the face of a drawer. / Does it come in useful? / I would not let you boil a sock.
reply | The robot answered: | What would your phone say to you, if it could? | You have dropped me nine times. / I have read all your messages. / Please insert respect. / Go outside, human.
thing | Round one: a simple sandwich. The robot made it with: | What is the worst thing to put between two slices of bread? | screws, medium rare / a third slice of bread, folded / the instructions / one entire lettuce, standing
wrong | In round two, the robot got hot, and: | What does a broken machine do? | it only spoke in recipes for concrete / it married the dishwasher / smoke came out of its feelings / it laid an egg
do | Granny finished it off by: | What can only grandmothers do? | knitting it shut / spitting on a hanky and cleaning it / feeding it until it fell over / telling it about her hip
end | They are friends now. Every Sunday, they: | What is a nice thing to do on a Sunday? | shout at the same bus / steal one garden gnome / nap, on charge / play cards for screws`),

  tale('pirates-map', 'pirates', 'The Pirates of the Shallow End', `
who | The most feared pirate of the seven seas was: | Who is only scary before breakfast? | Captain Fluffbeard / Mad Susan, part-time pirate / a boy with a very loud hat / Blackbeard's accountant
thing | Instead of a wooden leg, the captain had: | What would you use if you lost a shoe? | a leg of lamb / a floor lamp, sometimes on / a baguette, changed daily / a third, better leg
where | The treasure map led to a small island called: | Invent a name for an island nobody visits. | Ouch / The Isle of Slightly / Big Sand, Small Hope / Your Mother's Island
say | From the top of the mast, a sailor shouted: | What would you shout from the top of a very tall tower? | I can see my house, and it is on fire! / Land! Or a big fish! / I have made a mistake! / Who has the ladder?
do | They dug for nine days. Meanwhile, the parrot was: | What does a pet do when you are not at home? | selling the ship / writing a book about them / flirting with a coconut / eating the letter X
wrong | At last, they opened the chest. Inside was: | What would be a disappointing thing to find in a present? | another, smaller hole / a note: gone to lunch / a receipt for the chest / one hundred golden teeth, still moving
end | They gave up the pirate life. Today, the whole crew works as: | What is a very boring job? | the people who test pillows / a choir for hire / one large plumber / assistants to an assistant`),
  tale('pirates-kraken', 'pirates', 'Dinner with the Kraken', `
wrong | It was a quiet day at sea. Then, from below: | What is the worst thing to hear from under your chair? | a wet knock / a deep voice said: Hungry / something tickled the anchor / the sea burped
who | It was no whale. It was: | Describe a monster with a silly weakness. | a kraken that is afraid of forks / something with a hundred arms and no plan / a sea cow in lipstick / a giant duck, not to be tickled
say | The monster lifted the ship, and roared: | What would a giant shout at you? | WHO KEEPS THROWING PEAS! / DO YOU HAVE THIS IN BLUE? / I AM ALSO A PERSON! / TURN DOWN THE ACCORDION!
do | The cook had an idea. He calmed it down by: | How do you make an angry person calm? | brushing its many teeth / reading it a shampoo bottle / agreeing with everything / rubbing butter behind its ears
thing | It wanted only one thing. It wanted: | What did you always want as a child, but never got? | a pony with a sidecar / a birthday, just one / shoes. Eighty of them. / somebody to say its name right
where | They took it along, and now it lives in: | Where could you keep an elephant so that nobody notices? | the bath of the captain's sister / the deep end / a hat shop in Dover / the museum, labelled Pipe
end | Sailors still sing about it. The song goes: | Write one line of a terrible song. | Oh, the sea is wet, and so is Pete / Eight arms to hold you, none to pay / La la la, my leg / She was damp, but she was mine`),
  tale('pirates-ferry', 'pirates', 'Mutiny on the Ferry', `
who | The ferry crosses the lake four times a day. Its captain is: | Who takes a small job much too seriously? | Admiral Norman, never seen the sea / a boy with a paper hat / a swan with a whistle / the man who counts the life jackets
with | On that Tuesday, there was only one passenger: | Who would be the worst person to share a boat with? | a man with a drill / a woman who knows every shipwreck / a nervous horse / the captain's ex-wife's lawyer
say | The captain made an announcement: | Make an announcement in a very strange supermarket. | The potatoes are awake. Walk, do not run. / Aisle four is now a river. / Would the owner of the moustache please collect it. / We are closed, but only for you.
wrong | In the middle of the lake: | What could ruin a perfect picnic? | somebody pulled out the plug / the ship became self-employed / they ran out of lake / the seagulls had formed a union
do | The passenger took over the ship, by: | How would you become the king of your street? | wearing the bigger hat / winning a staring contest with the wheel / promising everybody cheese / standing slightly higher
where | The new course was: | If you could not turn back, where would you go? | left, for ever / Portugal, by lake / the nearest cheese shop / wherever that duck is going
end | On the ticket machine, there is now a note: | Write a note for a door that must stay closed. | Knock, and we will all be sorry. / It is Steve's turn. / Not a toilet. Not any more. / The wind lives here.`),

  tale('castle-dragon', 'castle', 'The Dragon Who Hated Mondays', `
who | Once upon a time, the king had a terrible problem. The problem was: | Who can ruin a party in five minutes? | a dragon with a violin / his brother, King Also / nine princesses and one bathroom / a dragon who had read the law
say | Every Monday, a voice came down from the mountain: | What do you think every Monday morning? | Bring me coffee, or a village! / No. / Who invented seven o'clock? / I shall burn something small!
with | The king sent his bravest knight. It was: | Who is afraid of everything? | Sir Wobble of Wobbleton / a bucket with legs / Dame Edna the Damp / a knight still in his packaging
thing | The knight had no sword. The knight had: | What is a useless weapon? | a rolled-up pancake / a strongly worded letter / a wet baguette / two feathers and a dream
do | They fought for three days. Then they were seen together: | What do two best friends do on a Saturday? | sharing a bath / choosing curtains / roasting marshmallows, one of them by nose / laughing at a hill
reply | When the king asked why, the knight said: | Give a very bad excuse for not doing your job. | It has kind nostrils. / I had a note from my horse. / You never asked if it was happy. / The armour shrank.
end | And they all lived happily ever after, except: | Who always has bad luck? | the horse / the man who sells ladders / Gary. Poor Gary. / the village, which is now toast`),
  tale('castle-frog', 'castle', 'The Princess and the Awful Frog', `
where | A princess lost her golden ball in: | What is the deepest, darkest place you know? | the royal toilet / my brother's school bag / a well full of other balls / the soup of a giant
who | It was brought back by: | Who always wants something in return? | a frog with a business card / a wizard on commission / a toad who used to be big in Japan / the tax man, dripping
say | It wanted no gold. It said: | Ask somebody for a very strange favour. | Let me smell one book. / Call me Dad, just once. / Hold my foot during thunder. / I need you to be my alibi.
do | She closed her eyes, and finally agreed to: | What would you only do for a million pounds? | kiss it on the wallet / dance with it, cheek to wart / let it choose her haircut / eat dinner under the table
wrong | There was a flash and a bang, and there stood: | What would be the most disappointing superhero? | a prince, but only the top half / the same frog, in a blazer / forty more frogs / a man who says actually
reply | The princess looked at it for a long time, and said: | What do you say when you get a present you hate? | Can I have the frog back? / Is there a receipt? / You will do for the garden. / How practical.
end | On her throne today sits: | Who should be in charge of the country? | a calm potato / the golden ball / her grandmother, with a stick / a committee of swans`),
  tale('castle-king', 'castle', 'The King Has No Idea', `
do | King Rupert the Unready spent his mornings: | What do rich people do all day? | being carried past mirrors / naming his peas / waving at furniture / trying on other people's crowns
who | All the real work was done by: | Who does all the work in your house? | a tired girl called Maud / the royal geese / a cupboard with a stamp / his mother, through a tube
news | One day, the king wrote a new law. From now on: | What law would you make if you were king for a day? | all soup must be announced / Wednesdays are cancelled / nobody may be taller than a horse / left is right, and right is rude
say | The people came to the castle, and shouted: | What would you put on a sign at a protest? | We want smaller spoons! / Down with up! / Give back our Wednesday! / Honk if you are a peasant!
thing | The king tried to calm them with: | What can you give people to make them happy? | a free sneeze from the balcony / a picture of cake / his second-best trumpet / warm gravel
wrong | It did not work. By evening: | How do you know that a party has gone too far? | the throne was in the moat, and so was he / a goat had been elected / the walls were wearing his clothes / somebody had alphabetised the guards
end | The statue of the king is still there. Pigeons use it as: | What else could you use a statue for? | a restaurant with a view / a warning to other pigeons / a slide / the obvious thing`),

  tale('camp-bear', 'camp', 'Something Is Outside the Tent', `
with | Two friends went camping. One of them had brought: | What is the most useless thing to take camping? | a piano, for emergencies / his other tent, in case / a full set of curtains / the wrong friend
say | It was dark. Outside, a twig cracked. One of them whispered: | What do you say when you hear a strange noise at night? | It is only the wind, and its teeth. / Did you order something? / You go. You have a face for it. / If I die, delete my drawings.
who | Something was sniffing at the tent. It was: | What is the least scary animal? | a bear with hay fever / an extremely polite badger / a lost waiter / forty hedgehogs, one brain
thing | It had smelled the food. They had only packed: | What food do you always find at the back of the cupboard? | a tin with no label and a heartbeat / raisins from the war / gravy in a sock / one biscuit, emotional
do | There was only one way out. They had to: | What would you do to save your life, but never tell anyone? | speak fluent bear / pretend to be a hedge / sing until it left / wear the tent and run
wrong | They reached the car, but: | Why does a car never start when you need it? | the bear had the keys / it was a drawing of a car / the car was also scared / somebody had eaten the steering wheel
end | They still camp every year. The bear brings: | What do you take to somebody who invites you for dinner? | a salad that nobody touches / its new wife / a bigger bear / its guitar, sadly`),
  tale('camp-scouts', 'camp', 'The Worst Scouts in the World', `
who | Group seven was led by a man who had never been outside. It was: | Who would not survive one night in the forest? | Mr Pillow / a hairdresser called Storm / the king of indoor plants / my cousin, allergic to green
thing | For the fire, they had no matches. They used: | What burns surprisingly well, do you think? | the first aid kit / a poem / the leader's eyebrows / all their maps
where | By evening, they were completely lost. A sign said they were in: | Where do you end up if you always turn left? | the forest, but the wrong one / a garden centre / Finland, sorry / somebody's bathroom
do | Night came. To stay warm, they started: | What is a silly way to get warm? | arguing in a circle / wearing each other / rubbing two badgers together / a small war
say | Around the fire, the youngest told a ghost story. It ended with: | Write the last sentence of a very scary story. | And the shoes were still warm. / Then he noticed the cat was knitting. / It had been a Tuesday the whole time. / And nobody ever flushed again.
wrong | Nobody slept, because: | What keeps you awake at night? | an owl was asking personal questions / the ground was breathing / a pine cone knew their names / somebody had started a drum course
end | They were rescued, and all of them got a badge for: | What should you get a badge for? | surviving Mr Pillow / knots that are not knots / most tears in one sleeping bag / sitting down first`),
  tale('camp-bigfoot', 'camp', 'My Neighbour Is Bigfoot', `
who | For forty years, people looked for Bigfoot. Then he was found by: | Who finds everything, even things you hide? | a girl looking for her other glove / the gas man / a dog called Professor / somebody's mother, in one minute
where | He was not in the forest. He lived in: | Where would nobody ever look for you? | a normal house with abnormal doors / the gym / a caravan called Small Paradise / the lost property office
do | All day, he was busy: | What is a waste of time, but fun? | combing his back, in stages / sending himself flowers / putting tiny hats on eggs / learning to whisper
say | When he opened the door, he said: | What do you say to somebody who rings your doorbell too early? | I gave at the office. / It is the feet, is it not? / Take your shoes off. I collect them. / We do not want any encyclopedias.
thing | He invited them in, and served: | What would you serve to guests you do not like? | bark, on the good plates / a warm glass of mayonnaise / hair cake / one crisp each
news | The evening news called him: | Give somebody a new job title that sounds important. | Head of Hair / the nation's rug / Deputy Forest / a man who needs no coat
end | He is famous now. Next year, he will appear in: | Invent a TV show that nobody would watch. | Dancing with Ladders / Britain's Dampest Rooms / Guess the Weight of My Father / a shampoo advert, eleven hours long`),

  tale('farm-secret', 'farm', 'What the Cows Know', `
who | On a small farm, the cows had a secret leader. It was: | Who would you follow anywhere? | a hen with a dark past / a cow in sunglasses / the farmer's lost twin / Dave, who is a gate
do | Every night, when the farmer was asleep, all the animals were: | What do your toys or shoes do when you are asleep? | playing cards for hay / building a second, better farm / driving to the seaside / doing the farmer's voice
thing | Under the barn, they were hiding: | What would you hide from your parents? | nine hundred stolen spoons / a rocket made of milk cans / a pig nobody talks about / the real farmer
say | One morning, the oldest cow opened her mouth, and said clearly: | What would an animal say about people? | Your hands are very cold. / We have read your emails. / You call that a sandwich? / Moo is not even a word.
reply | The farmer dropped his bucket, and answered: | What do you say when you see something impossible? | I need to eat fewer mushrooms. / And who is paying the rent? / My wife was right about you. / Say it again, but slower.
news | By lunch, there was a sign at the gate: | Write a sign for the front of your house. | Under new management. Bring hay. / Humans by appointment only. / Free eggs. No questions. / Beware of the committee.
end | The farmer lives in the barn now. He gets fed: | What would you eat every day for the rest of your life? | twice a day, if he is good / oats and compliments / whatever the pig leaves / cheese, ironically`),
  tale('farm-pumpkin', 'farm', 'The Enormous Vegetable', `
who | The village had a contest for the biggest pumpkin. It was always won by: | Who is a very bad loser? | Farmer Grim, who cheats / two brothers in one coat / the vicar and his shovel / a woman who shouts at seeds
thing | This year, somebody watered theirs with: | What would you never drink? | bath water and gossip / cold gravy / the sweat of a champion / a whole can of paint
wrong | Overnight: | What would be scary if it doubled in size every hour? | it had eaten the greenhouse / it learned to roll uphill / it began to charge rent / the moon was moved to make room
where | The pumpkin rolled down the hill, straight into: | What would you like to see destroyed, just once? | the shop for expensive glass / a queue / the mayor's hot tub / a parade for calm people
say | From inside the pumpkin, a voice said: | What would you say if you woke up inside a cupboard? | Occupied. / Is it Christmas? / Turn me over, I am done on this side. / There are more of us.
do | The village celebrated the only way it knew, by: | Invent a strange village tradition. | chasing the youngest cheese / marrying a tree, again / hitting the river with sticks / standing on one leg until somebody cries
end | They ate pumpkin soup for: | What takes far too long? | eleven years, with bread / longer than some marriages / one very bad afternoon / their sins`),
  tale('farm-sheep', 'farm', 'One Sheep Too Many', `
do | Every night, the shepherd counted his sheep. One night, the last sheep was: | How do you know that somebody is not really a sheep? | smoking a pipe / reading over his shoulder / two geese in a jumper / checking its watch
who | Under the wool, there was: | Who would hide in a costume to avoid somebody? | his brother-in-law / a wolf on a diet / a spy from the goat farm / the postman, since April
say | It lifted its hands, and said: | Explain something embarrassing in one sentence. | I only came for the haircut. / The grass spoke to me. / I thought this was the gym. / It is warm in here. Do not judge me.
with | The real sheep did not mind. They already lived with: | Who eats everything in your house? | a tractor that thinks it is a ram / a llama called Kevin / the ghost of a sheepdog / four students
news | At the wool market, people whispered that: | Start a rumour about somebody nobody knows. | his jumpers can hear you / he irons the sheep / one of them can drive / the lambs are all from a catalogue
wrong | Then came the day of the big haircut, and: | What could go wrong at the hairdresser? | they had all chosen the same fringe / nobody knew who was under there / the scissors ran away with the comb / the wool grew back, angry
end | The shepherd does not count sheep any more. He counts: | What would you count to fall asleep? | the people who owe him money / his knees, usually two / days since the last incident / on nobody`),

  tale('beach-shark', 'beach', 'The Shark Who Could Not Swim', `
where | The most beautiful beach in the world lies right next to: | What would ruin the view from a hotel? | a factory for fart cushions / a school for trumpets / the town dump, but the nice side / an airport for wasps
who | One hot day, the lifeguard was: | Who would you not trust with your life? | a man who faints when he sees water / a crab with a whistle / Tanned Alan, asleep since May / a sandwich in sunglasses
say | Suddenly, somebody shouted: | What could you shout to empty a full room? | It is behind the ice cream! / I have brought my recorder! / Free hugs from Uncle Brian! / That is not a rock!
wrong | A fin came out of the water. Below it was: | What would be the silliest animal to be afraid of? | a shark in armbands / a surfboard with ambitions / the mayor, on his back / a very flat dolphin
do | The shark was not hungry. It only wanted to: | What does everybody secretly want to do? | try the slide / be buried in sand up to the neck / find its contact lens / say sorry to a man called Phil
reply | A small girl patted its nose, and said: | What do you say to somebody who is crying? | You can borrow my bucket. / There, there. Not on the towel. / My brother is worse. / Have you tried being a whale?
end | On the beach there is a new sign: | What should a sign in your bathroom say? | No sharks without a towel. / Sorry about last time. / Please do not feed the lifeguard. / Danger: feelings.`),
  tale('beach-castle', 'beach', 'The Sandcastle War', `
who | Every summer, one family gets up at five to take the best spot. The father is: | Who takes holidays much too seriously? | General Dad, with a flag / a man who measures shade / Uncle Towel / the inventor of the alarm clock
thing | They built a sandcastle. On the highest tower, they put: | What would you put on the top of your house? | a sausage, as a warning / Grandma / a second beach / a traffic light, always red
with | Then another family arrived. They had brought: | What is the most annoying thing your neighbours could own? | a digger and a permit / nine sons called Otto / a trumpet each / an even bigger grandma
say | The first father drew a line in the sand, and said: | What do you say to somebody who takes your seat? | From here on, it is my ocean. / I was born on this towel. / You will hear from my flip-flops. / Behind this line, we do not smile.
do | War broke out. Both families fought by: | What is a harmless way to fight? | rubbing cream on each other, too hard / sighing loudly / throwing single peas / staring over their sunglasses
wrong | They did not notice the tide. By four o'clock: | What happens if you forget the time completely? | the winner was a crab / both cars had become boats / only their hats were left / the sea had taken a side
end | There is peace now. Once a year, they meet to: | What do old enemies do together? | bury the fathers up to the neck / burn a towel / compare tan lines, in silence / blame the crab`),
  tale('beach-island', 'beach', 'Alone on the Island, Unfortunately', `
who | After the storm, there was only one survivor. It was: | Who would be helpless without a phone? | a prince of the internet / a wig salesman / Tim, who had just sat down / the ship's magician, half of him
thing | From the wreck, one thing had floated to the beach: | What is the last thing you would need on an island? | a box of ties / a lawnmower, still running / a sign that says No Swimming / forty pairs of ice skates
with | He was not alone. In the palm tree lived: | Who would be the strangest neighbour? | a monkey with rules / his former boss / a parrot that corrects grammar / a coconut with his mother's face
say | After a month, he wrote a message in a bottle. It said: | Write a message to somebody you do not know. | Send help, or at least a chair. / Is it my turn with the bins? / Please ignore the first bottle. / I have started to like sand. Hurry.
reply | A year later, a bottle came back. In it was the answer: | Write the rudest polite answer you can. | We were hoping you would stay. / Your message is important to us. / New bottle, who is this? / No room on the boat. Lovely handwriting.
do | He was saved in the end, by: | How would you cross an ocean without a ship? | riding a depressed whale / walking, there was a bridge / marrying a pelican / holding his breath until Spain
end | He is back home, but he still: | What strange habit could you never explain? | sleeps in the salad / waves at every coconut / only answers to Friday / buries the cutlery`),
];
