/** Secret words, always a single one. Any 9-year-old knows the easy ones. */
const list = (text: string) => text.trim().split(/\s+/).map((id) => ({ id }));

export const EASY = list(`
airport ambulance anchor ant astronaut autumn avocado axe baker balcony bandage barbecue bark basement basketball
battery beak beaver beehive binoculars biscuit blackboard blizzard blueberry bodyguard bone bonfire bowling bracelet
brick broccoli bruise buffet bulldozer burger butterfly cactus calendar canoe captain caravan carnival carpet cartoon
cave ceiling chain champion chef chess chimney cinema clown coconut compass costume cough cowboy cradle crocodile
crossword cucumber curtain dentist desert detective diary dictionary dinosaur diver donkey dragon drawer dream earring
earthquake echo elbow elevator envelope escalator farmer firefighter fireworks flamingo flood footprint fossil freckle
freezer funeral garage garlic ghost giant glacier glue goalkeeper gorilla graffiti grandmother gravity hairdresser
hammock handcuffs headache hedgehog helicopter helmet hiccup hippo homework honeymoon hurricane iceberg igloo iron
island janitor jealous jellyfish jigsaw juggler jungle kangaroo karate kennel ketchup kidnap kitten ladder laundry
lava lawyer lemonade library lifeguard lighthouse lightning lizard lobster lullaby magician magnet marathon mattress
maze mermaid microphone microwave midnight millionaire mirror moustache mosquito muscle museum necklace neighbour
nightmare noodle nurse orchestra ostrich oven pancake parachute parrot passport peacock penguin pepper perfume picnic
pillow pilot pineapple pirate pocket popcorn postman prison puddle puppet pyramid quicksand rainbow referee restaurant
robot rollercoaster saddle sandcastle satellite scarecrow scarf seatbelt secret shadow shampoo shipwreck shower
skateboard skeleton slippers snail sneeze snore snowman spaghetti spy squirrel statue submarine suitcase sunburn
sunglasses swimmer telescope thief thunder tiptoe toilet toothbrush tornado tortoise tourist traffic treasure tunnel
twins umbrella uniform vampire vegetarian volcano waiter wallet waterfall wedding werewolf whale whisper wizard
xylophone yawn yoghurt zebra zip zombie
`);

export const HARDER = list(`
accident accountant addiction advice alibi allergy ambition anniversary apology applause appetite archive argument
atmosphere auction audience bankruptcy bargain beard blackmail boredom bribe budget burglar bureaucracy camouflage
candidate cannibal caterpillar celebrity ceremony champagne chaos charity charm coincidence complaint compliment
compromise confession conscience conspiracy courage coward crisis curiosity curse deadline democracy deposit diet
diplomat disaster discount disguise divorce dynasty eclipse election embarrassed emergency empire evidence evolution
excuse exhausted exile expert explosion extinct failure fashion fever fiction fingerprint forecast forgery fragile
freedom friendship gambler gossip gratitude greedy guilty habit hangover harvest heir hostage hypnosis illusion
imagination immune inflation inheritance insomnia insult insurance interview invention invoice irony jury justice
karma legend luck luxury manners mascot mayor memory migraine miracle mood motive mystery myth negotiate nostalgia
oasis obsession optimist orphan outlaw overtime paperwork paradise parasite patience pension permission pessimist
philosopher plumber poison politician portrait prejudice pride profit promise promotion prophecy protest punishment
quarantine queue rebellion receipt recipe refund regret rehearsal reputation retirement revenge revolution ritual
rumour sacrifice sarcasm scandal scapegoat security selfish signature silence souvenir stubborn stunt suburb
superstition surgeon surprise suspicious tax temptation therapy tradition traitor translator trend trophy umpire
undercover vaccine vanity veteran victim villain volunteer warranty weather whistleblower wisdom witness
`);
