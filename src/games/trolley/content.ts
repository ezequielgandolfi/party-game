import type { Card, Detail } from './view.ts';

const rows = (text: string) => text.trim().split('\n').map((line) => line.split('|').map((part) => part.trim()));
const cards = (prefix: string, text: string): Card[] =>
  rows(text).map(([words, look], i) => ({ id: `${prefix}${i}`, text: words, look }));
const details = (prefix: string, nice: boolean, text: string): Detail[] =>
  rows(text).map(([words], i) => ({ id: `${prefix}${i}`, text: words, nice }));

/**
 * After the `|` is the picture: a body and what it wears or holds, from `src/client/lib/trolley.ts`.
 * New ones go at the end, because the ids are line numbers. Norbert reads these when the trolley hits them.
 */
export const GOOD = cards('g', `
A penguin who believes in you | penguin heart
Your grandmother, with fresh biscuits | granny biscuit
The last two dodos, holding hands | pair dodo
A puppy on its first day at work | dog tie briefcase
The woman who invented the nap | woman nightcap pillow
A retired lollipop lady | granny stop
A baby who just learned to wave | baby
A librarian who forgave all your fines | woman glasses book bun
The boy who shares his crisps | child cap bag
A very small horse in a very big hat | horse cowboy
Two otters on their honeymoon | pair otter
The inventor of the second slice of cake | person lab cake
A firefighter holding a kitten | man helmet kitten
A grandfather who fixes toys for free | grandpa hammer
The nurse who said it would not hurt | woman nurse plaster
A children's choir, in the middle of a song | group child paper
A sloth who is finally on time | sloth clock
The only plumber who answers the phone | man cap plunger
A snowman in love with the summer | snowman flower
A robot who wants to be a dad | robot balloon
An owl who failed every exam, but tried | owl glasses paper
A reindeer who retired early | deer cup
The bus driver who waited for you | man police ticket
A mother duck with her entire family | group duck
A hedgehog who gives hugs anyway | hedgehog heart
The teacher who made maths fun | woman glasses book curly
A lost tourist with a map he drew himself | man sunhat paper glasses
A goldfish who remembers your birthday | fish cake
The last bee in the country | bee
The man who holds the lift for everyone | man tie smile
A pensioner on her first skateboard | granny skateboard
A pigeon who delivers love letters | pigeon letter
The person who refills the printer | person tie paper
A tiny knight with a wooden sword | child knight sword
A bear who only wants a hug | bear heart
The chef who says yes to extra cheese | man chef pan
Your favourite teacher from school | man glasses book beard
A mouse with a very small suitcase | mouse suitcase
A lighthouse keeper with nobody to talk to | man beard beanie lamp
The woman who knits jumpers for trees | granny yarn
An alien who came all this way to say hello | alien flower
A ghost who is afraid of the dark | ghost lamp
A brass band that finally got it right | group person trumpet
A cow who dreams of the seaside | cow sunhat umbrella
The inventor of the pillow | person pillow nightcap
A parrot who only gives compliments | parrot
A guide dog on his day off | dog sunhat ball
The dentist who gives you ice cream | person lab icecream
A frog who might really be a prince | frog crown
A bride who is already running late | woman bride flower
The neighbour who waters your plants | woman can
A very old tortoise with a birthday hat | tortoise party
A lonely cactus with googly eyes | thing cactus
The kid who still believes in dragons | child knight book
A baby elephant who found the peanuts | elephant bag
A monkey who gave up crime | monkey tie flower
The last honest mechanic | man cap hammer moustache
A postman who has never lost a parcel | man police box
A piano that plays when you are sad | thing piano
The woman who always has a plaster | woman plaster bun
A sheep who counts people to fall asleep | sheep nightcap
Your childhood teddy bear, still waiting | bear heart
A magician whose trick finally worked | man top wand cape
A lifeguard who cannot swim, but came anyway | man sunglasses ball
The world's smallest marching band | group mouse trumpet
A squirrel who remembers where the nuts are | squirrel paper
An octopus who applauds everything | octopus
The inventor of warm socks | granny sock
A couple married for seventy years | pair grandpa granny
A dog who thinks he is a doctor | dog lab
A street musician who takes requests | man beanie guitar
A pig who escaped twice, politely | pig bow
The boy who gives his seat to grandmothers | child cap smile
A lion who became a hairdresser | lion scissors
A widow who feeds every cat in town | granny kitten
The scientist who saved the pandas | woman lab glasses medal
A rabbit who works in the magic business | rabbit top
A robot vacuum with a dream | robot broom
The girl who sells lemonade at a loss | child cup bow
A retired superhero with a bad back | grandpa cape mask
An astronaut who just got home | person astro
A snail in the last metre of a marathon | snail medal
The plant you thought you had killed | plant
The baker who gets up at four for you | man chef bread
A clown who is actually funny | man clown balloon
A chicken who crossed the road for charity | chicken medal
An honest politician, extremely rare | woman tie flower curly
A toaster who loves everybody | thing toaster
A hamster who runs a small hotel | mouse bell bow
The man who returns shopping trolleys | man cap smile
A cat who comes when you call | cat heart
Three grandmothers on a road trip | group granny
The person who found your wallet | person cap money
A kangaroo with a pocket full of snacks | kangaroo biscuit
The woman who taught penguins to dance | woman bow microphone
A polite monster from under the bed | monster top flower
Your future dog | dog ball
A beekeeper who names every bee | person lab bee sunhat
A dinosaur who missed the big meeting | dino tie clock
The inventor of the ice cream van | man cap icecream
A sleepy baby in a tiny pilot jacket | baby pilot
A llama who listens without judging | llama glasses
A cloud painter with no other skills | person beret brush
A family of hedgehogs, crossing slowly | group hedgehog
The school cook who gave you seconds | woman chef pan
A goat who learned to say sorry | goat flower
An old sailor who misses his parrot | grandpa sailor
The child who drew you as a hero | child paper bow
A swan who is kind, for once | swan heart
A juggler with only one ball left | man clown ball
The voice who says your train is on time | woman headset microphone
A fridge that tells you that you look nice | thing fridge
A tiny violinist playing just for you | mouse violin
The janitor who knows everybody's name | grandpa broom
A walrus who writes poetry | walrus paper
The last person who can fold a map | granny paper glasses
A shy volcano expert on a first date | woman lab flower
A vampire who only drinks tomato juice | man vampire cup
A parachutist who has just landed safely | person helmet bag
Your best friend from when you were six | child balloon
`);

export const TERRIBLE = cards('t', `
The man who invented the car alarm | man tie megaphone
Someone who claps when the plane lands | man sunhat suitcase
The inventor of the Monday meeting | man tie clipboard
A mime who will not stop | man mime
Your neighbour, with a new drum kit | man headset drum
A goose with a personal grudge | goose knife
The person who invented glitter | woman bow bag
A man who explains films during the film | man glasses cup
The dentist who enjoys it | person lab drill
A pigeon who knows where you live | pigeon paper
Whoever designed printers | man glasses printer
A clown who follows you home | man clown balloon
The boss who says we are all a family | man tie cup
A mosquito with a loudspeaker | mosquito megaphone
A man with a leaf blower at dawn | man headset blower
The person who eats fish in the office | woman tie fish
A wasp with a law degree | mosquito tie briefcase
The inventor of the car park ticket | man police ticket
A cat who does it on purpose | cat cup
Someone who says they do not own a television | man beret book beard
The fitness coach who shouts at sunrise | man headband megaphone
A haunted doll with a train ticket | child bow ticket
The person who replies to everyone | woman phone tie
A shark with an umbrella and a plan | shark umbrella
The man who sold you that sofa | man tie moustache phone
A ventriloquist, and both of them are rude | man tie doll mean
The pirate who downloads your car | man pirate key
An influencer who films while she cries | woman phone sunglasses
A parrot who repeats your secrets | parrot megaphone
The wizard who turned your lunch into a frog | man wizard wand beard
A seagull with your chips | gull bag
Somebody who microwaves tea | person cup
The inventor of the pop-up window | man glasses box
A robot who wants to speak to your manager | robot clipboard
The person who took the last one | man bag cap
A chef who cooks everything in one sock | man chef sock
A burglar who criticises your furniture | man mask lamp beanie
The landlord with his own key | man tie key moustache
A choir that only knows one song | group person paper
The man who whistles, but not a tune | man cap smile
A crocodile who sells insurance | croc tie paper
A vampire who also wants your dessert | man vampire cake
The person who invented the ringtone | man phone glasses
A fortune teller who is always right | woman bun cape lamp
An evil twin, but the lazy one | twins man moustache mean
The doctor who says "that is new" | person lab glasses clipboard
A bagpipe player in a small lift | man beret bagpipes
The queue jumper from the airport | man suitcase sunglasses
A squirrel with an axe | squirrel axe
The man who invented the tie | man tie tie2
A judge from a baking show, unimpressed | woman glasses cake bun
The hacker who changed all your playlists | man hood phone
A ghost who only says "boo hoo" | ghost paper
The person who invented small talk | man tie cup smile
A monkey with a driving licence | monkey ticket sunglasses
The gym owner who will not let you cancel | man headband paper
The llama who spat at a queen | llama crown
A toddler with a permanent marker | baby brush
A dragon who burns only receipts | dino paper
The man who puts pineapple on everything | man chef pineapple
A traffic warden who works on commission | woman police ticket
The person who invented the group project | woman glasses paper curly
An alien who came for the parking spaces | alien ticket
Your phone, at one per cent | thing phone
A witch who curses only hairstyles | woman wizard scissors
Someone who starts a sentence with "actually" | man glasses tie beard
A supervillain with a very long speech | man cape tie paper
A duck who runs a casino | duck top money
The man who invented the paper straw | man lab cup
A printer that smells fear | thing printer
The plumber who laughs at your bathroom | man cap plunger smile
A magician who lost your watch, on purpose | man top clock cape
A couple who argue in shops | pair man woman
A tortoise who drives in the fast lane | tortoise sunglasses
The king who banned lunch | man crown cape pan
The thief who steals only left shoes | man mask shoe
A rooster with no idea what time it is | chicken megaphone
The person who puts empty milk back | person milk
An opera singer on the night bus | woman microphone crown
The photographer from your passport picture | man camera beret
A bear who reads your emails | bear glasses phone
A pop star who only talks about shoes | woman sunglasses shoe
The man who invented the alarm clock | man nightcap clock
A snake in a very good suit | snake tie
A bathroom scale that sighs | thing scale
The person who moved your cheese | mouse cheese mask
A spider who redecorates your car | spider brush
Someone who brings a guitar to every party | man beanie guitar
The mayor who sold the park bench | man top medal moustache
An army of rubber ducks, marching | group duck helmet
A frog who gives financial advice | frog tie money
The man who turned off the wifi | man scissors glasses
A gnome who moves when you blink | gnome
A yoga teacher who hates you | woman headband clock
The rat who runs the restaurant | mouse chef pan
Three wasps in a trench coat | wasps
A fireworks expert who is quite clumsy | man helmet bomb
The person who only ever answers "OK" | woman phone cap
A haunted fridge that hums at night | thing fridge
The tailor who says you have grown | man glasses scissors tie
A ski instructor who lives in Florida | man beanie sunglasses
A cow who saw everything, and wants money | cow sunglasses money
The inventor of the plastic packaging | man lab scissors
A knight who fights only waiters | man knight sword
The man who tells you how it ends | man cap book smile
A swan with three previous convictions | swan mask
A plant that eats homework | plant paper mean
The doorbell salesman who never leaves | man tie bell
Someone who reads out all the signs | man sunhat stop
A snowman who refuses to melt | snowman knife
A lobster with a pair of scissors | lobster scissors
The woman who parks across two spaces | woman sunglasses key
The scientist who made spiders bigger | person lab spider
A pyromaniac with a birthday cake | person cake hood
The tour guide who is also lost | woman cap umbrella
A talking scooter that blocks the pavement | thing scooter
The inventor of the zip, who never closes his | man cap moustache
A monster who sleeps on top of the bed | monster nightcap pillow
A goat who ate the evidence | goat paper
The barber who only knows one haircut | man scissors moustache
`);

/** They follow any card, about one or many, so never with a verb that changes: "once saved a puppy", "with a drone". */
export const DETAILS: Detail[] = [...details('n', true, `
once saved a puppy
about to cure hiccups forever
would give you a kidney, no questions
secretly your biggest fan
knitted you a scarf for tonight
on the way to your surprise party
baked you a cake this morning
laughed at every joke you ever made
just learned how to love again
found your missing sock, and washed it
will pay your rent until 2050
about to have a baby
carrying eleven sleeping kittens
will win you the lottery next week
said something nice about your hair
never hurt a fly, or met one
buried a treasure, and drew you a map
shared the last chip with a stranger
voted best smile, three years in a row
known to cry during adverts
will save the whales on Thursday
finally happy, since this morning
with the only key to the snack cupboard
wrote you a song, and also a dance
just forgave everybody
will buy you drinks for life
never missed one of your birthdays
could bring back your favourite show
waved at you, but you did not wave back
last seen feeding the ducks
about to turn one hundred
gave everything to homeless donkeys
remembered your name at the party
able to make any baby stop crying
taught your mother how to swim
wearing a jumper with your face on it
with forty hungry children at home
about to say sorry to an old friend
never once complained about the weather
holding your concert tickets
will solve traffic by Friday
still sleeping with a night light
asking for nothing but a cup of tea
put your bins out all winter
made of the finest chocolate
with a lovely singing voice
will be famous, and will mention you
carrying soup for a sick neighbour
one day away from retirement
walked your dog in the rain
just adopted a three-legged cat
will finally explain how taxes work
with your birthday present, and it is good
invented by your own grandmother
always on your side, even that time
winking at you in a friendly way
about to find a cure for Mondays
never told anybody what you did
would push you out of the way
with a tiny umbrella, just in case
`), ...details('m', false, `
once kicked a snowman, for fun
stole your bicycle, and then the lock
planning to move in with you
known to chew very close to microphones
never washed a cup at the office
told everybody your real age
ate the last slice of your cake
will sing until somebody stops it
about to invent a louder alarm clock
wrote you a bad review
banned from eleven swimming pools
with your exact face, but nicer
responsible for the hole in your sock
cheated at a game for children
read your diary, and corrected it
with a drone and no manners
will start a podcast tomorrow
wanted by the police in nine countries
replaced all your sugar with salt
never used headphones on a train
laughed when you fell off that chair
selling your photos to a dentist
licked every biscuit in the tin
with a plan to cancel the weekend
put the empty box back in the fridge
standing on your phone charger
about to tell you a long dream
taught your parrot that word
once booed a school play
will grow to twice this size at midnight
smelling strongly of old fish
blocked your car, on purpose, twice
invoiced a child for lemonade
would sell you for a sandwich
practising the trumpet since five o'clock
secretly made of bees
unfriended your grandmother
currently on the phone, on speaker
spoiled the end of your favourite film
owing you four hundred, and denying it
with a very detailed map of your house
thrown out of a petting zoo
planning to run for president
voted to ban ice cream
never once said thank you
pushed in front of a pregnant panda
will haunt you anyway
sneezed on the buffet, then smiled
with a second, much worse, personality
building a wall around your parking space
lied about the free pizza
winked at your partner
put a raisin in every cookie
stuck in your head since 1998
asked for the manager at a funeral
returned your drill without the drill
will wake up angry
giving advice that nobody asked for
turned your name into a joke
gluing coins to the pavement right now
`)];

/** What the driver tells everybody at the start of a round. */
export const MOODS = rows(`
I am very hungry today
I am afraid of birds
I have not slept since Tuesday
I miss my grandmother
I am in love, and it is going badly
I only trust animals
I have never liked music
I am in a terrible hurry
I want to be famous
I am easily impressed by hats
I cry when somebody mentions soup
I was bullied by a goose
I owe money to nearly everybody
I am trying to be a better person
I am trying to be a much worse person
I respect people with a job
I respect people who avoid work
I believe everything I read
I believe nothing, not even this
I am looking for new friends
I have enough friends
I can be bribed with cake
I cannot be bribed, unless it is cheese
I am allergic to nonsense
I like things that are shiny
I like the underdog
I like dogs, and nothing under them
I have a weakness for sad stories
I fall asleep during sad stories
I want revenge on my old school
I always wanted to be a pirate
I am scared of anything with wheels
I just want some peace and quiet
I hate anybody who is on time
I hate anybody who is late
I had a lovely morning, do not ruin it
I am collecting enemies
I need a new flatmate
I am thinking about the environment
I am thinking about lunch
I love a good inventor
I want to hear people beg
I prefer whoever shouts less
I prefer whoever shouts more
I want the most boring future possible
I want more chaos in the world
I am a sucker for romance
I have never understood children
I trust nobody who wears a tie
I dream of a life at sea
I was raised by librarians
I do not know where the brake is
I have a date tonight, be quick
I judge everybody by their shoes
I would do anything for a biscuit
I have lost my glasses
I am proud of my terrible taste
I want to be home before the rain
I still sleep with a teddy bear
I once met a very rude snowman
I need a story for my grandchildren
I am on a diet, and it shows
`).map(([text], i) => ({ id: `mood${i}`, text }));
