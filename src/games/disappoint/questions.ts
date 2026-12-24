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

/** From things that everybody knows to things that nobody needs. None of them is also in Monster Trivia. */
export const LEVELS: Question[][] = [
  read(`
How many legs does a dog have? | 4 | 2 | 6 | 8
What does a cow say? | Moo | Oink | Quack | Baa
What do you wear on your feet? | Shoes | Gloves | A hat | A scarf
What do you use to cut paper? | Scissors | A spoon | A sponge | A pillow
Which of these is a fruit? | Pear | Carrot | Cheese | Bread
How many fingers are there on one hand, with the thumb? | 5 | 4 | 6 | 10
What falls from the sky when it rains? | Water | Sand | Milk | Sugar
What do you open with a key? | A lock | A banana | A book | An egg
What colour is grass usually? | Green | Purple | Blue | Pink
What do hens lay? | Eggs | Apples | Bricks | Stones
What is the opposite of hot? | Cold | Tall | Loud | Heavy
What do you do with a book? | Read it | Drink it | Boil it | Plant it
Where do fish live? | In water | In trees | In the clouds | In ovens
How many eyes do most people have? | 2 | 1 | 3 | 4
What do you use to brush your teeth? | A toothbrush | A broom | A fork | A comb
Which of these can fly? | An eagle | A horse | A cow | A snail
What is the opposite of day? | Night | Lunch | Week | Summer
Which animal says "meow"? | Cat | Duck | Sheep | Frog
What do you put on a letter before you post it? | A stamp | Butter | A sock | A candle
What do you sleep in? | A bed | A fridge | A bucket | A cupboard
What do you use an umbrella for? | Rain | Homework | Cooking | Sleeping
What melts in the sun? | A snowman | A brick | A spoon | A window
How many wheels does a normal car have? | 4 | 2 | 3 | 7
Which meal do you eat in the morning? | Breakfast | Dinner | Supper | Dessert
What do you blow out on a birthday cake? | Candles | Balloons | Light bulbs | Trumpets
What is the first letter of the alphabet? | A | Z | M | E
What do you find on a clock? | Hands | Feet | Ears | Knees
Which animal has a mane and says "neigh"? | Horse | Pig | Goat | Rabbit
Where do you keep ice cream? | In the freezer | In the oven | In your pocket | Under the bed
What is a young cow called? | Calf | Piglet | Kid | Foal
What do you call the brother of your mother? | Uncle | Cousin | Grandfather | Nephew
What comes after Monday? | Tuesday | Friday | Sunday | Thursday
Which of these is a vegetable? | Cabbage | Strawberry | Honey | Yoghurt
What do you use to write on a blackboard? | Chalk | Soap | Cheese | Lipstick
What do rabbits have that is very long? | Ears | Horns | Wings | Beaks
Which of these do you wear on your head? | A helmet | A sandal | A belt | A sock
What does a baker make? | Bread | Shoes | Tables | Windows
Which colour do traffic lights show when you must stop? | Red | Green | Blue | White
How many sides does a square have? | 4 | 3 | 5 | 8
What do you need to play tennis? | A racket | A saddle | A ladder | A frying pan
Which of these is used to dig a hole? | A spade | A sponge | A feather | A pillow
What does a lamp give? | Light | Milk | Advice | Water
Who flies a plane? | A pilot | A baker | A dentist | A librarian
What does an elephant have at the other end of its trunk? | A tail | A wheel | A second trunk | A door
What does a snail carry on its back? | A shell | A rucksack | A baby | A leaf
Which animal has pink skin and a curly tail? | Pig | Horse | Goose | Wolf
What do you use to dry yourself after a bath? | A towel | A net | Sandpaper | A map
In which room do you usually cook? | The kitchen | The bathroom | The attic | The garage
What do you call frozen rain that is white and soft? | Snow | Fog | Dust | Foam
What do trees lose in autumn? | Leaves | Roots | Shoes | Feathers
Which of these keeps your hands warm? | Gloves | Glasses | Boots | Braces
What does a spider make? | A web | A nest of twigs | Honey | Wool
How many ears does a cat have? | 2 | 1 | 4 | 3
What do you hear after lightning? | Thunder | A doorbell | Applause | A trumpet
What do you call a doctor for teeth? | Dentist | Vet | Optician | Plumber
Which one is the biggest? | A whale | A cat | An ant | A sheep
Which animal hops? | Rabbit | Snake | Cow | Worm
What do you put between two slices of bread? | A filling | A pillow | A letter | A button
What do sheep give us for jumpers? | Wool | Cotton | Silk | Plastic
What do you do at a red traffic light? | Stop | Speed up | Sing | Get out
What do you call the place where you borrow books? | Library | Bakery | Garage | Pharmacy
Which of these is hot? | Fire | Ice | Snow | A fridge
How many days are there in a weekend? | 2 | 3 | 5 | 1
What do you use to tell the time? | A watch | A ruler | A scale | A map
`),
  read(`
How many months have 31 days? | 7 | 5 | 6 | 12
What is a baby horse called? | Foal | Cub | Calf | Lamb
Which gas do we need to breathe? | Oxygen | Helium | Neon | Chlorine
What is the capital of France? | Paris | Lyon | Marseille | Nice
How many centimetres are there in a metre? | 100 | 10 | 1000 | 60
Which is the largest land animal? | African elephant | Hippo | Polar bear | Giraffe
What is the capital of Italy? | Rome | Milan | Venice | Naples
What do you call a baby goat? | Kid | Pup | Foal | Chick
What is 9 times 9? | 81 | 72 | 99 | 90
Which month has the fewest days? | February | April | June | November
Which tool do you use to hit a nail? | Hammer | Saw | Spanner | Ruler
On which continent is Egypt? | Africa | Asia | Europe | South America
Which animal is Bambi? | Deer | Rabbit | Fox | Squirrel
What do bees collect from flowers? | Nectar | Seeds | Petals | Dew
How many players are there in a chess game? | 2 | 1 | 4 | 6
How many legs does an insect have? | 6 | 8 | 4 | 10
What is the name of Peter Pan's fairy? | Tinker Bell | Wendy | Ariel | Belle
What sweet house do Hansel and Gretel find? | Gingerbread house | Jelly castle | Chocolate tower | Ice cream shop
Who stole from the rich and gave to the poor? | Robin Hood | King Arthur | Captain Hook | Sherlock Holmes
What do you call a scientist who studies the stars? | Astronomer | Geologist | Chemist | Botanist
What does a carnivore eat? | Meat | Only leaves | Only fruit | Stones
What is a dried plum called? | Prune | Raisin | Date | Fig
Which is the nearest star to the Earth? | The Sun | Sirius | The North Star | Betelgeuse
Which big cat carries its prey up into trees? | Leopard | Tiger | Lion | Cheetah
What is the main ingredient of an omelette? | Eggs | Flour | Rice | Potatoes
What does a barometer measure? | Air pressure | Speed | Weight | Sound
What do you call a shape with five sides? | Pentagon | Hexagon | Octagon | Triangle
Which language do people speak in Austria? | German | Austrian | French | Dutch
What is the capital of Germany? | Berlin | Munich | Hamburg | Frankfurt
In which country do you find the city of Barcelona? | Spain | Portugal | Italy | Mexico
Which country is famous for kangaroos? | Australia | Austria | India | Chile
What is the capital of Japan? | Tokyo | Kyoto | Osaka | Seoul
How many letters are there in the English alphabet? | 26 | 24 | 28 | 30
Which instrument do you hit with sticks? | Drum | Flute | Harp | Violin
What do you call the frozen area around the South Pole? | Antarctica | The Arctic | Greenland | Siberia
Which bird is a symbol of peace? | Dove | Crow | Vulture | Magpie
What is a male chicken called? | Rooster | Gander | Drake | Ram
Which joint is in the middle of your leg? | Knee | Elbow | Wrist | Shoulder
What does "SOS" ask for? | Help | Food | Silence | Directions
What do you call a person who writes poems? | Poet | Painter | Sculptor | Tailor
Which fruit has its seeds on the outside? | Strawberry | Apple | Melon | Orange
How many years are there in a century? | 100 | 10 | 50 | 1000
Which game has a king, a queen and pawns? | Chess | Ludo | Dominoes | Bingo
What do you call an animal that is active at night? | Nocturnal | Extinct | Domestic | Aquatic
What do you get when you mix red and yellow? | Orange | Purple | Green | Brown
Which sea creature has a bell-shaped body and stings? | Jellyfish | Seahorse | Dolphin | Crab
How many wings does a bee have? | 4 | 2 | 6 | 8
What does a cobbler repair? | Shoes | Roofs | Watches | Cars
What is the thick layer of fat of a whale called? | Blubber | Butter | Lard | Bark
Which wild animal looks like a horse with a hump? | Camel | Zebra | Donkey | Moose
Who lives at 221B Baker Street in the stories? | Sherlock Holmes | James Bond | Mary Poppins | Paddington Bear
What did Aladdin find a genie in? | A lamp | A bottle of milk | A boot | A clock
Which number is written with two circles on top of each other? | 8 | 3 | 6 | 9
What do we call a book of maps? | Atlas | Diary | Novel | Dictionary
What do you call the lines on a map from pole to pole? | Meridians | Borders | Tropics | Equators
Which part of the eye is black and lets in light? | Pupil | Iris | Eyelid | Lash
What is a group of lions called? | A pride | A flock | A swarm | A litter
What is a female pig called? | Sow | Mare | Ewe | Hen
What do we call a town without people? | Ghost town | Capital | Suburb | Harbour
How many quarters make a whole? | 4 | 2 | 3 | 8
Which vehicle travels under water? | Submarine | Tram | Glider | Tractor
What do you call a baby kangaroo? | Joey | Cub | Kit | Pup
What do you call the hot middle of the day? | Noon | Dawn | Dusk | Midnight
Which nut do squirrels famously bury in autumn, from the oak tree? | Acorn | Coconut | Cashew | Peanut
`),
  read(`
What is the capital of Portugal? | Lisbon | Porto | Faro | Braga
What is the capital of Greece? | Athens | Sparta | Corfu | Corinth
Which is the smallest planet in the Solar System? | Mercury | Mars | Venus | Neptune
What is the chemical formula of water? | H2O | CO2 | O2 | NaCl
How many teeth does an adult normally have, with wisdom teeth? | 32 | 28 | 36 | 24
Which river flows through Egypt? | Nile | Congo | Niger | Danube
Who wrote "To be, or not to be"? | Shakespeare | Charles Dickens | Jane Austen | Oscar Wilde
Which metal rusts? | Iron | Gold | Silver | Aluminium
What is the currency of the United Kingdom? | Pound | Euro | Dollar | Krone
In which country was pizza Margherita invented? | Italy | Greece | Spain | France
Which is the longest wall in the world? | Great Wall of China | Hadrian's Wall | Berlin Wall | Western Wall
Which is the largest continent? | Asia | Africa | Europe | Antarctica
What is the freezing point of water in Fahrenheit? | 32 | 0 | 100 | 212
Which animal is the symbol of the World Wide Fund for Nature? | Giant panda | Tiger | Elephant | Whale
Who won the Trojan War with a wooden horse? | The Greeks | The Romans | The Vikings | The Persians
What is the largest cat in the world? | Tiger | Lion | Jaguar | Puma
Which bird is famous for copying human speech? | Parrot | Sparrow | Heron | Pigeon
What is the capital of Norway? | Oslo | Bergen | Stockholm | Helsinki
What is the capital of Poland? | Warsaw | Krakow | Gdansk | Prague
Which country has a red circle on a white flag? | Japan | China | Switzerland | Denmark
Which country has a white cross on a square red flag? | Switzerland | Denmark | Austria | England
Which instrument has pedals and 47 strings? | Harp | Guitar | Cello | Banjo
How many players does a basketball team have on court? | 5 | 6 | 7 | 11
What is the main ingredient of traditional Japanese miso? | Soya beans | Rice noodles | Fish | Potatoes
Which part of a plant makes most of its food? | Leaves | Roots | Flowers | Bark
What do you call a young eagle? | Eaglet | Duckling | Gosling | Squab
Who invented the telephone that was patented in 1876? | Alexander Graham Bell | Thomas Edison | Nikola Tesla | Guglielmo Marconi
Which country gave us the word "kindergarten"? | Germany | Sweden | France | Italy
In which country would you find the Taj Mahal? | India | Iran | Pakistan | Thailand
In which country would you find Stonehenge? | England | Ireland | France | Norway
In which country is the city of Marrakesh? | Morocco | Tunisia | Egypt | Turkey
Which mountains lie between France and Spain? | Pyrenees | Alps | Andes | Carpathians
What do you call a triangle with three equal sides? | Equilateral | Scalene | Obtuse | Right-angled
What is a quarter of 100? | 25 | 20 | 40 | 15
What is the first book of the Bible? | Genesis | Exodus | Matthew | Psalms
Who was the Greek king of the gods? | Zeus | Hades | Apollo | Hermes
Which god had wings on his sandals? | Hermes | Ares | Dionysus | Hephaestus
What are the people of Finland called? | Finns | Danes | Finnics | Fins
Which tree do dates grow on? | Palm | Oak | Pine | Olive
Which big bird from Australia cannot fly? | Emu | Kookaburra | Black swan | Cockatoo
What do we call animals without a backbone? | Invertebrates | Mammals | Reptiles | Amphibians
What is the hard white material of elephant tusks? | Ivory | Marble | Pearl | Coral
Where in the body are the biceps? | Upper arm | Leg | Neck | Foot
What do we call the force that pulls things to the ground? | Gravity | Magnetism | Friction | Electricity
Which vegetable makes people cry when they cut it? | Onion | Cucumber | Pea | Lettuce
Which of these composers wrote The Magic Flute? | Mozart | Bach | Chopin | Verdi
Who composed Swan Lake? | Tchaikovsky | Mozart | Handel | Ravel
Which ocean lies between Europe and America? | Atlantic | Indian | Southern | Pacific
Which country is the home of the tango? | Argentina | Cuba | Spain | Portugal
Which country is the home of sushi? | Japan | Korea | Vietnam | Thailand
What is the great bell of the clock tower in London called? | Big Ben | Old Tom | Little John | Great Paul
In which sport do you use a shuttlecock? | Badminton | Squash | Hockey | Croquet
In which sport do you wear a white suit and fight with a foil? | Fencing | Judo | Boxing | Archery
What is a word with the opposite meaning called? | Antonym | Synonym | Acronym | Homonym
How many lines does a limerick have? | 5 | 3 | 8 | 14
What do you call molten rock while it is still under the ground? | Magma | Granite | Basalt | Ash
Which animal is a cross between a horse and a donkey? | Mule | Zebra | Alpaca | Antelope
What is the largest internal organ of the human body? | Liver | Heart | Kidney | Stomach
Which season is it in Australia in January? | Summer | Winter | Spring | Autumn
What do you call a sound that bounces back to you? | Echo | Opera | Siren | Bass
Which country's people eat haggis on Burns Night? | Scotland | Wales | Iceland | Ireland
What colour is the "black box" of a plane? | Orange | Black | White | Blue
Which sea creature has five arms and no brain? | Starfish | Squid | Lobster | Seahorse
How many cards are there in a normal pack, without jokers? | 52 | 48 | 54 | 50
`),
  read(`
What is the capital of Brazil? | Brasília | Rio de Janeiro | São Paulo | Salvador
What is the capital of Hungary? | Budapest | Bucharest | Vienna | Belgrade
What is the capital of Romania? | Bucharest | Budapest | Sofia | Cluj
What is the capital of Iceland? | Reykjavik | Nuuk | Oslo | Tromsø
In which country is the Geiranger fjord? | Norway | Iceland | Finland | Scotland
What is the chemical symbol for silver? | Ag | Si | Sv | Au
What is the chemical symbol for iron? | Fe | Ir | In | Fr
What is table salt made of, chemically? | Sodium and chlorine | Iron and oxygen | Carbon and helium | Zinc and sulphur
Which scientist discovered penicillin? | Alexander Fleming | Louis Pasteur | Isaac Newton | Robert Koch
Who was the first person in space? | Yuri Gagarin | Neil Armstrong | John Glenn | Alan Shepard
Who won Nobel Prizes in both physics and chemistry? | Marie Curie | Albert Einstein | Niels Bohr | Max Planck
Who wrote The Old Man and the Sea? | Ernest Hemingway | Herman Melville | Mark Twain | John Steinbeck
Who wrote Moby-Dick? | Herman Melville | Jack London | Jules Verne | Joseph Conrad
Who wrote Pride and Prejudice? | Jane Austen | Charlotte Brontë | Emily Brontë | George Eliot
Who wrote Twenty Thousand Leagues Under the Sea? | Jules Verne | H. G. Wells | Victor Hugo | Alexandre Dumas
Who wrote Oliver Twist? | Charles Dickens | Thomas Hardy | Rudyard Kipling | Lewis Carroll
Who painted The Starry Night? | Vincent van Gogh | Claude Monet | Paul Cézanne | Edvard Munch
Who painted The Scream? | Edvard Munch | Pablo Picasso | Gustav Klimt | Henri Matisse
Who painted the ceiling of the Sistine Chapel? | Michelangelo | Raphael | Leonardo da Vinci | Botticelli
Which painter is famous for water lilies? | Claude Monet | Edgar Degas | Joan Miró | Francisco Goya
What is the longest river in South America? | Amazon | Orinoco | Paraná | Magdalena
Which mountain range contains Machu Picchu? | Andes | Rocky Mountains | Alps | Himalayas
What is the largest island in the world? | Greenland | Madagascar | Borneo | Iceland
Which strait separates Spain and Morocco? | Gibraltar | Bering | Bosphorus | Dover
Which canal joins the Atlantic and the Pacific? | Panama Canal | Suez Canal | Kiel Canal | Corinth Canal
Which country gave us the word "geyser"? | Iceland | New Zealand | Chile | Japan
What is the currency of Switzerland? | Franc | Euro | Mark | Crown
What is the currency of India? | Rupee | Yuan | Rial | Baht
Which language is spoken in most of Argentina? | Spanish | Portuguese | Italian | English
How many sides does a dodecagon have? | 12 | 10 | 20 | 14
What is 12 times 12? | 144 | 124 | 132 | 156
What is the Roman numeral for 100? | C | M | L | D
How many degrees are there in a full circle? | 360 | 180 | 90 | 400
What is the study of living things called? | Biology | Geology | Physics | Astronomy
What do you call the change of a caterpillar into a butterfly? | Metamorphosis | Migration | Hibernation | Evolution
Which vitamin is found in large amounts in oranges? | Vitamin C | Vitamin K | Vitamin D | Vitamin B12
Which part of the body does hepatitis affect? | Liver | Lungs | Skin | Ears
What is the name of the large artery that leaves the heart? | Aorta | Jugular | Femoral | Carotid
What is the thin skin between the ear canal and the middle ear? | Eardrum | Cochlea | Retina | Anvil
How many chambers does the human heart have? | 4 | 2 | 3 | 5
Which animals are whales most closely related to? | Hippos | Sharks | Seals | Elephants
Which is the only bird with nostrils at the tip of its beak? | Kiwi | Puffin | Toucan | Pelican
What do you call a group of geese on the ground? | A gaggle | A herd | A pack | A pod
What is the fear of closed spaces called? | Claustrophobia | Agoraphobia | Acrophobia | Hydrophobia
Which planet is named after the Roman goddess of love? | Venus | Mars | Saturn | Neptune
Who led the Soviet Union during the Second World War? | Joseph Stalin | Vladimir Lenin | Nikita Khrushchev | Leon Trotsky
Which British queen ruled from 1837 to 1901? | Victoria | Elizabeth I | Anne | Mary I
Which French heroine was burned in Rouen in 1431? | Joan of Arc | Marie Antoinette | Catherine de' Medici | Edith Piaf
Which wall did the Romans build across the north of England? | Hadrian's Wall | Offa's Dyke | Trajan's Wall | Caesar's Wall
Who was the last queen of ancient Egypt? | Cleopatra | Nefertiti | Hatshepsut | Isis
What was the name of Alexander the Great's father? | Philip | Darius | Leonidas | Pericles
What is the name of the dog in The Wizard of Oz? | Toto | Rex | Lassie | Pluto
In Lord of the Flies, what crashes on the island? | A plane | A ship | A balloon | A train
What do you call the last performance piece after applause? | Encore | Overture | Prelude | Intermission
Which woodwind instrument gives the orchestra its tuning note? | Oboe | Flute | Clarinet | Saxophone
What does the musical term "forte" mean? | Loud | Slow | Fast | Soft
In which sport is there a "scrum"? | Rugby | Cricket | Baseball | Polo
Over how many holes is a standard round of golf played? | 18 | 9 | 12 | 21
Which Italian city is famous for its leaning tower? | Pisa | Siena | Verona | Naples
Which Italian city has gondolas? | Venice | Turin | Genoa | Florence
Which country invented paper? | China | Egypt | Greece | India
What is ratatouille made from? | Vegetables | Fish | Beef | Eggs
What is the main ingredient of traditional borscht? | Beetroot | Cabbage | Mushrooms | Lentils
Which cheese is traditionally used in tiramisu? | Mascarpone | Mozzarella | Parmesan | Ricotta salata
`),
  read(`
What is the capital of Mongolia? | Ulaanbaatar | Bishkek | Tashkent | Lhasa
What is the capital of Slovenia? | Ljubljana | Zagreb | Bratislava | Skopje
What is the capital of Bhutan? | Thimphu | Kathmandu | Dhaka | Vientiane
What is the capital of Burkina Faso? | Ouagadougou | Bamako | Niamey | Accra
What is the capital of Uruguay? | Montevideo | Asunción | Sucre | Quito
What is the chemical symbol for lead? | Pb | Ld | Le | Pl
What is the chemical symbol for sodium? | Na | So | Sd | Sn
What is the chemical symbol for tin? | Sn | Ti | Tn | Tm
Which element has the atomic number 6? | Carbon | Oxygen | Nitrogen | Lithium
Which element is named after the Greek word for the Sun? | Helium | Neon | Selenium | Argon
Which acid is found in the human stomach? | Hydrochloric acid | Sulphuric acid | Nitric acid | Citric acid
What does a hygrometer measure? | Humidity | Wind speed | Altitude | Magnetism
What does an anemometer measure? | Wind speed | Rainfall | Humidity | Depth
What does an ohm measure? | Electrical resistance | Pressure | Brightness | Energy
What is absolute zero, in Celsius? | About -273 | About -100 | About -459 | About -40
What is the smallest prime number with two digits? | 11 | 10 | 13 | 17
What is the sum of all numbers from 1 to 100? | 5050 | 5000 | 1000 | 10100
How many edges does a cube have? | 12 | 6 | 8 | 10
What is the Roman numeral MCM? | 1900 | 2100 | 1100 | 1600
Who formulated the laws of planetary motion? | Johannes Kepler | Nicolaus Copernicus | Tycho Brahe | Edmond Halley
Who published a periodic table of the elements in 1869? | Dmitri Mendeleev | Antoine Lavoisier | John Dalton | Ernest Rutherford
Who wrote The Name of the Rose? | Umberto Eco | Italo Calvino | Primo Levi | Dante
Who wrote The Trial? | Franz Kafka | Thomas Mann | Hermann Hesse | Bertolt Brecht
Who wrote Madame Bovary? | Gustave Flaubert | Émile Zola | Honoré de Balzac | Marcel Proust
Who wrote War and Peace? | Leo Tolstoy | Anton Chekhov | Nikolai Gogol | Ivan Turgenev
Who wrote The Divine Comedy? | Dante | Boccaccio | Petrarch | Virgil
Who wrote the play Waiting for Godot? | Samuel Beckett | Harold Pinter | Henrik Ibsen | Eugène Ionesco
Who wrote the play A Doll's House? | Henrik Ibsen | August Strindberg | Anton Chekhov | George Bernard Shaw
Who painted The Garden of Earthly Delights? | Hieronymus Bosch | Pieter Bruegel | Albrecht Dürer | El Greco
Who painted Guernica? | Pablo Picasso | Salvador Dalí | Joan Miró | Francisco Goya
Who painted Las Meninas? | Diego Velázquez | Titian | Caravaggio | El Greco
Who sculpted The Thinker? | Auguste Rodin | Donatello | Bernini | Henry Moore
Which composer wrote the Brandenburg Concertos? | Bach | Handel | Haydn | Telemann
Who composed the opera Carmen? | Georges Bizet | Puccini | Rossini | Debussy
Who composed The Rite of Spring? | Igor Stravinsky | Sergei Prokofiev | Maurice Ravel | Gustav Mahler
How many movements does a classical symphony usually have? | 4 | 2 | 6 | 10
In which year did Constantinople fall to the Ottomans? | 1453 | 1066 | 1492 | 1571
In which year was the Battle of Hastings? | 1066 | 1215 | 1314 | 987
In which year did the First World War begin? | 1914 | 1905 | 1918 | 1898
Who was the wife of Louis XVI? | Marie Antoinette | Anne of Austria | Josephine | Eleanor of Aquitaine
Which treaty ended the First World War with Germany in 1919? | Versailles | Westphalia | Utrecht | Tordesillas
Which Carthaginian general crossed the Alps with elephants? | Hannibal | Spartacus | Scipio | Xerxes
Which English king had six wives? | Henry VIII | Richard III | Charles I | George III
In Greek myths, what did Pandora open? | A jar or box | A door to Hades | A letter | A bottle of wine
In Greek myths, who had to push a rock up a hill for ever? | Sisyphus | Tantalus | Atlas | Prometheus
In Greek myths, who stole fire from the gods? | Prometheus | Perseus | Orpheus | Achilles
Who killed Medusa? | Perseus | Theseus | Heracles | Jason
What is the name of the Norse end of the world? | Ragnarok | Valhalla | Asgard | Yggdrasil
Which Egyptian god had the head of a jackal? | Anubis | Horus | Ra | Thoth
Which is the deepest ocean trench in the world? | Mariana Trench | Java Trench | Puerto Rico Trench | Tonga Trench
Which country is completely surrounded by South Africa? | Lesotho | Eswatini | Botswana | Malawi
Which is the largest lake in Africa? | Lake Victoria | Lake Chad | Lake Malawi | Lake Volta
Which river flows through Vienna, Bratislava, Budapest and Belgrade? | Danube | Rhine | Elbe | Vistula
Which sea lies between Italy and Croatia? | Adriatic | Aegean | Black Sea | Baltic
What is the hardest substance in the human body? | Tooth enamel | Bone | Nail | Cartilage
Where in the body is the smallest muscle? | The ear | The eye | The nose | The little toe
What is the medical name for the collarbone? | Clavicle | Scapula | Sternum | Femur
What is the medical name for the shoulder blade? | Scapula | Clavicle | Tibia | Ulna
What is a female fox called? | Vixen | Doe | Sow | Jenny
What is the nest of an eagle called? | Eyrie | Drey | Sett | Holt
What is the home of a badger called? | Sett | Drey | Holt | Form
What is the home of a squirrel called? | Drey | Sett | Lodge | Eyrie
What does an ornithologist study? | Birds | Bones | Teeth | Dreams
What does a philatelist collect? | Stamps | Coins | Butterflies | Matchboxes
What does a numismatist collect? | Coins | Stamps | Bottles | Shells
Which knotted bread is dipped in lye before it is baked? | Pretzel | Bagel | Croissant | Brioche
Which grain is traditional Japanese sake made from? | Rice | Barley | Wheat | Millet
Which spirit is made from the blue agave plant? | Tequila | Rum | Gin | Vodka
What is the line in a poem that is repeated after each verse called? | Refrain | Sonnet | Stanza | Couplet
How many lines does a sonnet have? | 14 | 12 | 10 | 16
What do you call a sentence like "This sentence is a lie"? | Paradox | Metaphor | Hyperbole | Euphemism
`),
];
