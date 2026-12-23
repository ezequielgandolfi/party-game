export interface Word {
  id: string;
  /** Any 9-year-old knows it. */
  easy: boolean;
}

const EASY = `
apple arm baby back ball balloon banana band bank barn basket bat bath beach bear beard bed bee bell belt bike bird
birthday blanket boat bone book boot bottle bowl box boy brain bread bridge broom brush bubble bucket bug bus butter
button cake camel camera camp candle candy cap car card carpet carrot castle cat cave chair chalk cheese cherry chicken
chimney chocolate circle circus clock cloud clown coat coffee coin comb cookie corn cow crab crayon crown cup curtain
desert desk diamond dinosaur doctor dog doll dolphin door dragon dress drum duck eagle ear egg elephant engine eye
face fairy fan farm feather fence finger fire fish flag flower fly foot forest fork fox frog fruit game garden ghost
giant giraffe glass glove glue goat gold grape grass guitar hair hammer hand hat heart hen hill hole honey hook horn
horse hospital house ice island jacket jam jelly jewel juice jungle key king kitchen kite knee knife knight ladder lake
lamp leaf leg lemon letter light lion lip lock magnet map market mask milk mirror money monkey monster moon mountain
mouse mouth mud mushroom music nail neck needle nest net night nose nurse nut ocean octopus onion orange owl paint
panda pants paper park parrot party pea peach pear pen pencil penguin phone piano picnic pig pillow pilot pirate pizza
plane planet plate pocket police pool potato present prince princess pumpkin puppet puzzle queen rabbit rain rainbow
ring river road robot rock rocket roof room rope rose ruler salt sand sandwich school scissors sea seed shadow shark
sheep shell ship shirt shoe shop shower skirt sky sleep slide smile smoke snail snake snow soap sock sofa soup space
spider spoon spring square stairs stamp star stone storm story strawberry sugar suitcase sun swan sweater swing sword
table tail taxi teacher tear teeth tent thumb ticket tiger toast toe toilet tomato tooth towel tower toy tractor train
treasure tree triangle truck trumpet turtle umbrella unicorn vampire violin volcano wall watch water wave web whale
wheel whistle wind window wing winter witch wizard wolf wood worm zebra zoo
`;

const HARDER = `
actor agent air alarm alien amazon anchor angel antenna arch army atlantic atom axe bacon badge ballet bar bark base
battery beam berry bill bishop block board bolt bomb bond boss bow boxer brick bride brush bulb bull button cabin cable
capital captain cast cell cellar century chain champion change charge chef chess chest china choir church cinema cliff
cloak club coach code cold comic compass concert conductor contract copper cotton court cover craft crane crash cricket
cross current cycle dance date deck degree detective dice disk draft drill driver dust dwarf echo egypt embassy energy
europe factory fall fever field figure film filter flute force fountain france fuel funeral gas gear genius germany
glacier grace green greece ground guard hawk helmet hero hollywood hood hotel iron ivory jack jet journal judge jupiter
kiwi laser law lawyer lead league legend lens limousine line link log london luck lunch magazine marble march mars
marathon master match medal medicine mercury meter microscope mine mint missile model mole moss mug museum needle
network newspaper novel nurse oil olympus opera orbit order organ oven palm paris parachute part passport paste pepper
perfume phoenix pie pin pipe pit pitch plastic platform play plot point pole port post pound press prison pyramid
racket radio ray record recipe revolution rome root row saddle satellite saturn scale scientist screen seal server
shadow shoot sign silk silver singer sink skeleton slip soldier soul spell spike spine spot spy stadium staff state
statue steam steel stick stock straw stream strike string studio submarine subway suit switch tablet tap target
telescope temple theatre thief throne tie tiles time tin tokyo torch track trade trap trip trunk tube tunnel tutor
vacuum van vault veil venus vet virus wagon waiter war washer wax wedding well whip wire yard yoghurt
`;

const list = (text: string) => text.trim().split(/\s+/);
const easy = new Set(list(EASY));

export const WORDS: Word[] = [
  ...[...easy].map((id) => ({ id, easy: true })),
  ...[...new Set(list(HARDER))].filter((id) => !easy.has(id)).map((id) => ({ id, easy: false })),
];
