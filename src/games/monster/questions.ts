export type Level = 'easy' | 'medium' | 'hard';

export interface Question {
  /** The text itself, which is never repeated. */
  id: string;
  right: string;
  wrong: string[];
}

/** One per line: question | right answer | three wrong ones. */
const read = (text: string): Question[] =>
  text.trim().split('\n').map((line) => {
    const [id, right, ...wrong] = line.split('|').map((part) => part.trim());
    return { id, right, wrong };
  });

export const QUESTIONS: Record<Level, Question[]> = {
  // For juniors: things a 9-year-old meets at school, in books or at the zoo.
  easy: read(`
How many legs does a spider have? | 8 | 6 | 10 | 4
What do bees make? | Honey | Milk | Jam | Silk
Which animal has a very long neck? | Giraffe | Hippo | Panda | Lion
What do caterpillars turn into? | Butterflies | Beetles | Birds | Spiders
Which planet do we live on? | Earth | Mars | Venus | Saturn
How many days are there in a week? | 7 | 5 | 10 | 12
What colour do you get from blue and yellow? | Green | Purple | Orange | Brown
What is frozen water called? | Ice | Steam | Fog | Dew
Which animal is known as the king of the jungle? | Lion | Zebra | Goat | Bear
How many sides does a triangle have? | 3 | 4 | 5 | 6
What do pandas mostly eat? | Bamboo | Fish | Bananas | Grass
What is a baby dog called? | Puppy | Kitten | Calf | Cub
What is a baby cat called? | Kitten | Puppy | Foal | Chick
Which of these animals lays eggs? | Chicken | Cow | Horse | Rabbit
What colour do you get from red and white? | Pink | Green | Grey | Blue
What is the biggest animal in the world? | Blue whale | Elephant | Giraffe | Great white shark
Which season comes after winter? | Spring | Summer | Autumn | Another winter
What do we call a scientist who studies dinosaurs? | Palaeontologist | Astronaut | Dentist | Pilot
Which of these is a dinosaur? | Triceratops | Rhinoceros | Crocodile | Mammoth
How many months are there in a year? | 12 | 10 | 7 | 24
Which bird cannot fly, but swims very well? | Penguin | Eagle | Parrot | Owl
What do you use to see things that are very far away? | Telescope | Microscope | Thermometer | Stethoscope
What is the opposite of ancient? | Modern | Old | Huge | Dusty
How many wheels does a tricycle have? | 3 | 2 | 4 | 1
Which part of the plant is usually under the ground? | Roots | Leaves | Petals | Fruit
What does a thermometer measure? | Temperature | Weight | Time | Speed
What is the Sun? | A star | A planet | A moon | A comet
Which animal carries its baby in a pouch? | Kangaroo | Wolf | Dolphin | Camel
What do you call a house made of snow? | Igloo | Tent | Castle | Barn
Which instrument has black and white keys? | Piano | Guitar | Drum | Flute
How many minutes are there in one hour? | 60 | 100 | 30 | 24
What is 7 times 3? | 21 | 24 | 18 | 27
What is half of 50? | 25 | 20 | 30 | 15
How many zeros are there in one thousand? | 3 | 2 | 4 | 5
Which animal can change its colour? | Chameleon | Donkey | Hamster | Duck
What do we breathe with? | Lungs | Stomach | Knees | Kidneys
Which organ pumps blood around your body? | Heart | Brain | Liver | Skin
Which sense do you use with your nose? | Smell | Sight | Touch | Hearing
What do vampires hate, according to stories? | Garlic | Chocolate | Pizza | Pillows
What does a wizard usually hold? | A wand | A hammer | A fork | A racket
Which vegetable is used to make chips? | Potato | Carrot | Onion | Pea
What is a group of wolves called? | A pack | A herd | A flock | A school
What is a group of fish called? | A school | A pack | A herd | A class
What is a baby frog called? | Tadpole | Piglet | Gosling | Duckling
How many arms does an octopus have? | 8 | 6 | 10 | 5
Where do polar bears live? | The Arctic | The jungle | The desert | Australia
Where do camels usually live? | Deserts | Oceans | Glaciers | Caves
What does a compass show? | Directions | The time | The weather | Your weight
Which shape has no corners? | Circle | Square | Triangle | Rectangle
What is the tallest animal in the world? | Giraffe | Elephant | Ostrich | Moose
Which fruit is dried to make raisins? | Grapes | Plums | Cherries | Apples
What is bread mostly made from? | Flour | Rice | Eggs | Cheese
Which insect glows in the dark? | Firefly | Ladybird | Grasshopper | Mosquito
Who wrote the Harry Potter books? | J. K. Rowling | Roald Dahl | Dr. Seuss | Walt Disney
In the story, what did Cinderella lose at the ball? | A shoe | A ring | A tooth | Her phone
What grew when Pinocchio told a lie? | His nose | His ears | His feet | His hair
What kind of animal is Winnie the Pooh? | Bear | Tiger | Donkey | Rabbit
What did Jack climb to reach the giant? | A beanstalk | A ladder | A tower | A volcano
How many dwarfs does Snow White meet? | 7 | 5 | 8 | 12
What does the wolf blow down first in the three little pigs? | A straw house | A brick house | A tent | A sandcastle
What fruit fell in the famous story about Isaac Newton? | Apple | Pear | Coconut | Banana
What do you call molten rock that comes out of a volcano? | Lava | Mud | Butter | Coal
Which is the largest ocean? | Pacific | Atlantic | Indian | Arctic
In which country are the pyramids of Giza? | Egypt | Spain | Japan | Canada
In which country is the Eiffel Tower? | France | Italy | Germany | England
Which country is shaped like a boot? | Italy | Norway | Brazil | China
On which continent is Brazil? | South America | Africa | Europe | Asia
Which planet has famous rings? | Saturn | Mars | Mercury | Venus
What do you call a person who travels to space? | Astronaut | Astronomer | Sailor | Diver
What goes around the Earth? | The Moon | The Sun | Mars | Saturn
What makes a rainbow appear? | Sun and rain | Wind and snow | Thunder | Fog at night
What does a herbivore eat? | Plants | Meat | Rocks | Other herbivores
Which of these is a mammal? | Dolphin | Shark | Penguin | Turtle
Which animal is black and white and has stripes? | Zebra | Leopard | Panda | Cow
What does an owl do at night? | Hunts | Sleeps | Swims | Sings pop songs
What do birds have that no other animals have? | Feathers | Eggs | Legs | Eyes
What is the hard outside of a turtle called? | Shell | Helmet | Bark | Crust
Which animal builds dams in rivers? | Beaver | Otter | Frog | Swan
Which animal has a trunk? | Elephant | Rhino | Moose | Seal
What are clouds made of? | Tiny water drops | Cotton | Smoke | Sugar
Which month is Christmas in? | December | January | October | June
Which month is Halloween in? | October | December | March | July
What is the name of the toy cowboy in Toy Story? | Woody | Buzz | Rex | Andy
What kind of fish is Nemo? | Clownfish | Goldfish | Shark | Tuna
What colour is Sonic the Hedgehog? | Blue | Red | Yellow | Green
What is the job of the character Mario? | Plumber | Baker | Teacher | Firefighter
What are the blocks in Minecraft shaped like? | Cubes | Balls | Pyramids | Stars
What do you call the person who leads an orchestra? | Conductor | Driver | Captain | Referee
How many strings does a violin have? | 4 | 6 | 3 | 8
How many players of one football team are on the pitch? | 11 | 9 | 7 | 15
What does a referee show to send a football player off? | A red card | A green card | A flag | A birthday card
How many rings are on the Olympic flag? | 5 | 4 | 6 | 7
In which sport do you try to get a strike? | Bowling | Tennis | Swimming | Judo
What do magnets attract? | Iron | Wood | Glass | Plastic
What do plants need from the Sun? | Light | Shade | Wind | Noise
What is the smallest of these numbers? | 109 | 190 | 901 | 910
What is 100 minus 45? | 55 | 65 | 45 | 50
What shape is a stop sign? | Octagon | Triangle | Circle | Square
How many hours are there in a day? | 24 | 12 | 60 | 20
What do we call the bones of your head? | Skull | Spine | Rib | Hip
What are the hard white things in your mouth called? | Teeth | Nails | Gums | Tonsils
What does a carpenter work with? | Wood | Bread | Fish | Hair
Who puts out fires? | Firefighters | Bakers | Postmen | Dentists
What did knights wear to protect themselves? | Armour | Pyjamas | Raincoats | Aprons
What did pirates put on their flag? | A skull | A banana | A sheep | A sandwich
What is the water around a castle called? | Moat | Pond | Bath | Puddle
Which animal says "ribbit"? | Frog | Duck | Sheep | Horse
What is a female lion called? | Lioness | Lionette | Vixen | Mare
What is a baby sheep called? | Lamb | Calf | Kid | Pup
Which animal sleeps upside down? | Bat | Owl | Squirrel | Mole
What is the fastest animal on land? | Cheetah | Horse | Ostrich | Greyhound
What do silkworms make? | Silk | Wool | Paper | Honey
`),
  medium: read(`
What is the capital of Australia? | Canberra | Sydney | Melbourne | Perth
What is the capital of Canada? | Ottawa | Toronto | Vancouver | Montreal
Which planet is the hottest in the Solar System? | Venus | Mercury | Mars | Jupiter
How many bones does an adult human have? | 206 | 187 | 250 | 312
What is the chemical symbol for gold? | Au | Ag | Go | Gd
Who painted the Mona Lisa? | Leonardo da Vinci | Michelangelo | Raphael | Rembrandt
In which year did humans first walk on the Moon? | 1969 | 1959 | 1972 | 1965
What is the largest organ of the human body? | Skin | Liver | Lungs | Brain
Which country gave the Statue of Liberty to the United States? | France | United Kingdom | Spain | Italy
How many hearts does an octopus have? | 3 | 1 | 2 | 8
What is the longest bone in the human body? | Thigh bone | Shin bone | Upper arm bone | Spine
Which gas do plants take in to make food? | Carbon dioxide | Oxygen | Nitrogen | Helium
What is the most common gas in the air? | Nitrogen | Oxygen | Carbon dioxide | Hydrogen
Which city is known as the Big Apple? | New York | Chicago | Los Angeles | Boston
What is the currency of Japan? | Yen | Won | Yuan | Ringgit
Which language has the most native speakers? | Mandarin Chinese | English | Spanish | Hindi
Who wrote Romeo and Juliet? | William Shakespeare | Charles Dickens | Jane Austen | Oscar Wilde
Who wrote Frankenstein? | Mary Shelley | Bram Stoker | Edgar Allan Poe | H. G. Wells
In the novel, who is Frankenstein? | The scientist | The monster | The butler | The castle
How many squares are there on a chessboard? | 64 | 48 | 72 | 100
Which chess piece can jump over others? | Knight | Bishop | Rook | Queen
What is the smallest country in the world? | Vatican City | Monaco | San Marino | Malta
What is the largest country in the world? | Russia | Canada | China | Brazil
Which desert covers much of northern Africa? | Sahara | Gobi | Kalahari | Atacama
What is the highest mountain in the world? | Everest | K2 | Kilimanjaro | Mont Blanc
Which country has a maple leaf on its flag? | Canada | Austria | Lebanon | Mexico
Which country is the city of Machu Picchu in? | Peru | Mexico | Chile | Bolivia
What do you call a word that reads the same backwards? | Palindrome | Synonym | Anagram | Acronym
What is a group of crows called? | A murder | A parliament | A gang | A choir
Which blood cells fight infections? | White | Red | Blue | Platelets
What does DNA stand for? | Deoxyribonucleic acid | Dynamic nuclear atom | Dinitrogen acid | Double natural acid
What is the main ingredient of hummus? | Chickpeas | Lentils | Aubergine | White beans
What is the main ingredient of guacamole? | Avocado | Cucumber | Pea | Lime
Which country does feta cheese come from? | Greece | Italy | France | Turkey
What is tofu made from? | Soya beans | Rice | Milk | Wheat
Which spice makes paella and risotto alla milanese yellow? | Saffron | Paprika | Cumin | Cinnamon
Which nut is used to make marzipan? | Almond | Walnut | Hazelnut | Cashew
How many legs does a lobster have, counting its claws? | 10 | 8 | 6 | 12
What is a male duck called? | Drake | Gander | Cob | Buck
What is a baby swan called? | Cygnet | Gosling | Eaglet | Leveret
Which mammal can truly fly? | Bat | Flying squirrel | Colugo | Sugar glider
Which bird lays the largest egg? | Ostrich | Emu | Albatross | Eagle
What does a seismologist study? | Earthquakes | Clouds | Insects | Handwriting
Which metal is liquid at room temperature? | Mercury | Lead | Tin | Aluminium
What is the boiling point of water at sea level, in Celsius? | 100 | 90 | 112 | 212
What is the hardest natural material? | Diamond | Granite | Steel | Quartz
How many planets are there in the Solar System? | 8 | 7 | 9 | 10
Which planet is known as the Red Planet? | Mars | Jupiter | Mercury | Neptune
Which is the largest planet in the Solar System? | Jupiter | Saturn | Neptune | Uranus
How long does sunlight take to reach the Earth? | About 8 minutes | About 8 seconds | About 8 hours | No time at all
Who developed the theory of relativity? | Albert Einstein | Isaac Newton | Galileo Galilei | Stephen Hawking
Which ship hit an iceberg in 1912? | Titanic | Lusitania | Bismarck | Britannic
In which year did the Berlin Wall fall? | 1989 | 1979 | 1991 | 1985
In which year did the Second World War end? | 1945 | 1939 | 1918 | 1950
Which ancient city was buried by Mount Vesuvius? | Pompeii | Troy | Athens | Carthage
Who was the first president of the United States? | George Washington | Abraham Lincoln | Thomas Jefferson | John Adams
Which Italian explorer crossed the Atlantic in 1492? | Christopher Columbus | Marco Polo | Amerigo Vespucci | John Cabot
Which people built Machu Picchu? | Incas | Aztecs | Mayas | Romans
What were the Vikings' long narrow boats called? | Longships | Galleons | Gondolas | Canoes
Which Greek god ruled the sea? | Poseidon | Zeus | Hades | Apollo
Who was the Roman god of war? | Mars | Jupiter | Neptune | Mercury
What did Medusa have instead of hair? | Snakes | Feathers | Flames | Ropes
Which creature is half man and half bull? | Minotaur | Centaur | Satyr | Cyclops
How many eyes does a Cyclops have? | 1 | 2 | 3 | 100
In which city is the Colosseum? | Rome | Athens | Naples | Istanbul
On which river does London stand? | Thames | Severn | Seine | Danube
Which river runs through Paris? | Seine | Rhine | Loire | Tiber
Which two continents does Istanbul lie on? | Europe and Asia | Asia and Africa | Europe and Africa | Asia and Oceania
Which country has the most people, according to the UN in 2023? | India | China | United States | Indonesia
What is the capital of Turkey? | Ankara | Istanbul | Izmir | Antalya
What is the capital of Spain? | Madrid | Barcelona | Seville | Valencia
What is the official language of Brazil? | Portuguese | Spanish | Brazilian | French
How many colours are there in a rainbow, as usually counted? | 7 | 5 | 6 | 9
How many degrees are there in a right angle? | 90 | 45 | 180 | 60
What is the square root of 144? | 12 | 14 | 11 | 16
What is the next prime number after 7? | 11 | 9 | 10 | 13
What is the Roman numeral for 50? | L | C | D | V
How many seconds are there in one hour? | 3600 | 360 | 6000 | 1440
What is 15 percent of 200? | 30 | 15 | 35 | 25
How many sides does a hexagon have? | 6 | 5 | 8 | 7
How many keys does a standard piano have? | 88 | 76 | 92 | 64
How many strings does a normal guitar have? | 6 | 4 | 5 | 8
Which band sang Bohemian Rhapsody? | Queen | The Beatles | Pink Floyd | ABBA
From which country does the band ABBA come? | Sweden | Norway | Denmark | Germany
From which city do The Beatles come? | Liverpool | London | Manchester | Dublin
Which composer kept writing music after going deaf? | Beethoven | Mozart | Bach | Vivaldi
Who composed The Four Seasons? | Vivaldi | Chopin | Handel | Verdi
In Star Wars, who is Luke Skywalker's father? | Darth Vader | Obi-Wan Kenobi | Yoda | Han Solo
What is the name of the hobbit who carries the ring to Mordor? | Frodo | Bilbo | Samwise | Gollum
Which film features a shipwrecked man who befriends a volleyball? | Cast Away | Life of Pi | Jaws | The Terminal
Who directed the film Jurassic Park? | Steven Spielberg | James Cameron | George Lucas | Ridley Scott
What is the name of the lion king's father in The Lion King? | Mufasa | Scar | Rafiki | Zazu
What is Shrek? | An ogre | A troll | A giant | A goblin
In which sport can you score a slam dunk? | Basketball | Volleyball | Handball | Hockey
How often are the Summer Olympics normally held? | Every 4 years | Every 2 years | Every 3 years | Every 5 years
Which country has won the most men's football World Cups? | Brazil | Germany | Italy | Argentina
How many players are in a volleyball team on court? | 6 | 5 | 7 | 9
In tennis, what is a score of zero called? | Love | Nil | Duck | Egg
How long is a marathon, roughly? | 42 km | 35 km | 50 km | 26 km
What does the "www" in a web address stand for? | World Wide Web | World Web Works | Wide Web Window | Web With Wires
Which company created the iPhone? | Apple | Samsung | Nokia | Microsoft
What is the name of the ghost-eating yellow circle in a 1980 game? | Pac-Man | Kirby | Tetris | Bub
What do you call the fear of spiders? | Arachnophobia | Claustrophobia | Acrophobia | Hydrophobia
Which vitamin does your skin make in sunlight? | Vitamin D | Vitamin C | Vitamin A | Vitamin K
What is the centre of an atom called? | Nucleus | Electron | Core shell | Molecule
Which animal is the closest living relative of humans? | Chimpanzee | Gorilla | Orangutan | Baboon
What does a sommelier know a lot about? | Wine | Cheese | Hats | Horses
What kind of animal is a Komodo dragon? | Lizard | Snake | Crocodile | Dinosaur
In which country is Transylvania, the home of Dracula? | Romania | Hungary | Poland | Austria
How many stars are on the flag of the United States? | 50 | 48 | 52 | 13
`),
  hard: read(`
What is the capital of Kazakhstan? | Astana | Almaty | Tashkent | Bishkek
What is the capital of New Zealand? | Wellington | Auckland | Christchurch | Hamilton
What is the capital of Morocco? | Rabat | Casablanca | Marrakesh | Fez
What is the capital of Switzerland, in practice? | Bern | Zurich | Geneva | Basel
What is the deepest lake in the world? | Baikal | Tanganyika | Superior | Titicaca
What is the driest non-polar desert in the world? | Atacama | Sahara | Gobi | Namib
Which country has the most time zones, counting its overseas areas? | France | Russia | United States | China
Which country has the longest coastline? | Canada | Indonesia | Australia | Norway
Which is the only sea without a coast? | Sargasso Sea | Coral Sea | Dead Sea | Tasman Sea
Which country was formerly called Siam? | Thailand | Myanmar | Vietnam | Sri Lanka
What is the chemical symbol for tungsten? | W | Tu | Tg | T
What is the chemical symbol for potassium? | K | P | Po | Pt
Which element has the atomic number 1? | Hydrogen | Helium | Oxygen | Lithium
What is the most abundant metal in the Earth's crust? | Aluminium | Iron | Calcium | Copper
Which planet spins on its side? | Uranus | Neptune | Saturn | Venus
Which planet has the longest day? | Venus | Mercury | Jupiter | Mars
What is the largest moon in the Solar System? | Ganymede | Titan | Callisto | Our Moon
What was the first artificial satellite called? | Sputnik 1 | Explorer 1 | Vostok 1 | Luna 2
Who was the first woman in space? | Valentina Tereshkova | Sally Ride | Svetlana Savitskaya | Mae Jemison
What is the smallest bone in the human body? | Stirrup | Anvil | Hammer | Kneecap
Which organ makes insulin? | Pancreas | Liver | Kidney | Spleen
What is the medical name for the kneecap? | Patella | Scapula | Tibia | Clavicle
Which blood group can be given to almost anybody? | O negative | AB positive | A positive | B negative
What is the only mammal with scales? | Pangolin | Armadillo | Platypus | Echidna
What colour is a polar bear's skin under its fur? | Black | Pink | White | Grey
How many stomach chambers does a cow have? | 4 | 2 | 3 | 7
Which bird can fly backwards? | Hummingbird | Swift | Kingfisher | Woodpecker
What shape are wombat droppings? | Cubes | Spheres | Cones | Spirals
What is a group of owls called? | A parliament | A council | A wisdom | A murder
What is a baby hare called? | Leveret | Kit | Cygnet | Joey
Who painted The Persistence of Memory, with its melting clocks? | Salvador Dalí | Pablo Picasso | René Magritte | Joan Miró
Who painted The Night Watch? | Rembrandt | Vermeer | Rubens | Van Dyck
Who painted Girl with a Pearl Earring? | Vermeer | Rembrandt | Botticelli | Klimt
Which artist cut off part of his own ear? | Vincent van Gogh | Paul Gauguin | Claude Monet | Edvard Munch
Who wrote One Hundred Years of Solitude? | Gabriel García Márquez | Jorge Luis Borges | Isabel Allende | Pablo Neruda
Who wrote Crime and Punishment? | Dostoevsky | Tolstoy | Chekhov | Gogol
Who wrote Dracula? | Bram Stoker | Mary Shelley | Oscar Wilde | H. P. Lovecraft
Which novel begins with a man waking up as a giant insect? | The Metamorphosis | The Trial | The Stranger | The Fly
What is the name of Don Quixote's horse? | Rocinante | Bucephalus | Babieca | Dapple
In which novel does Big Brother watch everybody? | 1984 | Brave New World | Fahrenheit 451 | Animal Farm
Who was the first Roman emperor? | Augustus | Julius Caesar | Nero | Tiberius
Which war lasted from 1337 to 1453? | Hundred Years' War | Thirty Years' War | Wars of the Roses | Seven Years' War
In which year did the French Revolution begin? | 1789 | 1776 | 1804 | 1815
In which year was the first Magna Carta sealed? | 1215 | 1066 | 1415 | 1492
Which battle in 1815 ended Napoleon's rule? | Waterloo | Trafalgar | Austerlitz | Leipzig
Which empire did Genghis Khan found? | Mongol | Ottoman | Persian | Mughal
What was the Turkish city of Istanbul called before Constantinople? | Byzantium | Ephesus | Troy | Antioch
Which wonder of the ancient world still stands? | Great Pyramid | Colossus of Rhodes | Hanging Gardens | Lighthouse of Alexandria
Which stone helped people to read Egyptian hieroglyphs? | Rosetta Stone | Blarney Stone | Philosopher's Stone | Stone of Scone
In Norse mythology, what is the name of Thor's hammer? | Mjölnir | Gungnir | Excalibur | Sleipnir
In Norse mythology, how many legs does Odin's horse have? | 8 | 6 | 4 | 12
In Greek mythology, who flew too close to the Sun? | Icarus | Daedalus | Perseus | Orpheus
Who guards the gates of the Greek underworld? | Cerberus | Hydra | Chimera | Pegasus
Which river must the dead cross in Greek myths, with a boatman? | Styx | Nile | Lethe Falls | Tigris
How many faces does an icosahedron have? | 20 | 12 | 8 | 24
What is the sum of the angles of a pentagon, in degrees? | 540 | 360 | 450 | 720
What is 13 squared? | 169 | 159 | 196 | 144
What is 2 to the power of 10? | 1024 | 1000 | 512 | 2048
What is the only even prime number? | 2 | 4 | 0 | 6
What is the Roman numeral for 500? | D | C | M | L
What is a number with one hundred zeros called? | Googol | Centillion | Gigaplex | Zillion
What does an ampere measure? | Electric current | Voltage | Resistance | Loudness
What is the SI unit of force? | Newton | Joule | Watt | Pascal
At what temperature are Celsius and Fahrenheit the same? | -40 | 0 | -32 | -100
What is the most expensive spice by weight? | Saffron | Vanilla | Cardamom | Nutmeg
Which country does Gouda cheese come from? | Netherlands | Switzerland | Denmark | Austria
Which fish is used to make traditional Worcestershire sauce? | Anchovy | Cod | Mackerel | Herring
What is the Japanese dish of sliced raw fish without rice called? | Sashimi | Nigiri | Tempura | Teriyaki
Which fruit is the main ingredient of the spread membrillo? | Quince | Fig | Plum | Apricot
Botanically, which of these is a berry? | Banana | Strawberry | Raspberry | Cherry
How many symphonies did Beethoven complete? | 9 | 5 | 12 | 41
Who composed The Ride of the Valkyries? | Wagner | Verdi | Mahler | Strauss
Which instrument did Louis Armstrong play? | Trumpet | Saxophone | Clarinet | Double bass
Which instrument is usually the highest in a string quartet? | Violin | Viola | Cello | Flute
Which film won the first Oscar for Best Picture? | Wings | Sunrise | The Jazz Singer | Metropolis
Who directed the film Psycho? | Alfred Hitchcock | Stanley Kubrick | Orson Welles | Billy Wilder
What is the name of the hotel in The Shining? | Overlook Hotel | Bates Motel | Grand Budapest | Hotel California
What is the name of the computer in 2001: A Space Odyssey? | HAL 9000 | Skynet | Mother | Deep Thought
In The Hitchhiker's Guide to the Galaxy, what is the ultimate answer? | 42 | 7 | 101 | Tea
Which country won the first football World Cup, in 1930? | Uruguay | Argentina | Brazil | Italy
In golf, what is two strokes under par called? | Eagle | Birdie | Albatross | Bogey
Which sport is played at Lord's in London? | Cricket | Tennis | Rugby | Polo
In which city were the first modern Olympics held, in 1896? | Athens | Paris | London | Rome
How many points is the black ball worth in snooker? | 7 | 5 | 8 | 10
Who invented the World Wide Web? | Tim Berners-Lee | Bill Gates | Steve Jobs | Vint Cerf
Which programming language is named after a comedy group? | Python | Java | Ruby | Pascal
What is the study of fungi called? | Mycology | Botany | Virology | Algology
What does an entomologist study? | Insects | Words | Fish | Bones
What do you call the fear of the number 13? | Triskaidekaphobia | Arithmophobia | Paraskevophilia | Tredecaphilia
What is the dot over a letter "i" called? | Tittle | Jot | Serif | Umlaut
Which language has given us the words "robot" and "pistol"? | Czech | Russian | German | Polish
Which metal is the best conductor of electricity? | Silver | Copper | Gold | Aluminium
What is the main gas in the Sun? | Hydrogen | Helium | Oxygen | Methane
Which layer of the atmosphere contains the ozone layer? | Stratosphere | Troposphere | Mesosphere | Thermosphere
What are the wind-driven seasonal rains of South Asia called? | Monsoon | Sirocco | Mistral | Typhoon
Which is the longest river in Europe? | Volga | Danube | Rhine | Dnieper
Which Swiss city is home to the headquarters of the Red Cross? | Geneva | Zurich | Basel | Lausanne
`),
};
