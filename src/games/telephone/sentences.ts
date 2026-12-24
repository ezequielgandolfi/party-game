/** A subject doing something odd somewhere. Short enough for a page, and easy to draw badly. */
const TEXTS = `
A giraffe stuck in a lift
A penguin selling ice cream in the desert
A cow jumping on a trampoline
Three pigs in a rowing boat
A snail winning a motorbike race
A crocodile brushing its teeth
An elephant hiding behind a small tree
A shark in a paddling pool
A cat driving a bus full of mice
A grandfather riding a dinosaur to the shops
A dragon trying to blow out birthday candles
A pirate afraid of a rubber duck
A robot crying over spilt milk
A ghost scared of its own shadow
A vampire at the dentist
A mermaid on roller skates
A knight fighting a vacuum cleaner
A witch whose broom has run out of petrol
A wizard who turned his hat into a chicken
A mummy tangled in toilet paper
An octopus playing the drums
An octopus knitting eight socks
A bear stealing a picnic from a bear
A monkey cutting a lion's hair
A horse sitting on a sofa, watching television
A dog walking a man on a lead
A sheep jumping over a sleeping farmer
A hedgehog holding a bunch of balloons
A kangaroo with shopping in its pocket
A flamingo standing on a skateboard
A camel in the snow with a scarf
A lion in a bubble bath
A mouse lifting a piano
An owl wearing sunglasses at noon
A rabbit pulling a magician out of a hat
A squirrel guarding a giant nut
A frog kissing a surprised prince
A duck directing the traffic
A whale in a goldfish bowl
A crab giving somebody a haircut
A bee with a map, looking for a flower
A spider hanging out the washing on its web
A turtle with a rocket on its back
A chicken crossing the road on a unicycle
A tiger afraid of a kitten
A pig sunbathing with a cocktail
A moose stuck in a revolving door
A goat eating a birthday cake at a wedding
A parrot shouting at a telephone
A hippo dancing ballet on a table
An astronaut having a picnic on the moon
An astronaut walking a dog in space
An alien asking a cow for directions
An alien in a queue at the supermarket
A spaceship parked on top of a church
A rocket made of cheese
The moon wearing a nightcap
The sun putting on sunscreen
A cloud raining on just one person
A snowman in a sauna
A snowman eating a carrot and feeling guilty
A scarecrow having tea with the crows
A scarecrow running away from a tomato
A king on the toilet, wearing his crown
A queen on a swing in the rain
A princess arm wrestling an ogre
A giant using a tree as a toothbrush
A giant stepping on a wedding cake
A dwarf in a very big hat
A troll under a bridge, reading a love letter
A unicorn stuck in a hedge
A unicorn eating kebabs
A fairy fixing a car
A genie who does not fit in his lamp
Santa stuck in a chimney
Santa on a beach with a surfboard
A reindeer with fairy lights in its antlers
The tooth fairy carrying one enormous tooth
A cowboy riding a chicken
A cowboy lost in a supermarket
A ninja slipping on a banana
A ninja hiding behind a lamp
A superhero with his cape caught in a door
A superhero ironing her cape
A policeman chasing a runaway cheese
A burglar stealing a bathtub
A firefighter watering a small plant
A doctor listening to a teddy bear
A dentist looking into a volcano
A chef chased by a lobster
A waiter carrying a tower of pizzas
A baker sleeping on a giant bread
A postman delivering a hippo
A gardener cutting a hedge into a duck
A painter who painted himself into a corner
A teacher with an apple on his head and an arrow in it
A clown at a job interview
A clown stuck in a washing machine
A juggler juggling three cats
A tightrope walker carrying a fridge
A strong man who cannot open a jar
A magician who sawed the table in half
A singer with a fly in his mouth
A conductor leading an orchestra of cats
A drummer on the roof at night
A violinist playing in a bathtub
A footballer kicking a cabbage
A goalkeeper asleep in the net
A golfer in a crocodile's mouth
A surfer riding a wave of soup
A skier going down a mountain of ice cream
A diver finding a sofa under the sea
A swimmer in a pool full of jelly
A tennis match between two tomatoes
A boxing match between a tooth and a sweet
A sumo wrestler on a tiny bicycle
A skeleton at the hairdresser
A skeleton looking for its head
A skeleton on a diet
A zombie trying yoga
A zombie late for work
A monster under a bed, afraid of the child
A monster in a tutu
A werewolf at a dog show
A caveman with a mobile phone
A caveman inventing the square wheel
A dinosaur with a very small umbrella
A dinosaur stuck in traffic
A dinosaur eating a train like a sausage
A Viking on a pink flamingo in the pool
A Viking knitting a scarf
An Egyptian mummy waiting for the lift
A statue sneezing on a pigeon
A pigeon wearing a stolen crown
A banana slipping on a person
A banana in handcuffs
Two eggs crossing the road very carefully
An egg on a very high wall, regretting it
A sausage running away from a dog
A pizza with legs
A slice of bread falling in love with butter
A doughnut rolling down a hill
A pineapple in a hot tub
A carrot in a rabbit costume
A potato on a throne
A potato lifting weights
An onion making a chef cry
A tomato crossing the finish line first
A mushroom used as an umbrella by a frog
A cactus that wants a hug
A cactus in a balloon shop
A tree with a saw, chasing a man
A flower with bad breath
A teapot shouting at a cup
A spoon climbing out of the soup
A fork stuck in a cloud
A toaster shooting toast at the ceiling
A fridge full of penguins
A washing machine eating socks
A vacuum cleaner chasing a cat
A bathtub with wings
A toilet on top of a mountain
A lamp afraid of the dark
A sofa eating a man
A chair with human legs
A bed floating down a river
A piano falling on a snail
A clock running late
An umbrella blown away with a dog on it
A shoe with a mouse family inside
A hat with a bird's nest in it
A pair of trousers walking alone
A lonely sock at the beach
A pencil fighting an eraser
A snowball rolling down a hill with a skier inside
A bus stuck in the mud with elephants pushing it
A car with square wheels
A train driving through a living room
A tractor in a car wash
A bicycle with ten people on it
A submarine in a bathtub
A plane pulled by geese
A hot air balloon shaped like a chicken
A pirate ship on a roundabout
A lighthouse wearing a striped jumper
A castle made of pancakes
A house with a moustache
A bridge held up by a tired man
A volcano that burps bubbles
An island on the back of a turtle
A whale carrying a village
An iceberg wearing woolly socks
A mountain with a runny nose
A snake tied in a knot
A snake wearing seven ties
A snake that swallowed a ladder
A worm in a cowboy hat
A caterpillar buying a hundred shoes
A butterfly lifting a truck
A mosquito with a drinking straw and a menu
A ladybird taking off its spots
An ant carrying a wedding cake
A fly in a very small plane
A bat hanging in a wardrobe
A fox selling eggs to a chicken
A wolf blowing on hot soup
A wolf in a sheep costume, being knitted
A beaver eating a wooden leg
A pelican with a suitcase in its beak
A swan with a motor
A peacock with forks for feathers
A rooster with an alarm clock
A baby pushing its father in a pram
A baby riding a wild boar
A baby lifting a car
A grandmother on a motorbike, jumping over a river
A grandmother wrestling an octopus
A grandfather whose beard is full of birds
A man with a goldfish bowl on his head
A man wearing a lampshade at a wedding
A man fishing in a puddle
A man chased by his own umbrella
A woman walking a lobster in the park
A woman with a tower of cats on her head
A woman ironing a pancake
A bride throwing a cactus
A groom running away on a pony
Two people sharing one very long jumper
A boy flying a kite with a cow on it
A girl teaching a crocodile to read
A child who built a robot out of spaghetti
A family of bears in a small car
A dog and a cat playing chess in the bath
A dog digging up a treasure chest full of bones
A cat stuck up a tree with the fire brigade
A cat dressed as a queen
A cat painting a portrait of a fish
A goldfish riding a bicycle
A fish walking a cat
A sheep with a mohawk
A sheep in a wool shop, asking for a refund
A llama in a phone box
A zebra crossing a zebra crossing
A rhinoceros popping bubble wrap
An ostrich with its head in a bucket
A gorilla on a very small balcony
A sloth in a sprint
A panda painting itself black and white
A polar bear in front of an open fridge
A seal balancing a television
A walrus brushing two enormous teeth
A seagull stealing a hot dog from a policeman
An angel stuck in a ceiling fan
A devil with a cold drink and a fan
A mirror that sticks out its tongue
A robot walking a robot dog in the rain
A robot in love with a coffee machine
`;

export interface Sentence {
  id: string;
}

export const SENTENCES: Sentence[] = TEXTS.trim().split('\n').map((id) => ({ id }));
