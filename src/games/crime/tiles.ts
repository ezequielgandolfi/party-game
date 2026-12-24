export type TileKind = 'cause' | 'place' | 'other';

export interface Tile {
  id: string;
  kind: TileKind;
  title: string;
  options: string[];
  /** What virtual players connect with each option, as in `cards.ts`. */
  tags: string[][];
}

/** One option per part: "text:tags". An option has 17 characters at most, so that six of them fit on a page. */
const tile = (id: string, kind: TileKind, title: string, options: string): Tile => {
  const parts = options.split('|').map((o) => o.split(':'));
  return { id, kind, title, options: parts.map(([text]) => text.trim()), tags: parts.map(([, tags]) => tags.trim().split(' ')) };
};

export const TILES: Tile[] = [
  tile('cause1', 'cause', 'Cause of death', 'Loss of air:air soft cloth wet|A heavy blow:heavy metal wood big|A sharp edge:sharp glass animal|Poison:poison drink food sick|A terrible shock:electric scary loud funny|Pure bad luck:fast small round toy'),
  tile('cause2', 'cause', 'Cause of death', 'Flattened:heavy big|Squeezed:air long cloth|Pierced:sharp small|Upset stomach:food drink poison sick|Burnt or frozen:hot cold electric|A silly accident:funny toy fast wet sport'),
  tile('cause3', 'cause', 'Cause of death', 'Too fast:fast sport sharp wheel|Too slow:poison slow sick air|Too hot:hot electric food|Too cold:cold wet ice|Too heavy:heavy big metal|Too frightening:scary loud animal'),
  tile('cause4', 'cause', 'Cause of death', 'It hit something:heavy metal wood sport|It cut something:sharp glass|It got inside:poison food drink small|It got around:long air cloth|It bit or stung:animal poison electric|It just happened:funny toy fast plant'),

  tile('place1', 'place', 'Scene of the crime', 'Kitchen:kitchen food hot|Bathroom:bath wet clean|Bedroom:bed soft love|Garden:garden plant animal|Office:office paper money|Cellar:old dirty cold drink'),
  tile('place2', 'place', 'Scene of the crime', 'Theatre:music mask party fashion|Restaurant:food drink rich|Hospital:medical sick clean|School:school toy paper|Church:holy old candle quiet|Hotel:bed travel bath'),
  tile('place3', 'place', 'Scene of the crime', 'Beach:sea hot wet|Forest:plant wood animal|Farm:animal garden food dirty|Mountain:cold sport big|Playground:toy school funny|Ship:sea travel metal'),
  tile('place4', 'place', 'Scene of the crime', 'Station:travel fast machine|Museum:old rich quiet|Supermarket:food cheap clean|Gym:sport body smelly|Library:paper quiet school|Factory:machine loud metal tool'),
  tile('place5', 'place', 'Scene of the crime', 'Dining room:food drink party|Attic:old cloth dirty bug|Garage:tool machine wheel dirty|Balcony:sky plant air|Laundry room:cloth wet clean|Nursery:toy small soft'),
  tile('place6', 'place', 'Scene of the crime', 'Zoo:animal smelly scary|Airport:travel sky new|Bank:money secret metal|Circus:funny party music mask|Casino:money rich party|Hairdresser:body fashion bath'),
  tile('place7', 'place', 'Scene of the crime', 'Castle:old rich big|Night club:music loud party|Swimming pool:wet sport plastic|Flea market:old cheap cloth|Bakery:bread sweet hot food|Police station:metal secret office'),

  tile('weather', 'other', 'Weather', 'Heavy rain:wet umbrella dirty|Snow:cold soft quiet|Hot sun:hot bright sea|Strong wind:air sky fast|Thick fog:quiet secret scary|Thunder:loud electric scary'),
  tile('noise', 'other', 'What the neighbours heard', 'A loud bang:loud heavy hot|A splash:wet drink sea|A scream:scary sharp animal|Music:music party|A long buzz:electric machine bug|Nothing at all:quiet soft paper poison'),
  tile('smell', 'other', 'Smell in the room', 'Old cheese:smelly food old|Flowers:plant love|Smoke:hot candle bomb|Wet dog:animal wet dirty|Clean laundry:clean cloth bath|Money:money rich metal'),
  tile('job', 'other', "The victim's secret job", 'Spy:secret small electric|Cook:food kitchen hot|Clown:funny party toy|Doctor:medical sick body clean|Gardener:garden plant dirty|Pop star:music fashion loud'),
  tile('meal', 'other', 'Last meal', 'Seafood:sea animal wet|A sweet dessert:sweet soft party|Only vegetables:plant garden|Burnt food:hot dirty|Only drinks:drink glass|Bin leftovers:dirty old cheap smelly'),
  tile('mood', 'other', 'Mood of the scene', 'Romantic:love soft candle|Ridiculous:funny toy|Creepy:scary old bug|Elegant:rich fashion quiet|Festive:party bright sweet music|Boring:office paper slow'),
  tile('time', 'other', 'Time of death', 'Breakfast:food drink kitchen|Office hours:office machine paper|Tea time:sweet drink old|Dinner:food party rich|Bedtime:bed soft quiet|Midnight:secret scary dark'),
  tile('season', 'other', 'It felt like', 'Christmas:cold party candle sweet|Summer holiday:sea hot travel|A school day:school paper pen|A wedding:love party rich fashion|A funeral:old quiet holy|A house move:big heavy box cloth'),
  tile('scene', 'other', 'State of the room', 'Very tidy:clean quiet small|Soaking wet:wet sea|Sticky:sticky sweet food|In pieces:glass loud big|Dusty:old dirty paper|Full of hair:animal body soft'),
  tile('touch', 'other', 'It felt', 'Soft:soft cloth hair|Cold and hard:cold metal glass|Slippery:wet clean fish|Prickly:sharp plant|Warm:hot animal electric|Rough:wood dirty old rope'),
  tile('size', 'other', 'Size of the trouble', 'Fits in a pocket:small coin|Fits in a handbag:fashion clean paper|Fits on a table:kitchen food round|Needs two hands:heavy long|Needs a van:big machine|Impossible to say:air wet smelly secret'),
  tile('colour', 'other', 'Main colour', 'Red:love hot party|Green:plant garden old|Blue or white:cold sea clean paper|Brown:wood dirty animal|Gold or silver:metal rich bright|Every colour:toy party fashion'),
  tile('price', 'other', 'What it cost', 'Nothing:dirty paper body plant|Pocket money:toy cheap small sweet|A normal price:kitchen tool cloth|A month of pay:electric machine new sport|A fortune:rich old money|A friendship:love secret animal'),
  tile('news', 'other', 'Page in the newspaper', 'Sport:sport fast|Food and drink:food drink|Fashion:fashion body|Science:electric machine medical|Animals:animal bug|Business:money office'),
  tile('film', 'other', 'The film about it', 'A comedy:funny toy cheap|A horror film:scary bug sharp|A love story:love flower quiet|An action film:fast loud bomb|A cartoon:animal toy sweet|A documentary:old paper medical slow'),
  tile('police', 'other', 'What the police needed', 'A mop:wet dirty sticky|A vet:animal|A ladder:sky big long|A dictionary:paper school secret|Earplugs:loud music|A snack:food sweet'),
  tile('killer', 'other', 'The murderer must be', 'Strong:heavy big sport|Patient:slow quiet poison|Rich:rich money|Clumsy:glass funny dirty wet|Clever:electric secret school medical|Very hungry:food kitchen'),
  tile('plan', 'other', 'The plan', 'Years of work:old slow love|Made last night:bed drink dirty|Found on a list:paper cheap kitchen|From a film:scary mask bomb|No plan at all:fast funny animal|A perfect plan:clean secret quiet'),
  tile('reason', 'other', 'The real reason', 'Love:love flower ring|Money:money rich|Hunger:food sweet|Bad music:music loud|Revenge:secret old sharp|A lost game:sport toy party'),
  tile('owner', 'other', 'It could belong to', 'A child:toy school small sweet|A grandmother:old cloth soft bed|A sailor:sea rope travel|A businessman:office money new|A nurse:medical clean|A farmer:animal garden dirty'),
  tile('clothes', 'other', 'What the victim wore', 'Pyjamas:bed soft|Evening dress:party rich fashion|Sports clothes:sport fast|A uniform:metal office medical|A swimsuit:sea wet bath|An odd costume:mask funny animal'),
  tile('words', 'other', 'Last words', '"That tickles":soft small hair bug|"Is it hot here?":hot electric candle|"Good dog":animal|"Nice present":party box ribbon love|"I can fix it":tool machine electric|"What a smell!":smelly dirty old'),
  tile('expert', 'other', 'An expert would call', 'A plumber:wet bath metal|An electrician:electric bright|A baker:food hot sweet|A priest:holy scary old|A dentist:body small sharp|A librarian:paper quiet book'),
  tile('museum', 'other', 'It belongs in', 'A museum:old rich|A rubbish bin:dirty cheap smelly|A toy shop:toy funny|A toolbox:tool metal small|A fridge:food cold drink|A wardrobe:cloth fashion shoe'),
  tile('letter', 'other', 'Report from the lab', 'Alive, or was:animal plant body|Man-made:plastic machine electric|Smells odd:smelly food|Shines:bright metal glass rich|Leaks:wet drink sticky|Burns well:paper wood cloth candle'),
  tile('speed', 'other', 'How long it took', 'A second:fast sharp loud electric|A minute:heavy air|An hour:hot wet drink|All night:bed quiet party|A week:slow poison sick plant|Since 1950:old holy'),
  tile('sound', 'other', 'If you drop it', 'Crash:glass|Clang:metal|Thud:heavy wood book|Splat:food wet sticky|Boing:toy ball plastic|It runs away:animal bug'),
  tile('where', 'other', 'Easiest to find', 'In the ground:plant dirty bone|On a head:hair hat fashion body|On a table:food drink paper|On a wall:clock electric old|In a bag:small money travel|Outside:sky wheel garden big'),
  tile('gift', 'other', 'A good gift for', 'Your boss:office rich drink|Your enemy:poison scary smelly dirty|Your love:love flower sweet|A child:toy small funny|A traveller:travel fast|Nobody:old sick body cheap'),
];

/** How well an option fits a card, for those who can only compare words. */
export const fit = (card: { icon: string; tags: string[] }, tile: Tile, option: number) =>
  tile.tags[option].filter((t) => t === card.icon || card.tags.includes(t)).length;
