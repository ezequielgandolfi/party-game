/** What is in the boxes: worthless things, things that are worth something, and treasures. */
const list = (text: string) => text.trim().split('\n').map((line) => ({ id: line.trim() }));

export const JUNK = list(`
One sock
A used teabag
Half a biscuit
A key to nothing
A very old sandwich
Somebody else's shopping list
A bag of air
A broken umbrella
A spoon with a hole
An angry note
Three left gloves
A flat football
A pen without ink
A jar of buttons
A slice of cold toast
A calendar from 1994
A candle that was a rabbit
A single shoelace
A bill for this box
A photo of a thumb
A wet towel
A map of a field
A cup without a bottom
An empty box
A chewed pencil
Some string
A ticket for yesterday
The lid of something
A potato with a face
A bald brush
A sad balloon
A spare button
A leaf, probably
Two raisins
A comb with one tooth
A tin of old soup
A plastic fish
A stone
A second stone
An apology
A bent fork
The wrong charger
A hat for an egg
A dead battery
A puzzle with one piece
Fluff
A sticker that does not stick
A bottle of tap water
A fly, asleep
A recipe for water
A very small towel
A postcard from Norbert
A chair leg
Yesterday's newspaper
An old plaster
A lump of soap
A tambourine without bells
A paper crown
A free hug, expired
Cold chips
A boiled sweet with hair
Some gravel
A broken promise
A kazoo
A cork
An itchy jumper
A bag for more bags
Half a joke
`);
export const FINE = list(`
A garden gnome
A toaster that talks
A ladder, slightly haunted
A box of good chocolate
A very serious hat
A tent for one
A parrot that says no
A lava lamp
A trumpet
A bathrobe with a crest
A goat for the weekend
A cake with your name on it
A folding boat
An alarm clock that screams
A set of six chairs
A telescope
A cheese as big as a wheel
A guitar with all its strings
A robot vacuum cleaner
A cuckoo clock
A year of toast
A pair of golden wellies
A chess set made of soap
A small cannon
A new bicycle
A hammock
A clever dog, rented
A suit of armour
A popcorn machine
A drum kit for the neighbours
A sofa that hugs back
A swimming pool, inflatable
A jacket with 40 pockets
A fridge full of pudding
A microscope
A bagpipe, unfortunately
A kite the size of a car
A wizard's second best wand
A trampoline
A typewriter
A coffee machine with opinions
A statue of a duck
A treehouse kit
A scooter with a horn
A lamp with a genie, retired
A waterbed
A crate of mangoes
A sword, blunt
A grandfather clock
A pinball machine
A beehive with honey
A jukebox
A llama, polite
A stage curtain
A fountain with lights
A photo of a famous cow
A bathtub on wheels
A globe that glows
A tower of pancakes
A snow machine
A football signed by a goat
A bed with curtains
A set of silver spoons
A pet rock with papers
A private bus stop
A racing lawnmower
A keyboard as long as a room
`);
export const TREASURE = list(`
A small island
A golden duck
A castle with heating
A diamond as big as an egg
A submarine
A private train
A dragon's savings
A moon rock
A yacht with a slide
A hot air balloon
A racing car
A dinosaur skeleton
A crown that fits
The good silver
A rocket, nearly new
A chocolate factory
A lake
A treasure map that works
A painting nobody dares to insult
A theme park on Mondays
A violin older than Norbert
A helicopter
A hotel with a pool
A pirate's pension
A golden toilet
A mountain, small
A bridge with a toll
A famous hat
A circus, without the smell
A lighthouse
A bank
A flying carpet
A cinema for one
A vault full of coins
A horse that wins
A golden sandwich
A palace for pigeons
A time machine, one way
A desert with an oasis
A museum
A unicorn with papers
A star with your name
A vineyard
A limousine with a bath
A tower with a view
A secret cave
A gold brick
A second gold brick
A pearl necklace
A robot butler, cheerful
A tropical garden
A whole street
A football club
A priceless vase
A jet with a sofa
A royal title
A statue of you
A ski slope
A forest with an owl
A magic mirror, honest
A ruby the size of a plum
A planet, tiny
An emerald frog
A ship in a very big bottle
A library with a ladder
`);
