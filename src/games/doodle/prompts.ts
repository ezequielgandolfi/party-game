export interface Prompt {
  id: string;
  truth: string;
  decoys: string[];
}

// what to draw | titles that Norbert would invent for the same drawing
const RAW = `
a shark at the dentist | fish with toothache / jaws gets a checkup / angry dolphin / open wide please
a cow on a trampoline | flying steak / cow falling from a plane / moon landing / farm yoga
a penguin in the desert | lost waiter / very hot bird / wrong holiday / bird looking for ice
a snail in a race car | fast slug / tiny driver / speedy shell / snail taxi
a giraffe in a lift | long neck problems / horse in a box / stuck between floors / giraffe in prison
a vampire eating spaghetti | dracula on a diet / messy dinner / blood noodles / count pasta
a robot in love | broken toaster / metal valentine / robot with a fever / heart machine
a dog driving a bus | school trip / good boy taxi / dog stealing a van / next stop the park
an octopus playing drums | eight arm band / squid concert / busy cook / very loud sushi
a snowman on the beach | bad holiday / melting friend / sandman / last day of winter
a dragon with a cold | sneezing fire / lizard needs soup / hot nose / dinosaur flu
a cat in a business meeting | the big boss / cat interview / office pet / fish sales report
a pirate afraid of water | crying captain / wet beard / sailor on a chair / lost at sea
an elephant on a bicycle | circus accident / flat tyre soon / heavy traffic / trunk on wheels
a ghost doing laundry | wet sheets / haunted washing / clean spirit / bed sheet with eyes
a banana slipping on a person | fruit revenge / yellow accident / angry banana / fruit karate
a knight stuck in a toilet | royal flush / metal plumber / sir smelly / armour cleaning day
a sheep getting a haircut | cloud barber / wool salon / bald goat / bad hair day
a bear at a tea party | polite animal / honey please / teddy bears lunch / hungry guest
a fish riding a horse | cowboy dinner / wet jockey / seahorse family / fast sushi
a tree with stage fright | shy leaves / nervous plant / school play / autumn panic
a pig with wings | flying bacon / angel animal / pink bird / never say never
a dinosaur brushing its teeth | tiny arms problem / minty monster / clean lizard / bedtime for rex
a wizard ordering pizza | magic delivery / hungry merlin / cheese spell / extra mushrooms please
a chicken crossing the road | why did it / traffic bird / lost dinner / feathers and cars
a frog wearing a crown | prince charming / king ribbit / kiss me / royal pond
a monkey stealing a phone | banana call / selfie thief / monkey business / wrong number
a cactus that wants a hug | lonely plant / ouch / spiky friend / free balloons
an astronaut walking a dog | moon walkies / space pet / no trees here / floating poodle
a mermaid in a bathtub | small ocean / fishy shower / half a holiday / bubble tail
a whale in a swimming pool | big splash / no space left / pool closed / fat dolphin
a zombie at the gym | dead lift / slow runner / losing an arm / fitness monster
a spider knitting a sweater | eight sleeves / web designer / granny legs / warm insect
a kangaroo with a backpack | too many pockets / hopping to school / tourist from australia / jumping postman
a cloud raining frogs | strange weather / green umbrella day / falling lunch / pond in the sky
a potato lifting weights | strong chips / gym vegetable / mashed later / couch potato no more
a chef chasing a lobster | dinner escapes / angry crab / red runner / fresh food
a baby driving a tank | nap time war / milk soldier / tiny general / big toy
a camel eating ice cream | cold hump / desert dessert / thirsty horse / melting snack
an owl with glasses | wise bird / night reader / professor feather / blind chicken
a unicorn in a traffic jam | magic delay / horse with a horn / late for the rainbow / honk honk
a mouse scaring a lion | tiny roar / big coward / cat and dinner / brave cheese eater
a king on a skateboard | royal tricks / his radical highness / crown and wheels / castle ramp
a sandwich running away | fast food / lunch escape / bread marathon / not hungry
a moose playing the piano | antler music / christmas concert / big deer song / hoof notes
a crocodile at the hairdresser | bald customer / green haircut / handbag waiting / snap and trim
a bee with a broken wing | sad buzz / honey hospital / insect on crutches / flight cancelled
a turtle winning a race | slow champion / shell on fire / the rabbit is asleep / gold medal rock
a witch with a vacuum cleaner | modern broom / clean flight / magic housework / cat hair problem
a volcano with hiccups | angry mountain / burping hill / hot drink / small explosion
a horse taking a selfie | long face / photo finish / stable influencer / hoof on the button
a bird afraid of heights | nervous pigeon / stuck in the nest / flying is scary / walking south
a superhero stuck in a tree | cat rescue gone wrong / cape problem / captain branch / help me please
an ant carrying a piano | strong insect / heavy music / moving day / small muscles
a skeleton drinking milk | strong bones / thin guest / leaking juice / dead thirsty
a goat eating a suitcase | airport animal / lost luggage / travel snack / hungry holiday
a mummy out of toilet paper | wrapping emergency / egyptian problem / half a costume / bathroom horror
a lion with curly hair | bad perm / king of the salon / fancy cat / mane event
a duck in a rain coat | wet weather bird / yellow on yellow / pointless clothes / puddle inspector
a caveman with a computer | first email / rock and mouse / slow internet / fire dot com
a hippo doing ballet | graceful giant / heavy swan / pink skirt / floor repair needed
a flamingo on one ski | pink winter / snow bird / balance expert / broken leg soon
a raccoon in a fancy restaurant | bin menu / thief at dinner / one garbage please / masked guest
an alien buying shoes | six feet / space sale / wrong planet size / green customer
a bat hanging from a washing line | upside down laundry / drying off / sleeping sock / black shirt
a fox stealing a chicken burger | fast food thief / clever lunch / orange robber / no cooking needed
a clown stuck in a small door | big shoes / nose first / funny jam / circus exit
a panda painting a wall | black and white artist / bamboo colours / messy bear / decorator from china
a koala drinking coffee | finally awake / morning bear / eucalyptus latte / wide eyes
a rabbit pulling a man out of a hat | magic revenge / wrong trick / long ears big show / human surprise
a sloth on a motorbike | slow and furious / lazy biker / born to nap / traffic behind me
a grandma on a rocket | fast knitting / tea on the moon / granny takeoff / cookies in orbit
a pumpkin afraid of halloween | orange panic / knife nightmare / soup season / scared vegetable
a parrot on the phone | repeat that please / call centre bird / feathers and gossip / hello hello hello
a squirrel with a treasure chest | nut pirate / rich rodent / winter savings / gold acorn
a mole with a torch | bright idea underground / lost miner / blind digger / night light
a rhino in a flower shop | big nose small roses / allergic animal / romantic horn / careful please
a worm in an apple with a door | tiny house / fruit hotel / knock knock / healthy neighbour
a sun wearing pyjamas | bedtime star / night shift over / hot sleeper / yellow and tired
a moon eating cheese | midnight snack / self eater / round and hungry / space fridge
a fridge full of penguins | cold family / living in the freezer / fresh birds / close the door
a toaster on holiday | hot at the beach / sunburnt bread / warm machine / crumbs in the sand
a lamp reading a book | bright student / light reading / clever furniture / turn me off
a sock looking for its twin | lonely foot / washing machine drama / missing person / half a pair
a bed that runs away | morning escape / no more sleep / four legs / monday furniture
a chair with a broken heart | nobody sits here / sad furniture / love seat / wooden tears
a pencil afraid of a sharpener | getting shorter / horror for school / pointy fear / twist of doom
an egg on a wall | humpty lunch / breakfast before the fall / round guard / crack is coming
a hamster lifting a car | tiny hero / strong cheeks / mechanic pet / wheel upgrade
a carrot chasing a rabbit | revenge of the vegetable / lunch fights back / orange hunter / run bunny
a teacher with three heads | sees everything / triple homework / math monster / strict family
a dog walking a human | role change / good boy on a leash / fetch the man / park at noon
a giant baby in a city | feed me now / nap or destruction / big nappy / king kid
a bank robber with a cold | sneezing mask / give me tissues / soup and money / caught by a cough
a judge eating a banana | fruit court / guilty of lunch / order in the kitchen / yellow law
a doctor with a chainsaw | second opinion please / tree surgeon / quick operation / scary hospital
a policeman on a pony | small horse big law / slow chase / stop in the name of hay / tiny patrol
a ninja in a pink dress | fancy fighter / silent party / not very hidden / deadly princess
a viking knitting a scarf | cold beard / soft warrior / wool and war / grandma of the north
a cowboy riding a chicken | wild breakfast / egg rodeo / small budget western / feathers and boots
a cat stuck in a jar | liquid pet / pickled kitten / bad hiding place / curious and round
a dog wearing four boots | rainy walk / fancy paws / shoe thief / puppy on parade
a pigeon wearing a hat | city gentleman / bread detective / fancy bird / undercover seagull
a hedgehog popping balloons | party problem / spiky birthday / uninvited guest / loud needle
a crab with scissors for hands | paper artist / beach barber / very sharp handshake / cut the seaweed
a tiger in the bathtub | clean stripes / wet cat / who used my shampoo / jungle spa
a wolf dressed as a grandma | red hood problem / big teeth and slippers / hairy old lady / fairy tale costume
three bears in a small bed | too much porridge / crowded sleep / who snores / family holiday
a troll under a bridge with wifi | internet troll / toll by phone / online monster / bad signal
a princess fighting a dragon | no prince needed / hot date / crown and sword / lizard trouble
a dragon toasting bread | hot breakfast / useful monster / fire kitchen / jam please
a unicorn with a flat tyre | rainbow breakdown / magic on the road / horse and wheel / call a wizard
a genie stuck in a bottle | wrong lamp / no wishes today / tight apartment / shake before use
a phone running out of battery | almost dead / tired screen / last one percent / charger please
a robot vacuum eating a sock | living room shark / hungry cleaner / sock crime / floor dinner
a plane with bird legs | walking to paris / broken engine / flying chicken / cheap airline
a car made of cheese | mouse taxi / smelly drive / melted in summer / holes in the door
a house on chicken legs | walking home / moving day again / egg hotel / witch address
a boat in a bathtub | small captain / rubber duck harbour / clean voyage / storm in the bathroom
an umbrella in a storm | flying away / inside out / wet handle / wind one nil
a scarecrow afraid of birds | wrong job / straw panic / crow bully / field of fear
a snake wearing a tie | long businessman / office reptile / all neck / dressed for success
a snake that swallowed a bicycle | bumpy lunch / two wheel dinner / strange shape / sssspokes
a very long sausage dog | too many ribs / dog train / hot dog special / front end is in france
a centipede buying shoes | expensive day / one hundred laces / sale of the century / leg problem
a mosquito at a blood bank | free lunch / tiny vampire / buffet for bugs / rich insect
a fly in a soup | waiter please / swimming lesson / extra protein / small bath
a shark with a rubber duck | bath time jaws / fake friend / soft bite / clean predator
a jellyfish holding an umbrella | already wet / two umbrellas / electric rain / floating lady
a starfish at the cinema | famous actor / red carpet / five arms of popcorn / star of the show
an octopus hugging everybody | too much love / eight handshakes / wet greeting / group photo
a lobster in a hot tub | bad idea / dinner relaxing / getting warmer / red already
a pelican delivering mail | post in the mouth / flying letterbox / wet letters / big beak express
a stork carrying an elephant | heavy baby / wrong delivery / tired wings / big family
a beaver building a skyscraper | wooden city / big teeth construction / dam too high / tower of sticks
a woodpecker hitting a metal pole | headache bird / wrong tree / loud mistake / bent beak
a bull in a china shop | broken plates / red teacup / you break you pay / careful with the horns
an ostrich hiding its head | where did everybody go / looking for oil / shy bird / invisible now
a gorilla with a tiny ukulele | jungle song / soft music big hands / hawaiian monkey / gentle giant
a llama spitting at a tourist | bad guide / wet camera / no photos please / holiday memory
a skunk selling perfume | bad smell shop / nobody is buying / black and white salesman / special fragrance
a porcupine on a waterbed | leak soon / wet sleep / sharp nap / bad hotel guest
a seal balancing a television | circus channel / black screen wet nose / clever trick / watching a show
a polar bear with a fan | too warm / summer in the arctic / cold air please / melting home
a yeti on a sofa | hairy guest / not so secret / big foot rest / winter at home
bigfoot getting a pedicure | hairy toes / big job small brush / size ninety nail / forest spa
the loch ness monster on a tourist boat | lake selfie / long neck passenger / nobody noticed / scottish cruise
a cyclops with one contact lens | half price glasses / big eye test / lost it again / blind date
a medusa at the hairdresser | snake shampoo / biting haircut / do not look / stone barber
a werewolf in a pet shop | choose me / full moon sale / hairy customer / half dog
frankenstein at a birthday party | bolt cake / green guest / scary present / stitched and happy
a ghost afraid of the dark | night light please / boo hoo / pale and scared / bed sheet panic
a skeleton playing its ribs | bone music / xylophone man / dead good song / thin musician
a magician sawing a sofa | furniture trick / cheap show / comfortable half / wood magic
an acrobat eating soup | dinner on a rope / hot balance / spoon in the air / hungry circus
a lion tamer with a kitten | small show / not very scary / cat training / beginner circus
a strong man lifting a feather | not so heavy / ticklish hero / first day at the gym / light work
a sumo wrestler on a swing | poor tree / big playground / broken rope soon / heavy fun
a football player with a pineapple | wrong ball / fruit goal / spiky header / tropical match
a goalkeeper asleep in the goal | easy match / nap nil / lazy hands / score now
a surfer riding a crocodile | green wave / dangerous board / river sport / hang on tight
a skier chased by a snowball | cold problem / round and fast / downhill panic / winter sports
a golfer in a giant hole | too deep / wrong size ball / lost golfer / hole in one man
a fisherman caught by a fish | reverse dinner / big hook / fish revenge / the one that did not get away
a scuba diver in a fish bowl | small ocean / goldfish visitor / wrong tank / wet apartment
a mountain with a face | rocky smile / big nose hill / stone giant / watching climbers
a rainbow with a missing colour | who stole green / incomplete sky / colour thief / budget rainbow
a snowball with arms | winter boxer / angry ice / round fighter / half a snowman
a christmas tree in summer | too early / hot decorations / sweating star / lost in july
santa stuck in a chimney | too many cookies / red legs / ho ho help / fireplace problem
a reindeer with a light bulb nose | new rudolph / electric animal / bright idea / energy saving deer
the easter bunny laying an egg | biology problem / secret revealed / chocolate factory / rabbit or chicken
a tooth fairy with a hammer | impatient magic / smile please / quick collection / flying dentist
a cupid with bad aim | wrong target / love accident / baby with a weapon / arrow in the bottom
a pancake stuck to the ceiling | breakfast disaster / flat lamp / flipped too high / sticky roof
a pizza with too many toppings | leaning tower of cheese / everything please / heavy dinner / fridge on bread
a hot dog walking a dog | sausage family / confusing walk / two dogs / mustard on a leash
an ice cream crying | melting feelings / sad cone / summer tragedy / drip drip
a lemon making a face | sour mood / yellow and bitter / tastes itself / angry fruit
a coconut with a moustache | hairy fruit / tropical gentleman / bald uncle / nut with style
a broccoli dressed as a tree | small forest / vegetable costume / eat the woods / green hair
a tomato in a boxing ring | ketchup fight / red champion / soup after round one / soft punch
an onion making everybody cry | sad vegetable / emotional kitchen / layers of drama / bad comedian
a birthday cake on fire | too many candles / grandpa is ninety / hot dessert / call the firemen
a teapot swimming | hot bath / tea with fish / short and wet / floating kettle
a spoon in love with a fork | kitchen romance / dinner date / sharp girlfriend / drawer drama
a knife at the bottom of a cake | bad surprise / prison dessert / sharp slice / birthday crime
a clock that is always late | slow hands / monday clock / sorry i overslept / running out of time
a guitar with one string | cheap concert / very simple song / broken rock star / minimal music
a piano falling on a cake | norbert at a party / flat birthday / loud dessert / musical mess
a bicycle with square wheels | bumpy ride / bad design / geometry on the road / slow and angular
a submarine with a hole | wet sailors / bad window / sinking on purpose / fish inside
a train in a bedroom | loud neighbour / late arrival / sleeping carriage / wrong platform
a traffic light at a disco | red yellow dance / street party / stop and go groove / colourful guest
a mailbox eating a letter | hungry post / paper lunch / bills are tasty / red mouth
a mirror that shows a monkey | honest reflection / monday morning / who is that / jungle glass
a time machine made of a bathtub | clean past / rubber duck history / wet future / bath to the dinosaurs
a dinosaur in a museum shop | buying a cousin / extinct customer / souvenir from home / big spender
a mouse with a mousetrap collection | dangerous hobby / cheese museum / rich and brave / snap expert
a cat afraid of a cucumber | green snake / salad horror / brave until lunch / jump
a goldfish in a cape | super fish / hero of the bowl / wet batman / forgot his mission
a turtle without its shell | naked and slow / lost my house / cold back / green pyjamas
a zebra crossing at a zebra crossing | invisible animal / black and white street / lines on lines / careful horse
a leopard with measles | too many spots / doctor cannot tell / itchy cat / red dots
a rooster with an alarm clock | lazy morning / replaced by a machine / modern farm / five more minutes
`;

export const PROMPTS: Prompt[] = RAW.trim().split('\n').map((line) => {
  const [truth, decoys] = line.split(' | ');
  return { id: truth, truth, decoys: decoys.split(' / ') };
});
