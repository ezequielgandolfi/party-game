const list = (prefix: string, text: string) => text.trim().split('\n').map((line, i) => ({ id: `${prefix}${i}`, text: line.trim() }));

/** Said by Norbert, after "The job:". New ones go at the end, because the ids are line numbers. */
export const JOBS = list('job', `
Lion tamer
School bus driver
Royal butler
Astronaut
Wedding planner
Dentist
Lifeguard
Ice cream taster
Museum guard at night
Brain surgeon
Weather presenter
Clown for children's parties
Captain of a cruise ship
Mayor of a very small town
Secret agent
Zookeeper for the penguins
Pilot
Librarian
Football referee
Pizza delivery driver
Babysitter for triplets
Head chef in a fancy restaurant
Firefighter
Elevator repair person
Hairdresser to the stars
Judge on a singing show
Tour guide in a haunted castle
Maths teacher
Santa Claus in a shopping centre
Dog walker for fifteen dogs
President of the Moon
Bodyguard for a famous cat
Window cleaner on a skyscraper
Roller coaster tester
Detective
Beekeeper
Magician's assistant
Tooth fairy
Train driver
Yoga teacher
Conductor of an orchestra
Goalkeeper
Royal cake decorator
Voice of the airport announcements
Treasure hunter
Bank manager
Nurse for grumpy patients
Farmer of giant pumpkins
Postman on a windy island
Toy inventor
Mattress tester
Crocodile dentist
Head of the lost property office
Fashion designer for dogs
Night watch at a cheese factory
Substitute teacher
Space tourist guide
Sheriff in the Wild West
Fortune teller
Submarine captain
Traffic police officer
Sandcastle architect
Ghost hunter
Stunt double
Football coach for toddlers
Painter of road lines
Circus acrobat
Ambassador to the aliens
Professional queue stander
Swimming teacher for cats
Vet for dinosaurs
Judge at a dog show
Newsreader
Lighthouse keeper
Bakery owner
Pirate captain
Snow plough driver
Museum guide
King or queen of a small country
Perfume maker
Zoo dentist
Camp counsellor
Baggage handler
Balloon artist
Taxi driver in a big city
Opera singer
Parachute packer
Carpenter
Plumber in a palace
Gardener of a maze
Chess coach
Referee for pillow fights
Personal shopper
Sound maker for cartoons
Manager of a rock band
Tightrope walker
Waiter in a very slow restaurant
Snowman builder
Ferry captain
Kindergarten teacher
Bus tour singer
Puppet show director
Chocolate factory inspector
Dragon trainer
Knight of the round table
Dance teacher for robots
Mountain guide
Doctor on a desert island
Scarecrow
Estate agent for haunted houses
Bicycle repair person
Mime artist
Writer of fortune cookies
Head of security at a sweet shop
Princess's hairdresser
Time travel agent
Personal trainer for a sloth
Judge in a real court
Stand-up comedian
Professional sleeper
Inspector of public swings
Waiter on a roller coaster
Umbrella seller in the desert
Ice rink cleaner
Wizard's apprentice
School principal
Superhero's sidekick
Astronomer
Hot air balloon pilot
Robot repair person
Egg inspector
Referee in a chess match
Mermaid at an aquarium
Movie director
Shepherd
Tailor to a giant
Potion salesperson
Guard at a royal palace
Penguin counter in Antarctica
Shoe shop assistant
Model for hand cream
Driver of a racing car
Caretaker of a volcano
Translator for babies
Art thief catcher
Tea taster
Keeper of the king's socks
Water slide tester
Nanny to a baby elephant
Crossing guard
Watchmaker
Party entertainer for grandparents
Speech writer for the president
Judge of ugly jumpers
Knitting teacher
Monster under the bed
Roof repair person
Stagehand at the theatre
Head of the complaints office
Cave explorer
Doorman at a hotel
Dog food taster
Bubble wrap popper
Fisherman
Ski instructor
Cloud photographer
Sleep coach
Guinea pig hairdresser
Costume maker for a school play
Rubber duck collector for a museum
Leader of a marching band
Sandwich artist
Bridge guard, like a troll
Keeper of the world's largest ball of string
Piano mover
Quiz show host
Blacksmith
Trainer of carrier pigeons
Explorer of the jungle
Inventor of new flavours of crisps
Tennis ball collector
Museum dinosaur duster
Hide and seek coach
Village storyteller
Lemonade stand manager
Assistant to a very evil genius
Wind farm inspector
Sheep hairdresser
Roller skating waiter
Coach driver for a rock star
Ticket inspector on a ghost train
Laughter in a comedy audience
Mountain rescue worker
Glass blower
Snail race commentator
Coat hanger salesperson
Trampoline safety officer
Ghost writer, for a real ghost
Assistant to a talking robot
Painter of zebra crossings
Head waiter on the Moon
`);

/** What applicants choose from. They sound almost useful. */
export const SKILLS = list('s', `
Can whistle with a full mouth
Owns eleven umbrellas
Once met a duke
Is never late, but always early by four hours
Can fold a map on the first try
Speaks fluent dolphin
Has a very firm handshake
Can sleep standing up
Knows all the flags of the world, except two
Won a staring contest against a cow
Has a certificate in advanced napping
Can carry nine plates, once
Remembers every birthday, out loud
Has read half of a very long book
Can hold a grudge for thirty years
Is excellent at pointing
Has their own ladder
Can burp the national anthem
Owns a suit of armour
Can peel an orange in one piece
Smells faintly of pancakes
Can walk backwards very fast
Is best friends with a goose
Never forgets a face, always forgets the name
Can make a paper hat in four seconds
Was the voice of a talking sofa
Has excellent posture
Can count to a million, and will
Has never lost at rock, paper, scissors
Can hear a biscuit packet from three rooms away
Has seen every episode of everything
Can juggle two things
Is related to a famous potato farmer
Can do a perfect impression of a fridge
Owns a whistle
Has strong opinions about cheese
Once stopped a runaway shopping trolley
Can tie a shoelace with one hand
Brings homemade soup everywhere
Always knows which way is north
Has very long arms
Can open any jar
Is an expert in medieval spoons
Has a loud and confident laugh
Once lived in a tree for a week
Can guess your weight, and does
Has a cousin in every city
Can recite the alphabet backwards
Has a driving licence for a tractor
Can jump over a small dog
Is never surprised
Has their own theme song
Can tell twins apart, sometimes
Has a black belt, and matching shoes
Collects interesting gravel
Can type with their toes
Survived a very boring holiday
Has the phone number of a real wizard
Can balance a spoon on their nose
Gives excellent hugs
Always carries a spare sandwich
Was employee of the month, in February
Can talk for an hour without breathing
Has a map of a secret tunnel
Can move one ear
Is extremely good at parking
Knows what the fox says
Has a glow in the dark jacket
Can taste the difference between tap waters
Can fall over without getting hurt
Has never been stung by anything
Is trusted by pigeons
Can make a camp fire indoors
Has a degree in clouds
Can throw a pancake over a house
Is very polite to machines
Knows forty jokes about ducks
Can draw a perfect circle
Always finds the shortest queue
Has a certificate signed by their mother
Can dance to any alarm
Has their own cape
Can hold their breath through a whole advert
Is excellent at fake crying
Owns the second biggest hat in the country
Can milk almost anything
Has beautiful handwriting, but only in chalk
Can hide in a very small cupboard
Has a sixth sense for free food
Once won a goldfish, fairly
Can solve any puzzle with fewer than ten pieces
Is not afraid of balloons
Speaks four languages, all at once
Has two alarm clocks and hears neither
Can eat a lemon without making a face
Is an honorary member of a brass band
Has a collection of keys, but no locks
Can tell the time by looking at a cat
Never needs a coat
Has a very believable moustache
Can imitate forty kinds of door
Has the reflexes of a slightly tired cat
Can spell onomatopoeia
Knows a shortcut through the forest
Has played a tree in nine school plays
Can put a duvet cover on alone
Makes a wonderful cup of tea
Is good with angry geese
Has climbed a mountain, on a train
Can keep a secret for almost a day
Can whisper across a field
Has spotless shoes
Once shook hands with a robot
Can make a balloon dog, only the dog
Is a champion of musical chairs
Owns a boat, but it is in a bottle
Can fix anything with sticky tape
Has eyes of slightly different colours
Knows every word of the instructions
Can spin a plate for nearly a minute
Is always ready with a fun fact about moss
Can lift a small horse
Has excellent references from a parrot
Is the fastest knitter in the street
Can smell rain
Once found a lost city, in a video game
Has never spilled a drink, only soup
Can read upside down
Has a talent for finding other people's glasses
Can make anyone yawn
Is trained in the art of the slow clap
Can roll down a hill with style
Has a photo with the back of a celebrity
Can remember the menu of any restaurant
Is brave after nine in the morning
Can build a fort out of anything
Has very warm hands
Can win any argument with a toddler
Owns a telescope and points it at the neighbours
Can sing one very high note
Has practised waving like the queen
Can cut a cake into exactly equal pieces
Knows when to leave a party
Can do the splits, but only once
Was raised by librarians
Has a perfect record of returning trolleys
Can keep a straight face at a clown
Has a drum, and knows how to use it
Can walk in very high heels on gravel
Is a certified bubble blower
Can wink with both eyes, separately
Has a shed full of useful rope
Can sneeze silently
Is the reason for a sign at the swimming pool
Can put up a tent in a storm
Has an excellent sense of balance, on Tuesdays
Can bargain in any market
Has a black book of secret recipes
Can guess what is in a present
Is at peace with wasps
Can ride a unicycle downhill
Has a voice that calms horses
Can write a poem about anything, instantly
Is really good at the first five minutes of any job
Has invented a new kind of knot
Can stay awake through any speech
Has a letter from the king, asking them to stop writing
Can pack a suitcase for a month in ten minutes
Is undefeated at hide and seek since they were six
Can tell a lie detector what it wants to hear
Has an emergency pineapple
Can drive a golf cart like a getaway car
Has the approval of their grandmother
Can turn any meeting into a sing-along
Knows which mushrooms are safe, mostly
Has a trophy, and will not say what for
Can stand on one leg for a very long time
Is an expert in the history of doors
Has already bought the uniform
Will work for biscuits
`);

/** Revealed in the middle of an interview. The applicant has to explain it. */
export const FLAWS = list('f', `
Is afraid of buttons
Has never been outside
Faints at the word Wednesday
Is actually three children in a long coat
Is wanted by the police in Switzerland
Cannot stop rhyming
Has been awake for six days
Laughs at bad news
Does not believe in stairs
Ate the last employee's lunch, and the desk
Is allergic to customers
Set fire to the last three workplaces
Only works during a full moon
Has a twin who does all the work
Bites when nervous
Thinks this is a different job
Cannot tell left from right
Brings a goat to work
Is slowly turning into a pigeon
Was fired from this job yesterday
Refuses to wear trousers on Fridays
Needs a nap every eleven minutes
Has only one volume: shouting
Sweats gravy
Is invisible to automatic doors
Believes the Earth is a cube
Cries when somebody says hello
Has a personal rain cloud
Cannot read, and will not discuss it
Steals pens. All pens
Is legally not allowed near ducks
Forgets everything after lunch
Answers every question with a song
Is scared of their own shadow
Has promised to be on holiday until spring
Lied about everything on this form
Sees dead houseplants
Will only be paid in cheese
Is still tied to a parachute
Breaks everything made of glass by looking at it
Was raised by wolves, and misses them
Moves only sideways
Has a parrot that tells secrets
Cannot say no
Can only say no
Smells strongly of the sea
Has been banned from every zoo
Hiccups in moments of danger
Is a ghost
Loses one shoe every day
Has no idea how doors work
Gets seasick on carpets
Hugs strangers for too long
Falls asleep when standing still
Sold the last office on the internet
Is afraid of the colour blue
Speaks only in whispers after four o'clock
Cannot be trusted with scissors
Has sticky hands, always
Believes that everybody is a spy
Is married to a rival company
Once lost an entire elephant
Has never finished a sent
Is terrified of applause
Calls everybody mum
Needs both hands to blink
Can be hypnotised by any fan
Has a very jealous cat
Thinks money is a kind of leaf
Accidentally deleted a small country
Is followed everywhere by a brass band
Refuses to use the letter e
Throws things when surprised
Was a statue until last week
Has a heart of gold, and a bill for it
Tells the ending of every film
Will not work near a window, or a wall
Turns green in the rain
Eats paper
Cannot whisper, even in a library
Has the wrong head in the passport photo
Is on the run from a circus
Honks instead of laughing
Has to touch every wet paint sign
Has sworn revenge on all bicycles
Gets lost in an empty room
Is only here for the free pen
Always presses the red button
Cannot sit on chairs
Has the attention span of a wasp
Believes they are the boss
Starts every day by quitting
Has a curse. It is a small one
Will leave at the first sound of an ice cream van
Tried to pay for this interview
Takes everything literally
Is made mostly of soup
Dropped the crown jewels, twice
Cannot be left alone with cake
Brought their mother, who also has questions
Has a rubber hand, and will not say why
Snores while awake
Speaks to furniture, and it answers
Was recommended by a very angry bear
Has never once been on time
Knocks over every tower they see
Collects other people's teeth
Is allergic to work
Mixed up salt and sugar at a royal wedding
Runs away from telephones
Is being replaced by a toaster next month
Cannot stop doing magic tricks
Believes in the power of screaming
Lives in the ventilation
Has a tail
Thinks every meeting is a surprise party
Was struck by lightning on the way here
Has already insulted the boss's dog
Gives every object a name, and mourns it
Is not legally a person
`);
