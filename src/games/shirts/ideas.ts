/** Things to draw on a shirt, for whoever has no idea. */
const RAW = `
a potato with legs / a fish in a hat / a very proud chicken / a cat with a moustache / a sad banana / a snail with a rocket / a cactus who wants a hug
an angry cloud / a tooth on holiday / a dinosaur with tiny shoes / a toaster with feelings / a worm in a scarf / a duck in boots / a sleepy volcano
a pizza with wings / a robot walking a dog / a sock with a face / a giraffe in a turtleneck / an egg with a secret / a ghost eating spaghetti
a carrot lifting weights / a whale in a bathtub / a pigeon in a suit / a monster brushing its teeth / a snowman in the sun / a mushroom with a door
a bee with a briefcase / a frog on a throne / a sausage on skis / a dragon blowing out candles / a cow on the moon / a shark with braces
a penguin with a lamp / an octopus knitting / a wizard who is lost / a slice of cheese running away / a crab with a balloon / a hedgehog in a bubble
a spoon in love / a tomato with a crown / a dog who is the boss / a pencil with a bad day / an owl with big glasses / a llama in a lift
a hamster driving a bus / a pineapple at a party / a goose with a trumpet / a mouse on a motorbike / a broccoli superhero / a cupcake with teeth
a snake in socks / a bear with a teacup / an alien waving / a turtle in a race / a burger with arms / a pirate parrot / a very long dog
a bird that cannot fly / a horse in the shower / a planet with a hat / a boiled egg in armour / a mermaid with a sandwich / a fly in a cape
a lobster chef / a melting clock / an ice cream that fell / a bat hanging out washing / a pear with a wig / a seal with a ball / a wet cat
a unicorn with a cold / a fox with a map / a haunted sandwich / a hot dog dancing / a rubber duck captain / a cloud wearing trousers
a caterpillar with many shoes / a squirrel with one nut / a jellyfish with an umbrella / a koala stuck in a tree / a door that says no
a vampire with a lollipop / a mole with a torch / a sheep on a cloud / a kettle shouting / a nose with legs / a croissant with a tail
a moose with washing on its antlers / a lemon making a face / a tiny king on a big chair / a submarine in a sink / a bin with ambitions
a parrot reading a book / a zebra with the wrong stripes / a lion with curlers / a rabbit doing magic / a tractor with eyelashes
a bone looking for a dog / an ant carrying a sofa / a meatball rolling away / a goat on a roof / a bored astronaut / a jar of eyes
a walrus with a toothbrush / a radish on a skateboard / a plant that bites / a pancake with a smile / a cow with a guitar / a hippo in a tutu
a spider with odd socks / a clown fish telling a joke / a mountain with a face / a teapot with legs / a yeti with an ice lolly
a pea on a sofa / a crocodile with a handbag / a skeleton on a swing / a football that is scared / a chair with hair / a swan with a snorkel
a noodle doing yoga / a raccoon with a treasure / a boat made of cheese / a balloon and a cactus / a doughnut with sprinkles and doubts
a knight on a pony / a slug with a surfboard / a chick with a big shadow / a grumpy sun / a moon in pyjamas / a tree with arms
an onion crying / a sardine in a tin bed / a rhino on tiptoe / a pepper that is too hot / a phone with a mouth / a pelican postman
a bug with a trophy / an elephant with a tiny umbrella / a panda on a unicycle / a train with a beard / a leaf in the wind / a monkey with a plan
a head of cabbage with ears / a cookie with a bite missing / a frog in a wedding dress / a bathtub with wheels / a car with a tail
a mosquito with a straw / a genie in a bottle of ketchup / a butter knight / a starfish waving / a chicken crossing something / a hand with eyes
a fried egg on a beach towel / a rat with a cheese hat / a camel with three humps / a tap that is dripping / a flea circus / a bald lion
a cat in a box / a dog with a stick that is too big / a bowl of soup with a swimmer / a ladder to nowhere / a hen with sunglasses
a beetle with a drum / a rocket made of fruit / a snowflake with a scarf / a ram with headphones / a dancing pickle / a floating head
a flamingo standing on both legs / a crown on a potato / a bookworm in a book / a monster under a bed / a stone with a pet stone
a banana phone / a cloud raining frogs / a robot in the bath / a very small elephant / a fish on a bicycle / a tornado with a face
a sandwich with a flag / a bus full of cats / a strawberry in high heels / a sloth winning a race / a hat with nobody under it
a dragon in a kettle / a goldfish astronaut / a key that lost its door / a scarecrow with a crow friend / a pillow with a dream
a wasp with a parking ticket / a magnet and a spoon / a cucumber in the rain / an otter holding hands / a castle on wheels
a jam jar with a moustache / a bear who is afraid of honey / a tired superhero / a fridge full of penguins / a trumpet with a cold / a cat driving a tank of milk
a skateboarding grandma / a volcano with a hat / a lost sock looking for its twin / a bee who hates flowers / a mammoth in a jumper / a pudding that is staring
a hole with a sign / a parrot in a raincoat / a crab playing the piano / a queen on a scooter / a dinosaur egg with a phone
`;

/** What Norbert suggests as a slogan. They have to work with any picture. */
const LINES = `
My other shirt is clean / I was told there would be cake / Ask me about my knees / World's okayest human / Not today. Possibly not tomorrow
I paid full price for this / This was a mistake / Warning: contents may complain / Do not feed after lunch / I peaked at breakfast
Employee of the minute / Born to nap / It looked better online / My lawyer said yes / Please return to sender / Still not a dentist
I survived Tuesday / Live, laugh, leave / This side up / Technically an adult / Mum says I am handsome / Do not iron while worn
Professional sitter / I came for the snacks / Slightly haunted / Never trust a pigeon / Made with real sadness / I know what you did, Brian
Limited edition disaster / Powered by toast / Ready when you are not / Second place in a race of two / Please clap / I have read the first page
Nobody asked, so I wore it / Property of someone else / Best before last March / Sorry I am early / Sorry I am late / Sorry in general
I speak fluent nonsense / Too cool to have friends / Certified by nobody / Feel free to walk away / I am the reason for the rule
One size fits none / Handle with a spoon / Fear me, a little / Allergic to mornings / My hobby is waiting / Trust me, I own a hammer
Genius at rest / Do not wake the beast / Just here for the parking / Half human, half sofa / Unbeaten at losing / I have a plan. It is bad
Smile, it confuses them / Beware of the owner / Voted most likely to leave / This is my smart shirt / I follow my own advice. Help
Ninety percent soup / Loud and wrong / As seen on a wall / Quietly furious since 1987 / Not the droid, just tired / Yes, this is my face
Have you tried turning around / Currently unsupervised / I do my own stunts badly / Out of order / Please mind the gap in my knowledge
Chaos, but polite / I brake for cheese / Limited brain space / Dangerously average / In loving memory of my diet / Hold my juice
Do not press this / Free to a good home / Will work for biscuits / I only look innocent / Everything is probably fine / Everything is fine. Run
Actually, I wrote the book / Official potato inspector / The legend nobody mentions / Ask my assistant, the dog / Ten out of ten, would nap again
Mostly harmless on Sundays / Danger: low ceiling / I take lunch very seriously / Keep calm and blame Kevin / Kevin did it
Resistance is a lot of effort / Hug me, I am itchy / I have been here for hours / This shirt is a cry for help / My good side is at home
Champion of the small spoon / Do I look like I know / I am with nobody / Sent from my sofa / I lost the instructions / Too fast, too hungry
Grandma was right / Wet paint / Baby on board, somewhere / I dress in the dark / Wash separately from my hopes / I flap when nervous
Unpaid model / Look behind you / Made in a hurry / No refunds, no regrets / Some regrets / It bites / It does not bite, it judges
Everyone else was busy / This is not a phase / Tomorrow I will be amazing / Today I am just wearing this / Nature called. I hung up
Future museum piece / My spirit animal is a chair / I run on gravy / It was like this when I got here / I am bigger on television
Fashion is a feeling. Mine is cold / Limited to one / Do not tell my boss / I am the boss. Do not tell me / Strong smell, stronger will
We need to talk about the spoon / Do not ask about the smell / Head of the wrong department / I had hair when this started
Life is short. So am I / World famous in my kitchen / I dance when nobody pays / Absolutely not / Absolutely, but slowly / Maybe later
Certified cloud expert / Please talk to the back / My back is also busy / No thoughts, only ham / Bring me the big fork / We ride at dawn
We ride after a nap / Never surrender your sandwich / Small talk costs extra / I come in peace, and in shorts / My name is not important
This is what cool looks like. Sorry / Ask me nothing / I knew the bus would come / It is what it is, sadly / Please do not lick
All bark, no bus ticket / First of my name, last in line / They said wear something nice / So close, and yet so round / The end is near the exit
Actually quite expensive / Undefeated in my own head / Lost and never found / I blame the moon / Fresh out of the bin / My mother drove me here
Brave enough to wear this / Not responsible for my feet / A little bit royal / Nothing to see here. Look / Slow down, I am thinking
Wanted in four libraries / I was cool before the ice / Too old for this, too young for tea / Too tired to be scary / You should see the other shirt
Certified nap instructor / I only came to be warm / Dress code: whatever this is / Say cheese, then give me the cheese / I forgot what I was angry about
Please water me / Do not adjust your eyes / My good shirt is on fire / I was winning until I started / Quiet genius, loud chewer / Shake before use
I am not lost, I live here / Half price after six / Somebody has to be me / Sponsored by my grandmother / I miss my blanket / Best served warm
Turn me off and on again / I have two moods and both are hungry / Batteries not included / Back in five minutes / The answer is soup / Your ad here
As brave as a wet sock / I practised this face / Under construction / Certified indoor person / Mind the dog. It is me / I won this in a raffle
Eight out of nine cows agree / Tell my socks I love them / I voted for the pudding / Expert in the obvious
`;

/** The order of the second round. Norbert reads it out. */
const ORDERS = `
A shirt for Grandma. / A shirt for a job interview. / A shirt for the school photo. / A shirt for a pirate on holiday. / A shirt for your worst enemy.
A shirt for the first person on Mars. / A shirt for a very rich dog. / A shirt for a wedding. / A shirt for the dentist. / A shirt for somebody who is always late.
A shirt for a villain. / A shirt for the king. / A shirt for a ghost. / A shirt for the laziest person in the world. / A shirt for a teacher on the last day of school.
A shirt for a superhero with a silly power. / A shirt for a vampire at the beach. / A shirt for a birthday party that went wrong. / A shirt for a tourist who is lost.
A shirt for a caveman. / A shirt for a football team that never wins. / A shirt for a cook who burns everything. / A shirt for an alien who wants to blend in.
A shirt for a cat who hates people. / A shirt for the president of nothing. / A shirt for a robot with feelings. / A shirt for a plumber with a dream.
A shirt for a wizard at the supermarket. / A shirt for somebody who has just been fired. / A shirt for a baby with a serious job. / A shirt for the end of the world.
A shirt for a farmer in love. / A shirt for a bank robber who is not very good. / A shirt for a famous person who is hiding. / A shirt for a camping trip in the rain.
A shirt for a monster on its first day of school. / A shirt for a gym that only has sofas. / A shirt for a rock band of grandparents. / A shirt for a detective with a cold.
A shirt for somebody who talks to plants.
`;

const items = (raw: string) => raw.split(/\n| \/ /).map((s) => s.trim()).filter(Boolean).map((id) => ({ id }));

export type Item = { id: string };
export const IDEAS: Item[] = items(RAW);
export const SLOGANS: Item[] = items(LINES);
export const THEMES: Item[] = items(ORDERS);
