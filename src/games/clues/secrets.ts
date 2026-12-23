export interface Secret {
  id: string;
  text: string;
  category: string;
  /** Other answers that also count. */
  also: string[];
  /** Something that a child knows and can explain. */
  easy: boolean;
}

/** One line per category. "=" adds an answer that also counts, and "*" marks a secret for adults. */
const SECRETS_BY_CATEGORY: Record<string, string> = {
  Animal: `elephant; giraffe; penguin; crocodile=alligator; octopus=squid; kangaroo; hedgehog=porcupine; butterfly; snail; parrot; shark;
    dinosaur=t rex; frog=toad; owl; monkey=ape,gorilla; spider; whale; flamingo; turtle=tortoise; bee=wasp; camel; bat; crab=lobster; goldfish=fish;
    chameleon*; sloth*; mosquito=fly; polar bear=bear; worm=earthworm; chicken=hen,rooster; skunk*; caterpillar`,
  Food: `pizza; spaghetti=pasta,noodles; ice cream; popcorn; banana; pancake=crepe; chocolate; cheese; watermelon=melon; hamburger=burger,cheeseburger;
    sandwich; soup; honey; egg; broccoli; birthday cake=cake; ketchup=tomato sauce; lemon; carrot; doughnut=donut; sushi*; garlic*;
    chewing gum=gum,bubble gum; candy floss=cotton candy; marshmallow; mustard*; pineapple; peanut butter; onion*; coconut; toast=bread; pickle*`,
  Place: `beach; school=classroom; hospital; zoo; castle; desert; volcano; cinema=movie theatre,movie theater,movies; supermarket=grocery store,shop,store; farm;
    airport; library; island; jungle=rainforest,forest; moon; playground; swimming pool=pool; museum; pyramid=pyramids,egypt; lighthouse; prison=jail;
    haunted house; train station=station; circus; cave; bathroom=toilet,washroom,restroom; dentist=dentist office; elevator*=lift; car park*=parking lot,parking; gym*; hotel*; waterfall`,
  Job: `firefighter=fireman; teacher; doctor=nurse; pirate; astronaut; chef=cook,baker; police officer=policeman,police,cop; clown; king; magician=wizard;
    farmer; pilot; hairdresser=barber; knight; detective=spy; singer; lifeguard; ninja; postman=mail carrier,mailman; vampire hunter; football player=footballer,soccer player;
    plumber*; judge*; lawyer*; referee*; babysitter=nanny; dancer=ballerina; scientist; electrician*; politician*=president; bus driver=driver; photographer*`,
  'Thing at home': `toothbrush; fridge=refrigerator; pillow; umbrella; vacuum cleaner=vacuum,hoover; mirror; alarm clock=clock; toilet paper; washing machine=washer;
    television=tv; bathtub=bath; scissors; candle; blanket=duvet; key=keys; lamp=light,light bulb; soap; spoon; remote control=remote; stairs=staircase;
    teddy bear=teddy,stuffed animal; phone=mobile phone,cell phone,telephone; toaster; sofa=couch; hairbrush=comb,brush; rubbish bin=bin,trash can,garbage can,garbage; carpet*=rug;
    microwave*; curtain*=curtains; ironing board*=iron; doorbell; glasses=sunglasses`,
  'Thing outside': `rainbow; snowman; bicycle=bike; traffic light=traffic lights; tree; cloud; swing; tent; helicopter; submarine; train; kite; balloon=hot air balloon;
    rocket=spaceship; campfire=fire,bonfire; puddle; trampoline; scarecrow; lightning=thunder,thunderstorm,storm; bridge; ambulance; tractor; roller coaster;
    sun; skateboard; boat=ship; anchor*; windmill*=wind turbine; statue*; flag*; fountain*; motorcycle=motorbike`,
  Activity: `sleeping=sleep; swimming=swim; dancing=dance; fishing; skiing=snowboarding; homework=doing homework; hide and seek; birthday party=birthday,party; camping; football=soccer;
    basketball; painting=drawing; haircut=getting a haircut; brushing teeth=brushing your teeth; cooking=baking; tickling=tickle; pillow fight; treasure hunt; climbing=rock climbing;
    skydiving*=parachuting; wedding*=marriage; karaoke*=singing; gardening*; yoga*; bowling; karate=judo; sneezing=sneeze; snoring=snore; juggling; moving house*=moving; shopping; video games=gaming,video game`,
  'Story thing': `dragon; ghost; mermaid; robot; unicorn; zombie; witch; vampire=dracula; superhero=superman,batman; princess=queen; santa claus=santa,father christmas;
    alien; giant; magic wand=wand; treasure chest=treasure; flying carpet=magic carpet; monster; mummy; crystal ball*; time machine; tooth fairy=fairy; easter bunny=easter rabbit;
    werewolf; crown; genie*=genie lamp; poison apple=poisoned apple,apple; magic potion=potion; troll*; invisible cloak*=invisibility cloak; loch ness monster*=nessie; snow white*; cinderella`,
};

export const SECRETS: Secret[] = Object.entries(SECRETS_BY_CATEGORY).flatMap(([category, list]) =>
  list.split(';').map((entry) => {
    const [name, also = ''] = entry.trim().split('=');
    const text = name.replace('*', '');
    return { id: text, text, category, also: also.split(',').filter(Boolean), easy: !name.includes('*') };
  }));
