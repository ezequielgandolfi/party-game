export interface Fact {
  id: string;
  text: string;
  truth: string;
  /** Other spellings that also count as the truth, so nobody can enter them as a lie. */
  alts: string[];
  decoys: string[];
}

export const BLANK = '____';

// question | truth[/alternatives] | decoys
const RAW: Record<string, string> = {
  flamingos: 'A group of flamingos is called a ____. | flamboyance | wobble / pinkness / ballet / parade',
  wombat: 'Wombats are the only animals whose poop is shaped like ____. | cubes/cube/squares/dice | stars / donuts / bananas / tiny hats',
  scotland: 'The national animal of Scotland is the ____. | unicorn | hairy cow / angry goose / sheep / red squirrel',
  pugs: 'A group of pugs is called a ____. | grumble | snore / wrinkle / snuffle / pudding',
  guineapig: 'In Switzerland, it is against the law to own just one ____. | guinea pig | shoe / cuckoo clock / fondue fork / goat bell',
  bubblewrap: 'Bubble wrap was originally invented to be ____. | wallpaper | a raincoat / a mattress / a swimming aid / a toy for cats',
  emus: 'In 1932, the Australian army lost a "war" against ____. | emus/emu | kangaroos / rabbits / one large crocodile / koalas',
  shrimp: 'A shrimp\'s heart is in its ____. | head | tail / left leg / stomach / antenna',
  otters: 'Sea otters sometimes hold ____ while they sleep, so they don\'t drift apart. | hands/paws/each others hands | seaweed ropes / their noses / a big rock / a starfish',
  octopus: 'An octopus has three ____. | hearts | stomachs / noses / tongues / bottoms',
  ketchup: 'In the 1830s, tomato ketchup was sold as ____. | medicine | hair dye / paint / shoe polish / perfume',
  cows: 'Scientists found that cows are calmer when they are with their ____. | best friend/friends/best friends/friend | favourite bucket / farmer / mother in law / own reflection',
  butterfly: 'Butterflies taste things with their ____. | feet/foot/legs | wings / eyes / bottoms / eyebrows',
  venus: 'On Venus, one day lasts longer than one ____. | year | birthday party / century / football season / school term',
  pringles: 'The man who designed the Pringles can asked for his ashes to be buried in ____. | a Pringles can/pringles/pringles tube | a potato field / a supermarket / a cookie jar / a volcano',
  eiffel: 'In summer, the Eiffel Tower gets slightly ____. | taller/bigger/higher/longer | greener / softer / louder / wobblier',
  snow: 'Researchers counted 421 Scots words for ____. | snow | rain / potato / sheep / complaining',
  sandwich: 'In 1965, an astronaut secretly took ____ into space. | a sandwich/corned beef sandwich/sandwich | a hamster / his pillow / a trumpet / his mother\'s slippers',
  nintendo: 'When Nintendo started in 1889, it made ____. | playing cards/cards | umbrellas / soup / wooden shoes / kites',
  barcode: 'The first product ever sold by scanning its barcode was ____. | chewing gum/gum | toilet paper / a tin of beans / a pineapple / cat food',
  olympics: 'The Olympic Games used to give out medals for ____. | painting/art/paintings | baking / juggling / moustaches / whistling',
  google: 'The first Google storage computer had a case made of ____. | LEGO/lego bricks | pizza boxes / ice cream sticks / an old fridge / cardboard',
  penguin: 'The Norwegian King\'s Guard gave a knighthood to a ____. | penguin | reindeer / snowman / fish / moose',
  stubbs: 'For almost 20 years, a cat named Stubbs was the honorary ____ of a town in Alaska. | mayor | fire chief / dentist / football coach / weatherman',
  hiccups: 'An American man named Charles Osborne had ____ for 68 years. | hiccups/the hiccups | the same sock on / a bird on his head / one long nap / a song stuck in his head',
  berries: 'Scientifically, bananas are berries, but ____ are not. | strawberries/strawberry | grapes / monkeys / tomatoes / blueberry muffins',
  saturn: 'If you could find a big enough bathtub, the planet Saturn would ____. | float | dissolve / make bubbles / turn blue / squeak',
  moonsmell: 'Astronauts said that moon dust smells like ____. | gunpowder/burnt gunpowder | old cheese / wet dog / burnt toast / feet',
  customs: 'After returning from the Moon, the Apollo 11 astronauts signed a ____ form. | customs | lost luggage / pizza order / dry cleaning / speeding ticket',
  sloth: 'Sloths can hold their ____ longer than dolphins can. | breath | pee / grudges / applause / balance',
  tiger: 'Tigers don\'t just have striped fur. They also have striped ____. | skin | tongues / bones / teeth / eyeballs',
  polarbear: 'Under its white fur, a polar bear\'s skin is ____. | black | blue / spotty / bright pink / see-through',
  goat: 'Goats have ____ shaped like rectangles. | pupils/eyes | teeth / ears / tongues / hearts',
  pigeons: 'Scientists trained pigeons to tell paintings by Monet from paintings by ____. | Picasso | children / other pigeons / monkeys / Shakespeare',
  dull: 'The village of Dull, in Scotland, is paired with an American town called ____. | Boring | Sleepy / Exciting / Beige / Nothing',
  singapore: 'In Singapore, it is against the law to sell normal ____. | chewing gum/gum | yo-yos / whistles / onions / yellow socks',
  rabbits: 'Japan has a small island famous for being full of friendly wild ____. | rabbits/bunnies | robots / sumo wrestlers / hedgehogs / parrots',
  gloucester: 'Every year in Gloucestershire, England, people chase ____ down a steep hill. | a wheel of cheese/cheese/a cheese | the mayor / a bathtub / a giant potato / a wet pig',
  finland: 'Finland hosts the world championship of ____ carrying. | wife/wives | sofa / grandmother / fridge / reindeer',
  bunol: 'Every year in the Spanish town of Buñol, thousands of people throw ____ at each other. | tomatoes/tomato | pillows / cold spaghetti / wet socks / custard pies',
  lopburi: 'The town of Lopburi, in Thailand, holds a huge yearly buffet for ____. | monkeys/monkey | dentists / ghosts / elephants / tourists',
  liberty: 'When it was new, the Statue of Liberty was ____. | brown/copper/copper coloured | gold / pink / much shorter / wearing glasses',
  puffin: 'A baby puffin is called a ____. | puffling | puffet / puffinito / muffin / beaklet',
  owls: 'A group of owls is called a ____. | parliament | hootenanny / library / midnight / committee',
  porcupines: 'A group of porcupines is called a ____. | prickle | ouch / pincushion / needlework / stabbing',
  cookiemonster: 'Cookie Monster once said that his real name is ____. | Sid/Sidney | Gerald / Kevin / Bartholomew / Crumbs',
  candyfloss: 'The machine that makes cotton candy was co-invented by a ____. | dentist | hairdresser / sheep farmer / librarian / plumber',
  popsicle: 'The Popsicle was accidentally invented by ____. | an 11 year old/child/kid/a boy/a child/a kid | a polar explorer / a sleepy plumber / a penguin / a lost postman',
  carrots: 'Before orange ones became popular, many carrots were ____. | purple | blue / square / hairy / black and white',
  dolphins: 'Dolphins use special whistles that work like ____. | names/name | swear words / alarm clocks / jokes / traffic lights',
  gentoo: 'Male gentoo penguins try to impress females by giving them ____. | pebbles/a pebble/stones/rocks | fish heads / snowballs / dance lessons / a hat of seaweed',
  crows: 'Crows can remember human ____ for years. | faces/face | birthdays / phone numbers / songs / shoe sizes',
  neptune: 'Scientists think that deep inside Neptune, it rains ____. | diamonds | lemonade / glass eyeballs / warm soup / melted metal',
  mars: 'On Mars, sunsets look ____. | blue | green / upside down / square / striped',
  station: 'On the International Space Station, astronauts drink water recycled from ____. | pee/urine/their pee | space snow / old soup / meteorites / plants',
  koala: 'Koalas have ____ that look almost exactly like human ones. | fingerprints/finger prints | knees / haircuts / belly buttons / tears',
  lizard: 'When it is scared, the horned lizard can squirt ____ from its eyes. | blood | milk / glitter / hot sauce / soap',
  turtle: 'Some turtles can breathe through their ____. | butts/butt/bottoms/bottom/bum | shells / toenails / eyelids / knees',
  bigben: 'The name "Big Ben" really belongs to a ____. | bell | pigeon / very tall butcher / king\'s horse / staircase',
  lincoln: 'Before he became president, Abraham Lincoln was known as a skilled ____. | wrestler/wrestling | tap dancer / hat thief / yodeler / pancake chef',
  kangaroo: 'Kangaroos find it almost impossible to ____. | walk backwards/go backwards/move backwards/hop backwards | sneeze / sit down / whisper / blink',
  hippo: 'Hippos ooze a natural sunscreen that looks ____. | red/pink | sparkly / striped / like custard / bright green',
  pluto: 'The name for Pluto was suggested by ____. | an 11 year old girl/a girl/a child/a schoolgirl/a kid | a cartoon dog / a pizza maker / the king of Norway / a taxi driver',
  napoleon: 'According to a famous story, Napoleon was once attacked by a crowd of ____. | rabbits/bunnies | ducks / bakers / angry nuns / geese',
  pig: 'In France in 1386, a pig was put ____. | on trial/in court/in trial | in charge of a bank / in a cannon / on a coin / in the royal choir',
  icehotel: 'Every winter, a hotel in Sweden is rebuilt out of ____. | ice/ice and snow/snow | fish bones / old skis / frozen soup / candles',
  lighter: 'The cigarette lighter was invented before ____. | matches/the match | fire / candles / the wheel / smoke',
  apartment: 'Near the top of the Eiffel Tower, its designer built himself a secret ____. | apartment/flat/home | slide / swimming pool / bakery / wig cupboard',
  bees: 'Scientists have taught bumblebees to play with a tiny ____. | ball/football/soccer ball | piano / skateboard / kite / drum kit',
  goldfish: 'Scientists in Israel taught goldfish to ____. | drive/drive a car/drive a vehicle | play chess / paint / count to ten / open a fridge',
  rats: 'Scientists found that rats love playing ____ with humans. | hide and seek | the violin / poker / table tennis / musical chairs',
  ostrich: 'An ostrich\'s eye is bigger than its ____. | brain | foot / egg / ego / beak',
  snails: 'A garden snail has thousands of tiny ____. | teeth/tooth | feet / eyelashes / friends / wheels',
};

export const FACTS: Fact[] = Object.entries(RAW).map(([id, raw]) => {
  const [text, truths, decoys] = raw.split(' | ');
  const [truth, ...alts] = truths.split('/');
  return { id, text, truth, alts, decoys: decoys.split(' / ') };
});
