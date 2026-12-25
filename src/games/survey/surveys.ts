import type { Survey } from './view.ts';

/**
 * From ProtoQA (CC BY 4.0), see docs/protoqa. Two lines each: "<id> <question>", and then "<answer> <people>", with
 * our own accepted variations after "=". The numbers stay as they are in ProtoQA. The game varies them a bit.
 */
const TEXT = `
train_q9329 Name one of the basic necessities of life.
food 46 | water 24 = drink | air 11 = oxygen, breathing | love 6 | shelter 5 = home, house, a roof | health 3 = medicine
train_q6057 Name something you keep in your car's glove compartment.
registration 35 = car papers, documents | map 23 | insurance card 13 = insurance | flashlight 12 = torch, light | gloves 8 | tissues 4 = kleenex, napkins | car manual 3 = manual, instructions
train_q8582 If Martians landed on Earth, which animal might they think runs this planet?
dogs 44 | cats 23 | human 10 = people, man | cows 5 | horse 4 | apes 4 = monkey, gorilla, chimp
train_q7956 Name something a dentist might give you.
toothbrush 47 | anesthesia 25 = injection, needle, shot, numbing | fillings 16 = cavity | floss 7 = dental floss | root canal 5 = root canal treatment
train_q6650 Name something that you often see on a fireplace mantel.
pictures 47 = photos, paintings, family photos | clock 31 | candles 11 | trophy 5 = award, medal | vase 2 = flowers | matches 2 = lighter
train_q9175 Name something that gets carved.
pumpkins 30 = jack o lantern | turkey 25 | wood 14 = tree | initials 13 = names, letters | stone 4 = rock, marble, statue | ice 4 | roast 2 = meat, ham, beef
train_q3897 Name something that takes you across a river.
boat 62 = ship | canoe 10 | bridge 8 | raft 7 | ferry 5 = ferry boat
train_q9758 Tell me something people decorate their houses with on Halloween.
jack o'lanterns 58 = pumpkins | ghosts 15 | spider webs 11 = cobwebs, spiders | skeletons 10 = bones | halloween lights 6 = lights
train_q248 Name a way tourists get around in a big city.
tour bus 44 = bus | taxi 23 = cab, uber | on foot 18 = walking, feet | bikes 10 = bicycle, cycling | public transportation 3 = subway, train, metro, underground
dev-scraped_q9133 Name something that might creak.
floor 49 | door 22 = gate, hinge | stairs 17 = steps, staircase | bones 7 = joints, knees | bed 5 = mattress
train_q8106 Name a popular color for a house.
white 57 | grey 12 = gray | beige 7 | tan 7 = light brown | blue 6 | green 5 | yellow 4
train_q8189 Name something people can't stop worrying about, even on vacation.
money 62 = bills | work 16 = job | kids 9 = children | house 7 = home | pets 4 = dog, cat
train_q855 Name something you might scratch.
head 39 | your back 22 = back | lottery tickets 18 = scratch card, lottery | bug bites 10 = mosquito bite, itch, bite | buttocks 6 = bum, bottom, behind | car 5
train_q5856 Name a creature that eats bugs.
frog 27 | spider 23 | anteater 21 | bird 12 | lizard 9 | bat 5
train_q6939 What might a child bring to summer camp in case they get homesick?
family photo 36 = photo, picture | teddy bear 28 = stuffed animal, toy, teddy | blanket 23 | pillow 6 | cell phone 4 = phone
train_q8048 Name an outdated form of communication.
letters 27 = letter writing | pager 24 = beeper | telegram 14 | telegraph 11 | mail 10 | payphone 8 = phone booth, pay phone | morse code 6 = code
train_q147 Name something people do at the dinner table even though it's considered bad manners.
burp 41 = belch, fart | elbows on table 32 = elbows | talk with full mouth 18 = talk with mouth full, talk while eating | eat with hands 3 = use hands, fingers | chew with mouth open 3 = chew loudly, open mouth
train_q5874 Name something you do after returning home from a long vacation.
sleep 32 = rest, nap, bed | unpack 21 = unpack bags, empty suitcase | eating sweets 18 | laundry 10 = washing, wash clothes | shower 6 = bath | check mail 5 = read mail, post, email
dev-scraped_q2943 Name a food someone might use more than one hand to eat.
pizza 18 | chicken 17 | hamburgers 17 = burger | ribs 13 | corn on the cob 11 = corn | watermelon 9 | sandwich 8
train_q8665 Name a place you may keep your keys while swimming.
locker 47 | beach bag 12 = bag, backpack | purse 12 = handbag | pocket 9 | cars 6 = vehicle | shoes 5 | towel 5 = under towel
train_q4499 Name something that has a tip.
pen/pencil 36 = pen, pencil | restaurant server 20 = waiter, waitress, server | finger 15 | nose 10 | needle/pin 7 = needle, pin | q tip 4 = cotton bud, cotton swab | dart/arrow 4 = dart, arrow
train_q8552 If you could choose your neighbors which traits would you look for?
quiet 40 | friendly 36 = nice, kind | trustworthy 9 = honest | clean 8 = tidy | attractive 3 = good looking, pretty
dev-scraped_q8143 Name a dance that you'd never see someone do at a dance club.
waltz 22 | chicken dance 19 | hokey pokey 19 = hokey cokey | tango 13 | macarena 12 | cha cha 6 = cha cha cha
train_q3844 Name a job that requires you to risk your life.
police officer 53 = cop, police | firefighter 25 = fireman | secret service 4 = bodyguard | stuntman 4 = stunt double | detective 2 | magicians 2 | racing 2 = race car driver | wrestling 2 = wrestler
train_q1785 Name a room that you'd find in a mansion, but not a regular house.
library/study 40 = library, study | game room 22 = games room | pool room 18 | parlor 9 = sitting room | home theatre 8 = cinema, movie room, theater
train_q2030 Name something people hold onto because they say it is lucky.
rabbit's foot 56 = rabbit foot | four-leaf clover 20 = clover | penny 13 = coin | dollar bill 4 = money, dollar | horse shoe 3
dev-scraped_q5233 Name something you swear you're better at when no one's watching.
singing 35 = karaoke | dancing 19 | working/typing 15 = working, typing | sports 14 | video games 9 = gaming | playing instrument 5 = playing guitar, playing piano, instrument
train_q9836 What kind of bread would be horrible for making a sandwich?
banana 33 = banana bread | garlic 25 = garlic bread | cinnamon raisin 19 = raisin, cinnamon | cornbread 11 | pumpkin/zucchini 6 = pumpkin, zucchini
train_q8645 Name something you might see in someone's backyard that would tell you they had kids.
swing set 54 = swing | bicycle 11 = bike | swimming pool 9 = pool, paddling pool | toys 8 | sand box 7 = sandpit | basketball hoop 4 = basketball
train_q8076 Name a color a pirate would not want his flag to be.
pink 48 | all white 26 = white | red 10 | yellow 8 | black 4 | orange 4
train_q2999 Name something that gets delivered.
mail 45 = letters, post | pizza 36 | newspaper 5 | package 5 = parcel | baby 4 = babies | flowers 3
train_q5990 Name a place where you might find a frog.
pond 65 | lake 12 | swamp 6 | creek 5 | river 3 = stream | woods 3 = forest | backyard 2 = garden, yard
train_q2406 Name something in your house with four legs.
table 49 | pet 21 = dog, cat, pets | chair 19 | bed 5 | insect 3 | couch 2 = sofa
train_q1917 Name a punishment that a misbehaving kid might get at school.
detention 51 | stand in corner 26 = corner | suspension 9 = suspended | write lines 6 = lines, writing | principal's office 4 = principal, see the principal | no recess 3 = no break
train_q927 Name something you'd do at a ski resort if you had a broken leg.
coffee 40 = drink coffee, hot chocolate | sit by fire 29 = fireplace, fire | read 9 = read book | people watch 5 = watch people | sleep 4 = nap | cry 2
train_q730 Name a food you cook in a frying pan.
eggs 53 | chicken 24 | bacon 10 | hamburgers 6 = burger | fish 2 | potatoes 2
train_q2512 Name something you see on a farm.
cows 47 = cattle, bull | pigs 18 | sheep 16 | horses 8 | tractor 3
train_q5248 Name a reason you might hold your nose.
bad smell 62 = stink, smell, stinky | under water 16 = swimming, diving, water | sneeze 11 | bloody nose 8 = nosebleed | blow nose 3 = blowing nose
train_q3031 Name something that might come out of your nose when you laugh.
snot 48 = mucus, boogers | milk 38 | water 5 | soda 4 = coke, soft drink | breath 3 = air
train_q7288 Name something a kid's moustache is often made of.
milk 43 | fake hair 21 = hair | marker/pen 14 = marker, pen | plastic 7 | kool aid 5 = juice | ketchup 3
train_q3232 Name something no Christmas party should be without.
egg nog 23 = eggnog | tree 19 = christmas tree | gifts 17 = presents | santa claus 14 = santa | drinks 9 | food 9 | mistletoe 5
dev-scraped_q5363 Name something commonly found in a fairytale.
princess 49 | prince charming 19 = prince | fairies 14 | happy ending 11 = happily ever after | witches 7 = wicked witch
train_q1331 Which article of clothing do you suspect every farmer owns?
overalls 53 | cowboy hat 16 | blue jeans 13 = jeans | boots 8 = wellies | suspenders 7
train_q2118 Name something that siblings accuse one another of "hogging."
tv/remote 32 = tv, remote | bathroom 27 | toys 14 = games | dinner/dessert 11 = food, dinner, dessert | computer 6 | bed/covers 5 = bed, blankets, covers | parents' attention 3 = attention, mom, parents
train_q8044 Name a way people pass time at an airport.
read 30 = book, reading | sleep 23 = nap | eat 20 = food | go to the bar 17 = drink | listen to music 10 = music
train_q287 Name something you may not be good at the first time you do it.
ride a bike 32 = riding a bike, cycling | driving 21 | cooking 14 = cook | golf 11 | skiing 9 = ski | skating 8 = skate
train_q8149 Name something that might be dangerous to cross.
railroad track 37 = train tracks, railway, rails | street 26 = road | highway 14 = freeway, motorway | river 8 | people 5 = friends | bridge 4
train_q4558 Name something people dig up.
bones 41 | dirt 20 = soil, earth | treasure 18 | flowers/plants 6 = flowers, plants | weeds 6 | worms 4
train_q4250 Besides chocolate chip, name a popular cookie.
oreo 44 | oatmeal 22 = oatmeal raisin | peanut butter 17 | sugar 8 = sugar cookie | vanilla wafers 3 = vanilla
train_q3729 Name something you've been bitten by.
mosquito 54 | dog 19 | spider 9 | bee 8 = wasp | snake 3
train_q7275 Name something people do to make their breath smell good.
brush teeth 44 = toothpaste | mints/gum 30 = mints, gum, chewing gum | mouthwash 13 | floss 4 = flossing | breath spray 3 = spray
train_q1494 Give me a slang term for someone who's afraid.
scaredy-cat 55 = fraidy cat, scared cat | chicken 24 | punk 13 | coward 6 | sissy 2 = wuss
train_q3182 Name a board game that takes a long time to play.
monopoly 42 | chess 19 | scrabble 15 | risk 10 | life 9 = game of life
train_q2697 What can you consult for directions when you're lost?
map 55 | gps 27 = satnav, google maps, phone | gas station attendant 8 = gas station, stranger | police 6 = cop, policeman | compass 3
train_q6046 Name a different way to use leftover turkey.
sandwiches 38 = sandwich | soup 20 | turkey salad 16 | turkey pot pie 14 = pie, pot pie | casserole 7 | turkey ala king 3 = turkey king | turkey hash 2 = hash
train_q9629 Name something a construction worker often uses.
a hammer 42 = hammer | hard hat 28 = helmet | bulldozer 14 = digger | crane 9 | drill 7
dev-scraped_q9563 Name something you expect to see in Paris.
eiffel tower 57 = tower | notre dame de paris 14 = notre dame, cathedral | the louvre 8 = louvre, museum, mona lisa | croissant 6 | french people 5 = people
train_q5312 Name a part of a watch.
hands 47 | band 23 = strap, wristband | face 15 | battery 6 | dial 5 | numbers 3 = digits
train_q4679 Name something that has bubbles in it.
soda 35 = soft drink, coke, pop | champagne 27 | bubble bath 20 = bath | soap 11 | dishwashing liquid 4 = dish soap, washing up liquid
train_q317 Name a musical instrument that's difficult to play.
violin 34 = fiddle | harp 14 | piano 14 | guitar 11 | flute 9 | trumpet 9 | oboe 5
train_q3986 Name a profession that requires really good balance.
tightrope walker 29 = tight rope, rope walker | acrobat 25 | gymnast 17 | trapeze artist 13 | ballerina 11 = ballet dancer, dancer
train_q7862 Name something specific a pirate might have hidden in his treasure chest.
gold/coins 65 = gold, coins, money, treasure | jewels 18 = jewelry, gems, diamonds | weapons 7 = sword, gun | maps 3 = treasure map | booze 2 = rum
train_q6447 Name something that requires a lot of practice.
musical instrument 39 = instrument, piano, guitar, violin | ice skating 28 = skating | knitting 19 | cooking 8 | dancing 6 = dance, ballet
train_q6306 Name something a gardener might cut while he's on the job.
grass 26 | shrubs 18 = bush, hedge | weeds 16 | flowers 15 | hand 10 = finger, himself | trees 9
train_q6667 Name a food item you peel.
orange 42 | banana 35 | potato 10 | apple 8 | onion 5
train_q5191 Name a place where people hide things.
under mattress 35 = mattress, bed, under bed | closet 24 = cupboard, wardrobe | drawers 16 = dresser | safe 12 | freezer 8 = fridge | attic 5 = loft
train_q7750 Name something you do when you are angry.
yell 58 = scream, shout | cry 20 | curse 11 = swear | eat 6 | throw things 5 = break things
train_q599 Name something you expect to see at a hotel.
beds 53 | clean towels 21 = towels | bellhop 11 = porter, doorman | bibles 9 = book | bars 6 = minibar
train_q2930 Name something campers might take with them for emergencies.
first aid kit 41 = first aid, bandages | flashlight 23 = torch | water 12 | knife 6 | matches 3 = lighter | cellular phone 3 = phone, cell phone, mobile phone | blanket 3
train_q2287 Name something a hairdresser uses.
scissors 36 | blow dryer 23 = hair dryer, dryer | brush 23 = comb | curling iron 7 = curler | hair spray 6 | shampoo 5
train_q2485 Name something people consider a snack food.
chips 51 = crisps | nuts 13 = peanuts | popcorn 12 | pretzels 10 | apples 8
train_q1535 If you criticize a chef's cooking, name something he might hit you with.
pot/pan 46 = pot, pan, frying pan | spatula 17 | rolling pin 14 | food 9 | knife 3 | cleaver 2 = butcher knife | spoon 2
train_q7130 If you had a robot to do just one job around the house which chore would it be?
dishes 35 = wash dishes, washing up | laundry 24 = wash clothes | sweep/vacuum 15 = sweep, vacuum, hoover | clean bathroom 10 = bathroom, clean toilet | cook 9
train_q4241 What's the first thing you want when you don't feel well?
sleep/bed rest 35 = sleep, bed, rest | fluids 21 = water, drink, tea | medicine 13 = medication, pills | left alone/quiet 8 = quiet, being alone | mom 8 = mother, mum | soup 3
train_q479 Name something a pirate has to take off before he goes to bed.
eye patch 32 = patch | hook 24 | hat 21 | wooden leg 7 = peg leg | sword 6 | parrot 5 = bird
train_q4429 Name a word or phrase that has the word key in it.
key chain 28 = key ring | keyhole 19 | keyboard 12 | house key 10 | door key 9 = front door key | keystone 9 | keynote 9
dev-scraped_q103 Name something tourists see while visiting Italy.
leaning tower of pisa 41 = leaning tower, tower of pisa, pisa | sistine chapel 15 | museums 14 = art, paintings | rome 12 | gondolas 10 = boats, venice | architecture 8 = buildings, colosseum
train_q1682 Name a game that has a specific type of table.
pool 41 = billiards, snooker | poker 27 | ping pong 10 = table tennis | chess 7 | foosball 5 = table football | monopoly 4 | roulette 3
train_q9572 Name something that's hidden that kids try to find.
presents 50 = gifts | easter eggs 32 = eggs | candy 10 = sweets, chocolate | cookies 2 | money 2
train_q3905 Name something a young child takes with him when he runs away from home.
teddy bears 40 = teddy, stuffed animal, toy | clothes 20 | food 14 | blanket 13 = blankie | backpack 3 = bag
train_q112 Name something people claim to have seen that others think is crazy.
ufo 38 = aliens, flying saucer | elvis 21 | ghost 15 | big foot 12 = sasquatch, yeti | lochness monster 9 = loch ness monster, nessie | angel 5
train_q6060 Name something people do when they've lost their temper.
yell 56 = scream, shout | throw things 13 | argue 11 = fight | curse 7 = swear | cry 7 | turn red 3 = red face
train_q277 Name something cats hate.
dogs 54 = dog | water 33 | grab their tail 3 = pull tail, touch tail, tail | mouse 3 | vacuum cleaner 2 = vacuum, hoover
train_q3718 Name something you wouldn't like to receive as a birthday gift.
clothes 43 = socks, sweater | cash 13 = money | appliances 12 | bills 10 | nothing 9 = no gift | vacuum cleaner 7 = vacuum, hoover | books 6
dev-scraped_q7103 If you were forming a relay race team which animals would you choose for teammates?
cheetah 50 | horse 20 | rabbit 7 | jaguar 7 | dog 5 = greyhound | tiger 5 | lion 5
train_q770 Name something you eat with peanut butter.
jelly 61 = jam | bread 12 = toast | crackers 9 = biscuits | bananas 7 | celery 7
train_q7355 Name something a person does that slows down the checkout line at the supermarket.
use coupons 30 = coupons | talk 20 = chat, talk on phone | write check 16 = pay by check, check | price check 9 | count change 6 = coins, change | read magazines 4 = magazines | buy too many items 3 = too many items
train_q8186 Name something that is made out of glass.
windows 55 | a glass 18 = drinking glass, cup | vase 11 | mirrors 9 | eye glasses 7 = spectacles
train_q9395 Name something you measure with.
ruler 57 | tape measure 14 = measuring tape | yard stick 12 = yardstick | measuring cup 12 = cup | spoon 4 = teaspoon, tablespoon
train_q5515 What could your computer run without but it would be a bummer not to have?
internet 31 = wifi | mouse 30 | printer 16 | speakers 12 = sound | keyboard 8
train_q5424 Tell me the worst way for someone to wake you up.
scream 39 = yelling, shouting | splash with water 37 = water, cold water | shake you 10 = shaking | jump on bed 6 = jumping on the bed | use the alarm 5 = alarm clock, alarm
train_q3614 Name something pirates would use as target practice.
bird 26 = parrot, seagull | ship 19 = boats | bottles 16 | another pirate 15 = pirate, enemy | barrels 15 | fish 9
train_q2141 Name an animal people wish didn't exist.
snakes 42 | skunks 15 | rats 13 | spiders 9 | alligators 8 | mosquitoes 7 = mosquito | roaches 6 = cockroach
train_q1615 Name something you can't do while you're in the dentist's chair.
talking 56 = speak | eat 19 | move 10 = move around | sleep 8 | sing 6
train_q3006 Name a slender animal that wouldn't make a very good piggy bank.
snake 35 | giraffe 33 | cat 14 | deer 5 | pony 5 = horse | lizard 3 | monkey 3
train_q2130 Name a reaction someone might have if they got really scared.
scream 59 = yell | cry 8 | faint 6 = pass out | go wee-wee 5 = wet pants, pee, wet themselves | sweat 4 | shake 3 = tremble | hair stands up 3 = hair stands on end, goosebumps
train_q772 Name something with a beginning, a middle and an end.
book 49 = story, novel | life 14 | movie 12 = film | sentence 11 | person's name 2 = name
train_q3974 Name a smart animal.
dogs 55 | dolphin 16 | monkey 13 = chimp, ape | elephant 10 | pig 6
dev-scraped_q1383 Without speaking, tell me a way people say thank you.
nod 32 = nodding, bow | hug 22 | shake hands 20 = handshake | smile 15 | flower 3 = flowers
train_q279 Name something people do for fun even though it scares them.
roller coasters 51 = rollercoaster, rides | bungee jumping 12 | horror movies 11 = scary movies | sky diving 9 = skydiving, parachute | fun houses 8 = haunted house | driving fast 5 = speeding | rock climbing 4 = climbing
train_q4411 Name something a parent might put a lock or gate on once their baby learns to walk.
stairs 40 | door 26 | swimming pool 11 = pool | cabinets 10 = cupboards | crib 6 = cot, bed
train_q321 Name something deep sea divers wear that you'd look silly wearing in the pool.
flippers 48 = fins | oxygen tank 33 = tank, air tank | mask 8 = goggles | wet suit 7 = wetsuit | snorkel 3
train_q774 Name something a first-time knitter makes.
scarf 27 | blanket 24 | sweater 22 | hat 10 | socks/slippers 5 = socks, slippers | potholder 3 = pot holder | mittens 3 = gloves
train_q6517 Name something you might do when you can't sleep.
read 45 = book, reading | watch tv 34 = tv | count sheep 9 = counting sheep, sheep | eat food 7 = snack | drink milk 5 = milk, warm milk
train_q3194 Name a food almost everyone knows how to make.
eggs 32 = scrambled eggs | hamburger 15 = burger | spaghetti 14 = pasta | macaroni & cheese 9 = mac and cheese, macaroni | peanut butter & jelly 9 = peanut butter, sandwich | chicken 8 | cereal 8
train_q2901 Name something people do to let you know they're bored.
yawn 45 | sigh 22 | sleep 10 = fall asleep | roll their eyes 9 = eye roll | twiddle thumbs 4 | tap fingers 3 = drum fingers | look at watch 3 = check the time, check watch
train_q8969 Name something you see a lot of when you look out the window on a long car ride.
trees 41 | vehicles 26 = cars, trucks | fields 9 = grass, farms | cows 8 | road 6 = highway | billboards 4 = signs | mountains 3 = hills
train_q7641 Name an animal people are most excited to see on an African safari.
lions 46 | elephants 28 | giraffes 14 | cheetahs 7 | zebras 5 = zebra
train_q4841 Name something that makes you squint.
sun 65 = sunlight, sunshine | small print 11 = reading, tiny writing, small writing | light 9 = bright light | strong wind 4 | onions 3 = onion | grapefruit 2
train_q9761 Tell me a noise that would make you call the police.
gunshot 48 = gunshots, shooting | breaking glass 21 = glass, broken glass | scream 19 = screaming, yelling | car crash 6 = crash | explosion 3 = bomb
train_q485 Name a place where you hate to see litter.
park 68 | beach 11 | roadside 8 = road, street, highway | yard 7 = garden | schoolyard 3 = school, playground
train_q4082 Tell me something that would make an unlikely weapon.
spoon 27 | forks 15 | pen 13 | keys 12 = key | shoes 11 = sneaker | pillows 10 | bananas 7 | feathers 5
train_q131 Name something you might see in the sky that would make you say "ooooh!"
fireworks 31 | shooting star 19 = comet | rainbow 15 | hot air balloon 7 = balloon | airplane 7 = plane | blimp 6 | dark clouds 6 = clouds, storm
train_q5095 Name something that's fluffy.
pillows 41 | bunnies 16 = rabbit | cotton 15 | teddy bears 11 = stuffed animals | clouds 9 | dogs 8 = puppy
train_q3877 Name something you teach children to be careful with.
scissors 29 | knives 20 | fire 19 = matches, stove | crossing the street 10 = road, crossing the road, street | glass 9 | money 7 = cash | pets 5 = animals
train_q7678 Name a wild animal you would like as a pet.
tiger 39 | lions 28 | monkey 21 | wolf 7 | bear 5 = bears
train_q9274 Name something you might have on your lap.
children 31 = kids, baby | laptop 22 = computer | dogs 19 | cats 15 = kitten | napkins 8 | blankets 5 = blanket
train_q2708 What do you do if you're eating at a friend's house, and don't like the food?
eat it anyway 33 = eat it | pretend to eat it 28 = fake it, feed it to the dog, hide it | excuse yourself 14 = leave | say "not hungry" 10 = not hungry, say you are full | be honest 9 = tell the truth
train_q3162 Name something kids look forward to.
vacation 41 = holidays, summer | christmas 29 | birthday 13 | gifts 5 = presents | recess 5 = break
train_q7702 Name a food that you hope you've got milk to go with.
cereal 60 | cookies 21 | brownies 3 | macaroni & cheese 2 = mac and cheese, macaroni | peanut butter 2 | pancakes 2 | cake 2 = chocolate cake
train_q9407 Name something measured by the spoonful.
sugar 55 | medicine 27 = cough syrup | salt 8 | coffee 4 | baking soda 2 = baking powder | vanilla 2 = vanilla extract
train_q4697 Name something that kids play in but an adult would not.
mud/dirt 43 = mud, dirt | sandbox 21 = sand | kiddie pool 13 = paddling pool | ball pit 8 | tree/playhouse 5 = tree, playhouse, treehouse | bath tub 3 = bath
train_q9731 Tell me something that can momentarily blind you.
sun 52 | bright light 30 = light, headlights | camera flash 11 = flash, camera | pepper spray 4 | love 3
train_q8549 If you moved to England name something that would take some getting used to.
british accent 43 = accent | weather 18 = rain | driving on other side 17 = driving, driving on the left | culture 12 = food, tea | time difference 4 = jet lag, time zone
train_q1597 Name something you can't wear to work at an office job.
shorts 33 | jeans 32 = denim | mini skirt 12 | bathing suit 12 = swimsuit | cap 5 = hat | sneakers 4 = trainers
train_q1031 Name something a person might do as part of spring cleaning.
clean window 41 = windows, wash windows | dusting 24 = dust | clean closet 19 = closet, wardrobe | garage sale 10 = yard sale, throw things away | clean garage 6 = garage
train_q7209 Name something you need in order to make a garden.
seeds 35 | soil 28 = dirt, earth | water cooler 15 = water, watering can | hoe 7 | shovel 5 = spade | plot of land 3 = land, space, ground
train_q3898 Name a way you might find out the news.
television 54 = tv | internet 17 = online, computer, social media | newspaper 16 | phone call 7 = phone, friend | radio 6
train_q1 After a week of camping, what luxury at home are you most excited to have again?
bed 35 | shower 25 = bath, hot water | tv 13 = television | toilet 11 = bathroom | electricity 4 = power, lights | air conditioner 4 = air conditioning | computer 3
train_q7842 Name something you might do to refresh yourself.
take a shower 58 = shower, bath | drinking water 10 = water, drink | wash face 9 = wash your face | sleep 8 = nap | brush teeth 5 = brush your teeth
dev-scraped_q3613 Name something that is blue.
the sky 53 = sky | oceans 22 = ocean, sea, water | eyes 12 | jeans 8 = denim | the smurfs 5 = smurfs
dev-scraped_q683 Name something specific people might take off before they go to bed.
clothing 48 = clothes, shirt, pants, socks | slippers 22 = shoes | glasses 8 | watch 7 | makeup 3 = make up | dentures 2 = false teeth
dev-scraped_q8113 Name something you keep in a garden shed.
spade 29 = shovel | rake 23 | lawn mower 22 = mower | garden hose 18 = hose | fertilizer 8 = plant food
train_q3251 Name something a writer uses to work.
pen 35 = pens | computer 33 = laptop | pencil 10 | paper 8 = notebook | internet 2 | lamp 2 | typewriter 2
train_q4587 Name something a hairdresser might complain about a customer.
dirty hair 31 = greasy hair, lice | the tip 27 = tip, bad tip | always moving 14 = moving, not sitting still | late 13 = being late | too picky 9 = picky
train_q5876 Name something people do while riding a rollercoaster.
scream 43 = yell | raise arms 32 = put hands up, hands up, arms up | get sick 13 = throw up, vomit | laugh 4 | close their eyes 4 = close eyes
train_q6674 Name something that always gets on your nerves.
rude people 27 = people | kids 24 = children | crying babies 18 = babies | noise 16 = loud noise | traffic 15 = cars
train_q2308 Name something people push that has wheels.
shopping cart 33 = cart, trolley | baby stroller 20 = stroller, pram, buggy | wheelbarrow 14 | lawn mower 13 | suitcase 4 = luggage | vacuum 4 = vacuum cleaner, hoover
train_q4442 Name something guests do at a wedding.
dance 37 | drink 21 = champagne | eat 17 = eat cake | cry 11 | chat 5 = talk | throw rice 4 = confetti | toast the couple 4 = toast, speech
train_q8649 Name a complaint an astronaut might have about living on the space station.
bad food 40 = food | lonely 18 = loneliness, miss family, boring | no gravity 15 = gravity, floating | no bathroom 11 = bathroom, toilet | no fresh air 5 = air | cramped 5 = small, no space | it's cold 4 = cold
train_q7952 Name a command on your remote control that you wish you could use in your daily life.
mute/ volume 33 = mute, volume, volume down | pause 26 | rewind 16 | stop 6 | fast forward 6 = skip | off/ power 5 = off, power
train_q1418 When kids don't want to go to school, name an illness that's easy for them to fake.
stomach ache 57 = stomach, tummy ache, upset stomach | sore throat 12 | fever 9 = temperature | cold 9 = cough | headache 7
train_q5315 Name a type of gymnastics move every kid knows how to do.
cartwheel 36 | somersault 33 | flip 7 = backflip | tumbling 7 = roll, forward roll | jump 4 = jumping | headstand 2 | handstand 2 = hand stand
train_q9827 Who or what would you not want to meet in the middle of a hiking trail?
bear 51 | snake 24 | criminal 12 = murderer, robber | mountain lion 5 = cougar, lion | wolf 3 | big foot 3 = bigfoot
train_q1741 Name something that grows quickly.
weeds 45 | kids 21 = children, babies | grass 15 | hair 7 | plants 4 | animals 2
train_q6502 Name something babies require a lot of.
attention 30 | milk 22 | love 14 | sleep 9 | nappies 8 = diapers | cuddles 6 = hugs | care 6 | food 3
train_q9694 Name a phrase that begins with the words, "top of the..."
morning 27 | world 19 | hill 18 | line 13 | mountain 10 | class 3
train_q4020 Poor people worry about money. What do rich people worry about?
money 69 = losing money | friends 11 = fake friends | health 10 | cars 4 = car | poor people 2 | not being happy 2 = happiness, love
train_q265 Name something you might find under a rock.
worm 30 = earthworm | ants 27 | spider 12 | dirt 11 = mud, soil | roly poly 9 = pill bug, woodlouse | slug 4 = snail
train_q1660 Name something in an office that makes a lot of noise.
telephones 40 = phone | copier 26 = photocopier, copy machine | fax machine 13 = fax | printer 10 | shredder 5
train_q4128 When you were a little kid, where did you think babies came from?
stork 56 = storks | mother's stomach 23 = mom, mommy, stomach, tummy | heaven 7 | already knew 6 | cabbage patch 3 = cabbage
dev-scraped_q6073 Name something you need in order to go sledding.
sled 42 | snow 24 | hill 12 = mountain, slope | mittens 10 = gloves | jacket 4 = coat | boots 4
train_q7318 Name something people do on ice.
skate 70 = skating, ice skating | play hockey 9 = hockey | fall down 8 = slip | ice fish 7 = fishing, ice fishing | walk 3
train_q8198 Name an instrument that can sound whiny.
violin 40 = fiddle | flute 28 | clarinet 19 | guitar 6 | saxophone 4
train_q2871 If a person is a driver for a living what specific type of vehicle might he drive?
semi truck 34 = truck, lorry | bus 25 | limo 16 = limousine | race car 11 | taxi 5 = cab
train_q5265 Name something on your car that you need to check often.
tires 37 = tyres | brakes 36 | wipers 11 = windshield wipers | the oil 10 = oil | engine 6
dev-scraped_q863 Name something a child can do to earn money.
lemonade stand 37 = sell lemonade, lemonade | mow lawn 25 = mow the lawn, cut grass | chores 21 = clean room, wash dishes | paper route 11 = deliver newspapers, newspapers | babysitting 6 = babysit
train_q2397 Name something that firemen carry that regular people don't.
fire hose 41 = hose | axe 25 = ax | oxygen tank 12 = oxygen, mask | badge 9 | ladder 8 | extinguisher 5 = fire extinguisher
train_q5180 Name something people do right after they eat.
relax 24 = rest, sit down | belch 21 = burp | brush teeth 20 | dishes 10 = wash dishes | use bathroom 9 = bathroom, toilet | loosen belt 8 = loosen pants, belt
train_q4065 Tell me where you store all your spare change.
jar 49 | piggy bank 21 | pocket 13 = pants | car 7 | purse 4 | drawer 3
train_q6878 Tell me something about a duck.
quacks 59 = quack | swims 12 = swim | webbed feet 7 = feet | waddles 7 = walks funny | bill 4 = beak | feathers 3 = feather
train_q4975 Name something people do to prevent from getting sick.
vitamins 45 = vitamin | eat 14 = eat healthy, eat well, fruit | exercise 9 | visit doctor 9 = doctor | take medicine 9 = medicine | dress warmly 6 = coat, stay warm
train_q4045 Tell me a place where it's easy to make friends.
work 30 = job, office | school 23 = class | bar 20 = pub | place of worship 15 = church | internet 6 = online | summer camp 4 = camp
train_q9317 Name an animal that has whiskers.
cat 70 | lion 8 | walrus 6 | seal 5 | tiger 4
train_q1809 Name something in the house that you shouldn't leave on when you go out.
lights 35 = light | oven 34 = stove | coffeemaker 12 = coffee pot | tv 5 = television | iron 3
train_q2508 Name something kids can do that adults can't.
play 45 | fit in small places 16 = hide, fit in small spaces | cart wheel 15 = cartwheels | nap 14 | throw tantrums 9 = tantrum, cry
dev-scraped_q4513 Name something that has springs in it.
bed 57 = mattress | couch 17 = sofa | chair 12 | pogo stick 8 = pogo | trampoline 5
train_q2572 Name something that vampires hate.
sunlight 41 = sun, light, daylight | garlic 30 | crucifix 9 = cross | wooden stakes 8 = stake | holy water 7 = water | mirrors 5 = mirror
train_q1249 Tell me something people often keep in their attic.
christmas decorations 35 = christmas tree, christmas lights, decorations | old clothes 25 = clothes | furniture 15 | boxes 9 | junk 8 = old things, trash | pictures 8 = photos
train_q2925 Name a baby farm animal that a child would probably want to keep as a pet.
piglet 37 = pig | lamb 24 = sheep | chick 19 = chicken | kid/goat 9 = goat, kid | bunny 8 = rabbit
train_q7262 Name someone who might work at a mansion.
maid 45 = cleaner, housekeeper | butler 37 | cook 5 = chef | gardener 5 | chauffeur 2 = driver
train_q5481 What is the first thing you would do if you won a million dollars?
buy a house 48 = house, mansion | buy a car 18 = car | vacation 11 = travel, holiday | shopping spree 8 = shopping | pay bills 7 = bills, debts | quit job 5 = quit, stop working
train_q7819 Name one word that people yell at the end of a performance.
bravo 69 = well done | encore 12 = more | yay 6 = yes, hooray | great 4 | boo 4
train_q8002 Name a food or drink that begins with the word "hot."
hot tamale 31 = tamale | hot chocolate 30 = chocolate | hot coffee 17 = coffee | hot dog 7 = dog | hot cross buns 6 = cross buns | hot tea 5 = tea
dev-scraped_q7383 Name an animal whose head you might see on the wall of a hunter's den.
deer 70 = stag, elk | moose 10 | bear 6 | bull 4 | raccoon 2 | antelope 2
dev-scraped_q6883 Tell me something people are sometimes said to be under.
weather 55 = the weather | influence 23 = the influence | spell 10 = a spell | pressure 7 | age 5
train_q5911 Name the vegetable that tastes the worst when it comes from a can.
peas 35 | spinach 22 | carrots 17 | corn 11 | green beans 7 | asparagus 6
train_q7511 Name a sign that your television is over 40 years old.
black and white 36 = no color | has knobs 18 = knobs, buttons | no remote control 14 = remote | doesn't work 12 = broken | small screen 8 = small | fuzzy picture 7 = bad picture, blurry | console cabinet 5 = big box, wood
train_q3196 Name an animal that's black and white.
zebra 51 | skunk 17 | panda bear 13 = panda | cow 4 | penguin 3
train_q9156 Name something you find in a bowl.
fruit 26 = apples | fish 24 | cereal 15 | soup 14 | pasta 5 = spaghetti | salad 5
train_q8755 Name a way you know your teacher is having a bad day.
yells a lot 36 = yell, shout, scream | grumpy 22 = bad mood, angry | extra homework 19 = homework | gives punishments 16 = punishment, detention | facial expression 3 = face, frown
dev-scraped_q6853 Tell me a type of work vehicle that's often seen as a children's toy.
dump truck 43 = truck | fire engine 34 = fire truck | tractor 10 | police car 6 = cop car | bulldozer 3 = digger
train_q2296 Name something people deliver for a living.
pizza 36 | mail 29 | paper 11 = newspaper | milk 6 | food 5 = groceries | furniture 5 | flowers 3
train_q4659 Name a food that comes in a box.
cereal 43 | macaroni and cheese 14 = mac and cheese, macaroni | crackers 13 | hamburger helper 5 | donuts 5 = doughnuts | popcorn 5 | pizza 5
train_q4827 Name something a cowboy might ride if he lost his horse.
donkey 40 = mule | bull 30 | motorcycle 11 = motorbike | truck 8 | train 4 | another horse 2 = horse | bicycle 2 = bike
train_q1478 Besides a clock or a watch, what in your home displays the time?
vcr 54 = video recorder | microwave 29 = microwave oven | stove 6 = oven, cooker | radio 5 | tv 4 = television
dev-scraped_q3813 Name a sound that people make involuntarily.
fart 38 = toot | cough 28 | sneeze 19 | burp 9 = belch | snore 6
train_q1477 Besides a baby, name something you might see in a crib.
blanket 35 | toys 22 | teddy 20 = teddy bear, stuffed animal | rattle 6 | pillow 5
train_q7832 Name something your body tells you to do.
sleep 40 = rest | eat 31 = drink | use bathroom 16 = bathroom, pee, go to the toilet | breathe 8 | move 5 = exercise
train_q6568 Name an animal that moves its tail a lot.
dog 65 | cat 25 | monkey 3 | cow 2 | horse 2 = horses
train_q1567 Name something you try to avoid doing when posing for a photo.
closing eyes 35 = blink, blinking | smiling 22 = smile | laughing 12 = laugh | sneezing 10 | frowning 8 = frown | moving 6 | slouching 5 = slouch
train_q4984 Name a decoration people put outside their house at Christmas.
lights 36 = christmas lights | wreath 33 | santa 14 = santa claus | nativity scene 6 = manger | snowman 5 | tree 2 = christmas tree
train_q2737 What is the first thing people do if they encounter a bear in the woods?
run away 55 = run | scream 21 = yell | freeze 16 = play dead, stand still | hide 4 | shoot it 3 = shoot
dev-scraped_q5373 Name something that you flip.
pancakes 35 = pancake | coin 34 | eggs 12 = egg | cards 7 = pages | lid 4 = light switch
train_q8005 Name something that people typically trip over.
cables 31 = wires, cords, rope | shoes 28 = feet, shoelaces | carpet 15 = rug | toys 10 | pets 9 = dog, cat | stairs 7 = steps
train_q4386 Name a reason why a kid might not trick or treat.
scared 46 = afraid, fear | sick 24 = ill | too old/young 23 = too old, too young | no costume 3 = costume | bad weather 3 = rain, weather
train_q170 Name a specific food that you eat a lot of when you're on a diet.
salad 58 = lettuce | celery 7 | oranges 7 | carrots 7 | apple 6 = apples | broccoli 6
train_q1054 Name an animal that might be described as majestic.
lion 52 | horse 19 | eagle 13 | tiger 9 | unicorn 7 = unicorns
train_q9597 Name something you would not want to happen while stuck in traffic.
need the bathroom 45 = bathroom, need to pee, toilet | run out of gas 21 = out of gas, no gas | break down 18 = car breaks down | car accident 11 = accident, crash | flat tire 5 = flat tyre
train_q4440 Name a food you wouldn't eat with a fork.
soup 37 | french fries 17 = chips, fries | cereal 9 | ice cream 8 | pizza 7 | hamburger 7 = burger | chicken 7
train_q3955 Name somewhere children love going that adults don't.
park 42 = playground | amusement park 22 = disneyland, theme park | chuck e cheese 20 = pizza place | petting zoo 11 = zoo | arcades 5 = arcade
train_q7210 Name a rule a parent might have for when their child goes swimming.
no diving 33 = diving | no running 29 = running | lifejacket/floaties 14 = life jacket, floaties, armbands, life vest | hour after eating 8 = wait after eating, no eating | no deep water 8 = stay in the shallow end, deep water | stay supervised 7 = supervision, stay with adult
train_q7039 At the grocery store, name something a kid is told not to do.
run ahead 42 = run, run around, run away | touch anything 24 = touch, do not touch | steal 14 | scream/cry 9 = scream, cry, yell | beg for junk food 4 = ask for candy, candy | eat food 4 = eat
train_q4949 Name something that only works with strings attached.
puppet 52 = marionette | guitar 19 | violin 13 | yo-yo 4 = yoyo | kite 4
train_q2678 Tell me something you can never find when you need it.
keys 55 = key | remote control 21 = remote | pen 12 | police officer 7 = cop, police | flashlight 5 = torch
train_q2974 Name a food served in an elementary school cafeteria.
pizza 46 | meatloaf 21 | jell o 10 = jello | fries 7 = french fries | chicken nuggets 4 = nuggets, chicken | hot dogs 3 | hamburgers 3 = burger
train_q7474 Name something you try to avoid getting sand in while at the beach.
shoes 30 | car 22 = vehicle | hair 15 | bathing suit 14 = swimsuit | food 11 = sandwich | eyes 7
train_q4811 Name a reason you might go without TV for a week.
broken tv 31 = tv broke, tv broken | cable/power out 16 = power cut, no power, power outage, no cable | punishment 16 = punished, grounded | on vacation 15 = vacation, camping | unpaid electric bill 6 = did not pay the bill | nothing good on 4 = nothing on, boring | gave up for lent 4 = lent, religion
train_q5670 If you had no teeth, tell me a food you couldn't eat anymore.
corn on the cob 35 = corn | apples 23 = apple | steak 18 | candy 12 | ribs 10 = meat
train_q3722 Name something that goes up and down.
elevator 58 = lift | seesaw 16 = see saw, teeter totter | yoyo 11 = yo yo | thermometer 5 | ball 4 = balls | airplane 2 = plane
train_q2324 Name something about a person that makes him or her look evil.
shifty eyes 50 = eyes | pointy eyebrows 16 = eyebrows | smile 10 = evil smile, grin | frown 8 = angry face | teeth 5 = sharp teeth | attitude 2
train_q670 Name something people do to relax.
read 34 = book | bathe 26 = bath, take a bath | watch tv 16 = tv | sleep 10 = nap | listen to music 9 = music | spa 5 = massage
train_q6222 Name something a kid might be afraid of.
the dark 44 = darkness | monsters 30 | ghosts 8 | dogs 7 = dog | spiders 6 = bugs | clowns 5 = clown
train_q5084 Name something that changes as kids get older.
height 28 = size, get taller | voice 25 | looks 12 = appearance, face | attitude 11 = behavior | hair 9 | age 8 | clothes 7 = clothes size
train_q2236 Name a sport that needs ice.
hockey 51 = ice hockey | figure skating 27 = ice skating, skating | curling 11 | bobsled 6 = bobsleigh | luge 5 = sledding
train_q347 Name something people do to keep warm in the winter.
snuggle 28 = cuddle, hug | drink hot cocoa 25 = hot chocolate, hot drink | build a fire 25 = fire, fireplace | turn up heat 7 = heating, heater | wear a coat 7 = coat, dress warm | exercise 4 | blanket 3 = blankets
train_q8612 Name a good place to spend the day when it's raining outside.
home 37 = house, bed | movie theatre 28 = cinema, movies | mall 17 = shopping, shops | library 11 | museum 3 | gym 3
train_q8210 Name the first thing a teenager does when he gets home from school.
eat 62 = snack | drop books 12 = drop bag | gets on the phone 10 = phone, call friends | turns on the tv 8 = tv, watch tv | kicks shoes off 2 = take shoes off | play on the computer 2 = computer, play games
train_q4468 Name an animal that travels in groups.
birds 37 = geese | wolves 19 | fish 17 | lions 12 | elephant 9 = elephants | deer 4
train_q2531 Name a place where you would not want to keep your toothbrush.
toilet 46 = in the toilet, bathroom | on the floor 18 = floor | in the kitchen 15 = kitchen | purse 8 = bag | pocket 7 | garage 6
train_q4454 Name something you would find in a weather forecaster's closet.
umbrella 48 = umbrellas | 3 piece suit 14 = suit | rain jacket 13 = raincoat | winter coat 10 = coat | map 5 | pointer 3 = stick
train_q5732 Name something you'd find washed up on the beach.
sea shells 38 = shells | whale 20 | message in a bottle 13 = bottle | fish 12 | seaweed 11 | trash 4 = garbage, plastic
train_q294 Name something you can see at a kids birthday party.
balloons 28 = balloon | clown 26 | cake 22 | kids 6 | inflatable jumping 6 = bouncy castle, bounce house | barney 2 | party hat 2 = hat
dev-scraped_q9813 What might a mail carrier keep on hand to deal with unfriendly dogs?
mace 43 = spray, pepper spray | stick 23 | treats 16 = food, dog biscuit | bone 8 | meat 5 | whistle 3
dev-scraped_q8853 Name something you'd find at most amusement parks. (More specific than "rides").
roller coasters 52 | cotton candy 11 = candy floss | ferris wheels 11 = big wheel | merry go round 6 = carousel | concession stands 5 = food stand, food | crowds 5 = people | kids 3 = children
train_q191 Name something cats have that people don't.
tails 22 = tail | nine lives 21 = 9 lives | fur 19 | whiskers 13 | 4 feet 12 = 4 legs, four legs, paws | claws 6
train_q3710 Name something capable of destroying a city.
bomb 40 | hurricane 32 | tsunami 12 | earthquake 7 = quake | fire 5 = fires | godzilla 4
train_q1560 Name something Hawaii is known for.
beaches 37 = beach | luau 15 | volcanos 13 | hula dancers 11 = hula, dancing | leis 9 = flower necklace | pineapples 8 | islands 6 = island
train_q217 Name something you wouldn't want to happen when you're in the bathtub.
slip 30 = fall | appliance falling in 22 = electrocution, hair dryer | phone ring 15 = phone, phone ringing | power goes out 15 = lights go out, blackout | doorbell 5 = somebody at the door | fall asleep 4 = sleep
train_q5830 Name something you know about the Easter Bunny.
carries eggs 45 = eggs | hops 15 = hop, hopping | some don't believe 15 = not real, fake | white 15 | brings candy 6 = chocolate, candy
train_q6809 Name something you might find right next to the bathtub.
soap 26 | toilet 24 | mat 13 = bath mat, rug | towel 12 | towel rack 8 = towel rail | sink 5
train_q3090 Name a place where you may have to stand for a long time.
bank 23 | dmv 21 = license office | concert 15 | bus stop 14 | amusement park 8 = theme park | work 7 = job | grocery checkout 7 = checkout, supermarket, grocery store
train_q195 Name a vegetable that is not green.
carrot 32 | corn 28 | pumpkin 12 | potato 9 | beet 8 | cauliflower 7 | eggplant 4 = aubergine
train_q1059 Name something in your house that you hate to clean.
bathroom 38 = toilet | stove 24 = oven | floors 15 | windows 11 | refrigerator 7 = fridge | dirty dishes 5 = dishes
train_q6948 What might you find inside a book that tells you it was meant for children?
pictures 65 = drawings | animal characters 11 = animals | princess 7 | once upon a time 4 | pop up pages 4 = pop up | small words 3 = big letters, simple words
train_q5798 Name something you're supposed to do with both hands but people often use just one.
drive 49 = driving | eat 24 | type 17 = typing | clap 5 | ride a bike 3 = cycling
train_q5441 Tell me something you would hate to see in a restaurant.
hair in food 41 = hair | cockroach 27 = cockroaches, bugs | ants 18 | mice 9 = rats, mouse | dirty 5 = dirt
dev-scraped_q5713 Name something a puppy likes to chew on.
bone 48 | shoes 39 | furniture 4 = chair legs | toys 4 | food 2 | ball 2 = balls
train_q304 Name something a leprechaun would have made for himself out of gold.
necklace 21 | shoes 20 | hat 19 | ring 15 | clover 8 | pot 8 = pot of gold | teeth 5 = tooth
train_q598 Name something kids want to do over and over when they first learn it.
ride bike 33 = riding a bike, bike | talk 25 | walk 16 | swim 11 | tie shoes 8 = tie shoelaces | read 7
train_q2698 What would a pirate need to do in order to look presentable for a job interview?
shave 34 = beard | remove eye patch 21 = eye patch, take off eye patch | cut hair 19 = haircut | change clothes 8 = new clothes, wear a suit | shower 7 = bath, wash | leave parrot home 4 = parrot
train_q2187 Name something that breaks easily.
glass 53 | eggs 13 = egg | heart 10 | potato chips 8 = chips, crisps | twigs 6 = sticks
train_q302 Name something people do to help them stay awake when they are tired.
drink coffee 61 = coffee | take a pill 7 | exercise 6 = workout, walk | get cool air 6 = fresh air, open window | listen to radio 5 = radio, music | eat 4 | drink soda 3 = soda, coke
dev-scraped_q1503 Instead of magazines, name something you wish your dentist's waiting room had.
tv 37 = television | video games 20 | toys 13 | books 11 | snacks 9 = food | music 6
train_q9672 Name someplace in the house where people hide their money.
under mattress 65 = mattress, under bed | freezer 11 = fridge | drawer 8 | vault 3 = safe | coffee can 3 = jar
dev-scraped_q9403 Name something parents tell their kids not to do so loudly.
talk 57 = yell, speak | play 15 | eat 9 | laugh 4 | watch tv 4 = tv | burp 3 = belch
train_q9294 Name a public place where it's OK to scream.
amusement park 31 = theme park, roller coaster | rock concert 24 = concert | playground 18 | movie theater 17 = cinema | sports event 5 = stadium, football game | spookhouse 3 = haunted house
train_q8928 Name an animal with a fluffy tail.
rabbit 41 = bunny | cat 19 | squirrel 14 | husky/dog 12 = husky, dog | fox 7 | skunk 4
train_q4602 Name something children often catch.
illness 54 = cold, flu, sickness | ball 17 | bugs/ butterflies 16 = bugs, butterflies | fish 8 | frogs 3
train_q2318 Name something you'd hate to be in when it breaks down.
car 57 | airplane 19 | boat 6 = ship | elevator 5 = lift | bus 5 | subway/train 5 = subway, train
`;

export function parseSurveys(text: string): Survey[] {
  const lines = text.trim().split('\n');
  return lines.flatMap((line, i) => {
    if (i % 2) return [];
    const [id] = line.split(' ', 1);
    const answers = (lines[i + 1] ?? '').split(' | ').flatMap((part) => {
      const [, answer, count, also] = /^(.+?) (\d+)(?: = (.*))?$/.exec(part) ?? [];
      return answer ? [{ text: answer, count: Number(count), also: also?.split(', ') ?? [] }] : [];
    });
    return [{ id, question: line.slice(id.length + 1), answers }];
  });
}

export const SURVEYS = parseSurveys(TEXT);
