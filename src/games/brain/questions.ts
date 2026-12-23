const RAW = `
Name something you find under a sofa
Name an animal you would not want in your bed
Name something people shout at the television
Name a food that is hard to eat politely
Name something you always lose
Name a reason to be late for school or work
Name something that smells terrible
Name a job that needs a uniform
Name something you would take to a desert island
Name a food that is better cold
Name something people do when they think nobody is watching
Name an animal that would make a terrible pet
Name something that is always sticky
Name a sound that wakes you up
Name something you do on a rainy day
Name something you keep in a fridge
Name a topping for pizza
Name a topping that should never go on pizza
Name something people are afraid of
Name something you find in a kitchen drawer
Name an excuse for not doing homework
Name something that is yellow
Name something a pirate would say or shout
Name a famous monster
Name something you buy at the last minute
Name a vegetable that children refuse to eat
Name something you would never lend to a friend
Name something you find at the beach
Name something that is bigger than an elephant
Name something smaller than a coin
Name an animal with a funny walk
Name something people collect
Name something that breaks easily
Name something you do before going to bed
Name something a robot would be bad at
Name an ice cream flavour
Name something you see at a circus
Name something that always runs out too fast
Name something people pretend to like
Name a bad place to fall asleep
Name something you pack for a holiday
Name something you forget to pack for a holiday
Name an animal you see at a farm
Name something with wheels
Name something with a tail
Name something that flies
Name something you do at a birthday party
Name a terrible birthday present
Name something a grandparent always says
Name something found in a bathroom
Name something you can never have too many of
Name something that is very loud
Name something that is very quiet
Name a reason to call the police
Name something a dog dreams about
Name something a cat thinks about you
Name something you find in space
Name something that melts
Name something you put on toast
Name something people wear on their head
Name something you only do in winter
Name something you only do in summer
Name something you would find in a castle
Name a superpower everybody wants
Name a useless superpower
Name something a superhero needs
Name a sport that is boring to watch
Name a sport with a ball
Name something you cannot do with your eyes closed
Name something you do in a lift
Name something that makes you sneeze
Name something with a lot of legs
Name something you throw away
Name something you should never touch
Name something that is round
Name something you can fold
Name something that comes in pairs
Name something you would ask a genie for
Name something you find in a school bag
Name something teachers say every day
Name something you do in a traffic jam
Name something in a doctor's waiting room
Name a musical instrument that is annoying to live with
Name a musical instrument
Name something that is red
Name something that is green
Name something you find in a forest
Name something you find in a garden
Name something that bites
Name something that stings
Name a reason to climb a tree
Name something you eat with your hands
Name something you eat with a spoon
Name something you drink in the morning
Name a smell that makes you hungry
Name something you would find in a wizard's pocket
Name an ingredient in a witch's soup
Name something a ghost does all day
Name something a vampire hates
Name something people do in front of a mirror
Name something you whisper
Name something that takes far too long
Name something that is over too quickly
Name something people always argue about at home
Name something people argue about in a car
Name a board game or a card game
Name something you find in a toolbox
Name something you do with a stick
Name something you find in a museum
Name something you do at a wedding
Name something expensive
Name something that costs almost nothing
Name something you would hide from a burglar
Name something burglars steal
Name something you find in an attic
Name something you can do with one hand
Name something you need both hands for
Name something with buttons
Name something with a key
Name something that needs a battery
Name something you plug in
Name something you switch off at night
Name something that glows in the dark
Name something that is cold
Name something that is hot
Name a wild animal that is secretly cute
Name an animal that is smarter than people think
Name an animal that lives in water
Name an animal that sleeps a lot
Name an animal that would win a dance contest
Name an animal that would be a good teacher
Name a bird
Name an insect
Name a fruit
Name a fruit that is difficult to peel or cut
Name a kind of cheese
Name a kind of sandwich
Name a kind of soup
Name something you put in a salad
Name something you order at a restaurant
Name something waiters are tired of hearing
Name a breakfast food
Name a midnight snack
Name a food you eat at the cinema
Name something annoying people do at the cinema
Name something annoying people do on a bus
Name something annoying people do on the phone
Name something you do on your phone every day
Name something people did before phones existed
Name something that did not exist 100 years ago
Name something that will not exist in 100 years
Name something you would tell an alien about Earth
Name something an alien would find strange
Name a planet
Name a big city
Name a country you would like to visit
Name a language that sounds beautiful
Name a very cold place
Name a famous building
Name a famous painting or painter
Name a famous scientist
Name a fairy tale
Name something from a fairy tale
Name a cartoon character
Name a film that everybody has seen
Name a famous animal from a film or a book
Name something you find on a ship
Name something you find at an airport
Name something you find in a hotel room
Name something people take from a hotel room
Name something you find in a park
Name something you do in a park
Name something you find at a zoo
Name something you do in a swimming pool
Name something you must not do in a swimming pool
Name something you find on a mountain
Name something you see on a road trip
Name something you say to a baby
Name something babies throw
Name something you do when you are bored
Name something you do when you are nervous
Name something that makes everybody laugh
Name something that makes people cry
Name something that makes people jealous
Name something you do on a Sunday
Name the worst day of the week
Name something you clean only when guests are coming
Name a chore that everybody hates
Name a chore that is not so bad
Name something that is never clean
Name something you find in a washing machine
Name something that gets stuck
Name something that squeaks
Name something you kick
Name something you hug
Name something you squeeze
Name something you shake
Name something you can climb
Name something you can ride
Name something you jump over
Name something you hide behind
Name something you can spill
Name something soft
Name something pointy
Name something invisible
Name something slippery
Name something that has a hole in it
Name something that is full of holes
Name something with stripes
Name something with spots
Name something you write with
Name something people write on a wall
Name something you find in a clown's car
Name a word people say when they hit their toe
Name something a snowman needs
Name a good name for a dog
Name a good name for a goldfish
Name a terrible name for a boat
Name something you should not do in a library
Name something you should not say to a king
Name something a king does all day
Name something a knight needs
Name something you find in a haunted house
Name something you find in a tent
Name something campers are afraid of
Name something you do around a campfire
Name something you would teach a parrot to say
Name something a parrot should never hear
Name a dance move
Name something people sing in the shower
Name a kind of weather
Name something you complain about
Name something you find in every kitchen
Name something people decorate
Name something you can build
Name something you learn as a child
Name something adults do that is boring
Name something children do better than adults
Name something that is better when shared
Name something you never want to share
`;

export interface Question {
  id: string;
  text: string;
}

export const QUESTIONS: Question[] = RAW.trim().split('\n').map((text) => ({ id: text.slice('Name '.length).toLowerCase(), text: `${text}.` }));
