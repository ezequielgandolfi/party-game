/** What each drawing usually says about a card. Only virtual players, and Norbert when the expert is gone, read these. */
const ICON_TAGS = {
  fish: 'animal food wet smelly sea', meat: 'food animal kitchen smelly', bread: 'food kitchen', cake: 'food sweet kitchen party soft', cheese: 'food smelly kitchen', fruit: 'food plant round sweet',
  bottle: 'glass drink', cup: 'drink kitchen', jar: 'small glass', knife: 'sharp metal kitchen', spoon: 'metal kitchen round', hammer: 'heavy metal tool loud', saw: 'sharp metal tool', rope: 'long air quiet',
  pan: 'metal kitchen heavy', needle: 'sharp small metal', bomb: 'loud hot scary', pillow: 'soft bed air cloth quiet', sock: 'cloth smelly body', shirt: 'cloth fashion', hat: 'cloth fashion',
  shoe: 'fashion dirty', glove: 'cloth cold fashion', ribbon: 'cloth long', book: 'paper heavy quiet school', letter: 'paper office quiet', pen: 'office small', ticket: 'paper small travel',
  key: 'metal small secret', coin: 'money metal small round', ring: 'rich small bright fashion', plant: 'plant garden', flower: 'plant garden love', paw: 'animal', bird: 'animal sky loud',
  bug: 'animal small scary', bone: 'body scary', hair: 'body long soft', tooth: 'body small', duck: 'toy plastic funny', ball: 'sport round', trumpet: 'music loud metal', mask: 'party scary secret',
  plug: 'electric', phone: 'electric new', machine: 'machine metal loud big', candle: 'hot bright', ice: 'cold wet', shard: 'glass sharp small', glasses: 'glass fashion small', statue: 'heavy old rich big',
  chair: 'wood big', umbrella: 'wet long', wheel: 'travel fast', clock: 'machine old', box: 'big', brush: 'clean bath', stain: 'wet dirty',
} as const;

export type Icon = keyof typeof ICON_TAGS;

export interface Card {
  id: string;
  name: string;
  icon: Icon;
  tags: string[];
}

/** One card per line: name, drawing and more tags. New ones go at the end, because the ids are line numbers. */
const deck = (prefix: string, text: string): Card[] => text.trim().split('\n').map((line, i) => {
  const [name, icon, more = ''] = line.split('|') as [string, Icon, string?];
  return { id: `${prefix}${i}`, name, icon, tags: [...new Set(`${ICON_TAGS[icon]} ${more}`.trim().split(' '))] };
});

export const WEAPONS = deck('w', `
Frozen salmon|fish|cold heavy
Dried cod|fish|old heavy
Electric eel|fish|electric long
Bad oysters|fish|sick poison rich
Angry pufferfish|fish|poison sharp round
Frozen turkey|meat|cold heavy party
Leg of ham|meat|heavy
Very long sausage|meat|long
Undercooked chicken|meat|sick poison
Stale baguette|bread|old long
Burnt toast|bread|hot sick
Wedding cake|cake|love big heavy
Grandma's pudding|cake|old sick heavy
Exploding cake|cake|loud hot
Wheel of cheese|cheese|round heavy
Forbidden cheese|cheese|poison old sick
Boiling fondue|cheese|hot party
Coconut|fruit|heavy sea travel
Pineapple|fruit|sharp travel
Poisoned apple|fruit|poison old
Prize pumpkin|fruit|big heavy garden
Banana skin|fruit|funny fast
Very hot soup|cup|hot food wet
Poisoned tea|cup|poison hot quiet
Homemade cough syrup|bottle|poison sick medical sticky
Champagne cork|bottle|party rich fast loud
Bottle of cheap wine|bottle|cheap heavy
Perfume from 1912|bottle|old smelly rich poison
Hot sauce|bottle|hot food small
Rat poison|jar|poison animal
Sneezing powder|jar|sick funny toy air
Jar of wasps|jar|animal loud poison
Expired yoghurt|jar|food old sick smelly
Itching powder|jar|toy funny body
Butter knife|knife|food small slow
Cake slicer|knife|sweet party
Ice cream scoop|spoon|cold sweet
Letter opener|knife|paper office old
Cheese wire|knife|food long quiet
Corkscrew|knife|drink small
Garden gnome|statue|garden cheap funny
Bust of Beethoven|statue|music
Marble cherub|statue|love holy
Ugly vase|statue|glass cheap
Bronze pigeon|statue|animal metal sky
Golden toilet seat|statue|bath funny round
Knight's armour|statue|metal loud sharp
Croquet mallet|hammer|sport wood garden
Meat tenderiser|hammer|kitchen food
Judge's gavel|hammer|wood office
Rubber mallet|hammer|plastic funny soft
Toolbox|hammer|big
Anvil|hammer|big old
Rusty saw|saw|old dirty slow
Garden shears|saw|garden plant
Pitchfork|saw|garden long animal
Tin opener|saw|kitchen food small
Pizza cutter|saw|kitchen food round
Skipping rope|rope|toy sport school
Garden hose|rope|garden wet plastic
Bell rope|rope|holy loud old
Christmas lights|rope|electric party bright cold
Telephone cable|rope|electric old
Very long scarf|ribbon|cold air soft
Silk tie|ribbon|office rich fashion air
Curtains|ribbon|big bed air
Toilet paper|ribbon|bath paper cheap soft
Frying pan|pan|hot loud
Fondue pot|pan|hot party food
Wok|pan|hot round
Steam iron|pan|hot clean cloth electric
Knitting needles|needle|cloth long quiet old
Poisoned dart|needle|poison quiet fast sport
Hatpin|needle|fashion old
Fountain pen|pen|sharp rich wet
Very sharp pencil|pen|sharp school wood
Stapler|pen|metal office loud
Tiny cannon|bomb|old heavy
Leftover fireworks|bomb|party sky bright
Confetti cannon|bomb|party paper funny
Homemade rocket|bomb|sky school fast
Feather pillow|pillow|sky
Teddy bear|pillow|toy love
Hot-water bottle|pillow|hot wet sick
Inflatable unicorn|pillow|plastic bath toy
Heavy duvet|pillow|heavy big
Old gym sock|sock|sport old air
Woollen tights|sock|long air cold
Straitjacket jumper|shirt|air cold
Tight corset|shirt|air old
Haunted dress|shirt|love scary old big
Bowler hat|hat|round fast old
Lead sombrero|hat|heavy metal travel big
Ski boot|shoe|sport cold heavy plastic
Wooden clog|shoe|wood heavy loud
Stiletto heel|shoe|sharp party
Roller skate|shoe|sport fast toy
Boxing glove|glove|sport heavy soft
Oven glove|glove|kitchen hot air
Very heavy biography|book|boring old
Dictionary, volume 7|book|old round
Terrible poetry|book|love sick loud
Phone book|book|old electric cheap
Tax bill|letter|money scary
Paper cut|letter|sharp small body
Chain letter|letter|scary slow
Mousetrap|key|animal wood fast
Safe door|key|money heavy big
Bag of coins|coin|heavy rich
Chandelier|ring|heavy glass electric big
Giant diamond|ring|heavy sharp
Meat-eating plant|plant|animal food scary
Potted cactus|plant|sharp small
Christmas tree|plant|big party cold wood
Poison ivy|plant|poison body
Bouquet of thorns|flower|sharp
Toxic lilies|flower|poison smelly
Hungry crocodile|paw|sharp big wet scary
Trained ferret|paw|fast small quiet
Angry goat|paw|loud garden fast
Swan with a grudge|bird|wet love
Falling parrot|bird|heavy travel
Attack goose|bird|garden fast scary
Venomous spider|bug|poison quiet
Bucket of leeches|bug|wet medical old
Scorpion in a shoe|bug|poison fashion
Dinosaur bone|bone|old heavy big animal
Someone's wooden leg|bone|wood heavy travel
Long wig|hair|air fashion
Cursed false teeth|tooth|scary old
Dentist's drill|tooth|medical loud electric sharp
Rubber duck|duck|bath small
Marbles on the stairs|ball|toy glass small fast
Bowling ball|ball|heavy big
Golf club|ball|metal long rich
Cricket bat|ball|wood long
Medicine ball|ball|heavy medical
Bagpipes|trumpet|air travel cloth
Tuba|trumpet|heavy big air
Violin string|trumpet|quiet long air
Grand piano|trumpet|heavy big wood rich
Awful accordion|trumpet|air old sick
Venetian mask|mask|travel rich
Toaster in the bath|plug|hot wet bath kitchen
Hair dryer|plug|air hot fashion bath
Faulty lamp|plug|bright cheap hot
Electric toothbrush|plug|bath small clean body
Exploding phone|phone|loud hot
Selfie stick|phone|long travel cheap
Lawnmower|machine|garden sharp
Washing machine|machine|wet clean heavy cloth
Coffee machine|machine|drink hot kitchen
Popcorn machine|machine|food hot party
Killer robot hoover|machine|electric clean new
Broken lift|machine|air fast heavy
Scented candle|candle|smelly air love
Flaming torch|candle|scary old wood
Giant icicle|ice|sharp long
Block of ice|ice|heavy big
Snowball with a stone|ice|heavy round fast
Broken mirror|shard|scary bright
Snow globe|shard|round toy cold travel
Folding chair|chair|metal cheap loud
Rocking chair|chair|old slow
Piano stool|chair|music round
Grandfather clock|clock|heavy big wood loud
Alarm clock|clock|loud small bed
Poisonous umbrella|umbrella|poison sharp
Beach parasol|umbrella|sea sharp big
Ice cream van|wheel|cold sweet music
Runaway pram|wheel|toy
Unicycle|wheel|funny party
Falling suitcase|box|heavy travel cloth
Scary toy clown|box|toy scary funny fast
Crate of turnips|box|food plant heavy wood
Hairspray|brush|air fashion poison smelly
Toilet brush|brush|dirty long smelly
Wet soap|brush|wet small fast smelly
Cement|stain|heavy slow tool
Bubble bath|stain|bath clean smelly soft
`);

export const EVIDENCE = deck('e', `
Half-eaten sandwich|bread|
Trail of crumbs|bread|dirty small
Burnt pancake|bread|hot sweet
Fish bones|fish|bone small body
Tin of sardines|fish|metal small cheap
Shark tooth|tooth|sea animal sharp
Empty oyster shell|fish|rich party
Chewed steak|meat|body
Dog sausage|meat|cheap
Birthday candle|candle|party sweet small
Melted chocolate|cake|hot sticky dirty
Doughnut with a bite|cake|round body
Sticky lollipop|cake|sticky toy small
Wedding invitation|letter|love party
Smelly cheese rind|cheese|dirty
Banana peel|fruit|funny
Apple core|fruit|body garden
Cherry stone|fruit|small
Lemon slice|fruit|drink sick
Empty wine glass|bottle|party
Cork|bottle|wood small
Bottle of perfume|bottle|love smelly rich
Cough medicine|bottle|sick medical sticky
Lipstick on a cup|cup|love fashion
Cold coffee|cup|cold office
Broken teapot|cup|old glass
Tea bag|cup|cheap wet small
Glitter|jar|bright party toy
Bath salts|jar|bath smelly
Sleeping pills|jar|medical bed quiet
Vitamin pills|jar|medical sport
Snuff box|jar|old rich smelly
Bent fork|knife|old
Silver spoon|spoon|rich
Bread knife|knife|food big
Missing scissors|knife|office cloth
Rusty nail|needle|old dirty tool
Safety pin|needle|cloth cheap
Fish hook|needle|sea animal
Acupuncture needle|needle|medical quiet
Loose screw|hammer|small
Greasy spanner|hammer|dirty wheel
Sawdust|saw|wood dirty
Climbing rope|rope|sport sky
Fishing line|rope|sea small
Shoelace|rope|fashion small cheap
Dog lead|rope|animal
Pocket watch|clock|rich small round
Stopped clock|clock|quiet
Egg timer|clock|kitchen food small
Feather|bird|soft quiet small
Bird droppings|bird|dirty wet
Broken egg|bird|food small kitchen
Parrot that talks|bird|secret funny
White cat hair|paw|soft small
Dog collar|paw|round fashion
Paw print|paw|dirty wet
Snake skin|paw|long scary
Mouse droppings|paw|dirty small
Goat bell|paw|loud metal
Dead moth|bug|old cloth
Ant trail|bug|food long
Butterfly collection|bug|bright quiet old
Jar of honey|bug|food sweet sticky
Cobweb|bug|old dirty quiet
Chicken bone|bone|food animal
Old skull|bone|old medical
X-ray|bone|medical paper
Long red hair|hair|bright
Fake moustache|hair|secret funny party
Beard trimmings|hair|dirty small bath
Comb|hair|bath fashion plastic
Curler|hair|fashion bath hot
Lost wig|hair|funny old
Gold tooth|tooth|rich
Baby tooth|tooth|toy love
Dentures in a glass|tooth|old wet bed
Fingernail|tooth|dirty fashion
Denture glue|tooth|sticky old
Muddy footprint|shoe|garden wet
Ballet shoe|shoe|music soft
Single slipper|shoe|bed soft quiet
Flip-flop|shoe|sea plastic cheap
Football boot|shoe|sport garden
Dancing shoes|shoe|music party
Wellington boot|shoe|wet garden plastic
Size 48 shoe print|shoe|big
Lost sock|sock|small
Sweaty headband|sock|sport hot
Baby bootie|sock|toy small soft
Torn tights|sock|fashion party
Lace hankie|ribbon|old love soft
Torn curtain|ribbon|big bed
Gift ribbon|ribbon|party bright
Measuring tape|ribbon|tool office
Bandage|ribbon|medical body sick
Medal ribbon|ribbon|sport bright
Loose button|shirt|small round
Tie with ducks|shirt|office animal funny
Torn lab coat|shirt|medical school
Apron|shirt|kitchen food dirty
Striped pyjamas|shirt|bed soft
Swimming trunks|shirt|wet sea sport
Hawaiian shirt|shirt|sea bright travel
Raincoat|shirt|wet plastic
Missing cufflink|ring|party office
Pearl necklace|ring|sea round
Engagement ring|ring|love
Fake diamond|ring|cheap plastic glass
Tiara|ring|party old
Party hat|hat|party paper cheap funny
Chef's hat|hat|kitchen food big
Straw hat|hat|garden plant hot
Wool hat|hat|cold soft
Top hat|hat|rich old party
Sailor cap|hat|sea travel
Leather glove|glove|animal secret
Rubber glove|glove|clean plastic kitchen
Mitten on a string|glove|toy school
Surgical glove|glove|medical clean plastic
Love letter|letter|love secret
Threatening note|letter|scary secret
Shopping list|letter|food cheap
Unpaid bill|letter|money
Torn diary page|letter|secret old
Newspaper cutting|letter|old
Last will|letter|money rich old
Holiday postcard|letter|travel sea
Family photograph|letter|love old
Passport photo|letter|travel small body
Treasure map|letter|sea old secret rich
Sheet music|letter|music
Exam with a bad mark|letter|school scary
Doctor's note|letter|medical sick
Crossword puzzle|letter|quiet slow
Library book|book|old
Cookery book|book|kitchen food
Bible|book|holy old
Romantic novel|book|love bed cheap
Comic book|book|funny toy
Diary with a lock|book|secret key
Cheque book|book|money rich office
Chewed pencil|pen|school wood body
Ink stain|pen|wet dirty
Paper clip|pen|metal cheap
Red marker|pen|school bright
Wax crayon|pen|toy school bright
Lottery ticket|ticket|money
Train ticket|ticket|fast
Theatre ticket|ticket|party music
Parking ticket|ticket|money wheel
Plane ticket|ticket|sky
Cinema ticket|ticket|dark party
Zoo ticket|ticket|animal
Raffle ticket|ticket|party cheap
Business card|ticket|office
Playing card|ticket|party money secret
Hotel key|key|travel bed
Padlock|key|heavy
Car key|key|fast electric
Hairpin|key|fashion hair
Rusty key|key|old dirty
Foreign coin|coin|travel
Casino chip|coin|party plastic
Piggy bank|coin|toy animal
Bag of cash|coin|paper secret rich
Chocolate coin|coin|sweet food toy
Dried rose|flower|old quiet
Pressed flower|flower|paper old
Pollen|flower|small sick air
Plastic daisy|flower|plastic cheap
Autumn leaf|plant|cold dirty
Four-leaf clover|plant|small
Seaweed|plant|sea wet smelly
Garden soil|plant|dirty
Pine cone|plant|cold wood
Cigar|candle|smelly rich air
Matchbox|candle|small wood
Burnt letter|candle|paper secret
Candle wax|candle|holy sticky
Ash on the carpet|candle|dirty cold
Puddle of water|stain|clean
Mysterious slime|stain|sticky smelly scary
Tomato sauce|stain|food kitchen
Paint splash|stain|bright school
Oil stain|stain|machine wheel
Blue nail polish|stain|fashion small bright
Chewing gum|stain|sticky sweet small
Melting ice cube|ice|drink small
Snowman's carrot|ice|food funny
Broken glass|shard|drink
Cracked mirror|shard|fashion bath
Light bulb|shard|electric bright
Marble|ball|toy glass small
Tennis ball|ball|fast
Golf ball|ball|rich small
Deflated balloon|ball|party air plastic
Chess piece|ball|quiet wood slow
Dice|ball|money small party
Whistle|trumpet|sport small
Guitar pick|trumpet|small plastic
Broken violin|trumpet|wood old
Music box|trumpet|old toy quiet
Church bell|trumpet|holy heavy
Clown nose|mask|funny round
Carnival mask|mask|bright
Diving goggles|glasses|sea sport wet
Broken glasses|glasses|sharp office
Monocle|glasses|rich old round
Sunglasses|glasses|hot sea
Contact lens|glasses|body wet
Magnifying glass|glasses|old round
Toy car|duck|wheel fast
Plastic flamingo|duck|garden
Doll's head|duck|scary body
Jigsaw piece|duck|paper small slow
Puppet|duck|wood party
Phone charger|plug|new cheap
Dead battery|plug|small
Remote control|plug|plastic bed
Cracked phone|phone|glass
Unknown number|phone|secret
Voice recorder|phone|secret loud
Toolbox receipt|ticket|tool cheap
Bicycle bell|wheel|loud small
Flat tyre|wheel|air round
Ski pass|ticket|sport cold
Wet umbrella|umbrella|cold
Empty suitcase|box|travel
Unopened parcel|box|secret paper
Matryoshka doll|box|toy wood old travel
Tiny coffin|box|scary wood small
Toothbrush|brush|small body
Bar of hotel soap|brush|travel small smelly
Used paintbrush|brush|bright school dirty
Sponge|brush|wet soft sea
Vacuum cleaner bag|brush|dirty machine
Chair with three legs|chair|old funny
Rocking horse|chair|toy animal old
`);

export const CARDS = new Map([...WEAPONS, ...EVIDENCE].map((c) => [c.id, c]));
