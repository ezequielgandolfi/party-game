const THREE = `
ace act add ado age ago aid ail aim air ale all and ant any ape apt arc are ark arm art ash ask ate awe axe
bad bag ban bar bat bay bed bee beg bet bib bid big bin bit boa bog bow box boy bud bug bun bus but buy bye
cab can cap car cat cob cod cog cop cot cow coy cry cub cue cup cut dab dad dam day den dew did dig dim din dip doe dog don dot dry dub due dug dye
ear eat ebb eel egg ego elf elk elm end era eve ewe eye fan far fat fax fed fee few fig fin fir fit fix flu fly foe fog for fox fry fun fur
gap gas gel gem get gig gin god got gum gun gut guy gym had ham has hat hay hem hen her hey hid him hip his hit hog hop hot how hub hue hug hum hut
ice icy ill imp ink inn ion its ivy jab jam jar jaw jet jig job jog joy jug keg key kid kin kit
lab lad lag lap law lax lay led leg let lid lie lip lit log lot low mad man map mat may men met mix mob mop mow mud mug mum
nag nap net new nil nip nod nor not now nun nut oak oar oat odd off oil old one opt orb ore our out owe owl own
pad pal pan paw pay pea peg pen pep per pet pew pie pig pin pit ply pod pop pot pro pub pug pun pup put
rag ram ran rap rat raw ray red rib rid rig rim rip rob rod roe rot row rub rug rum run rut rye
sad sag sap sat saw say sea see set sew she shy sin sip sir sit six ski sky sly sob son sow soy spa spy sty sub sue sum sun
tab tag tan tap tar tax tea ten the thy tie tin tip toe ton too top toy try tub tug two urn use van vat vet vow
wag war was wax way web wed wet who why wig win wit woe wok won yak yam yes yet you zip zoo`;

const FOUR = `
able ache acid acre afar aged aide ally also amid arch area army atom aunt avid away
baby back bade bail bait bake bald bale ball balm band bang bank bare bark barn base bash bask bath bead beak beam bean bear beat beef been beep beer bell belt bend bent best bike bill bind bird bite blob blow blue blur boar boat body boil bold bolt bond bone book boot bore born boss both bowl brag bran brat brew brim brow bulb bulk bull bump bunk burn bury bush bust busy buzz
cafe cage cake calf call calm came camp cane cape card care cart case cash cast cave cell chat chef chew chin chip chop city clad clam clan clap claw clay clip club clue coal coat code coil coin cold colt comb come cone cook cool cope copy cord core cork corn cost cosy coup cove crab crew crib crop crow cube cure curl cute
dame damp dare dark dart dash data date dawn days dead deaf deal dear debt deck deed deep deer dent deny desk dial dice died diet dine dire dirt disc dish dive dock does dole doll dome done doom door dose dove down doze drag draw drew drip drop drum dual duck duel duet duke dull dumb dump dune dusk dust duty
each earl earn ears ease east easy echo edge edit else even ever evil exam exit face fact fade fail fair fake fall fame fang fare farm fast fate fawn fear feat feed feel feet fell felt fern file fill film find fine fire firm fish fist five flag flap flat flaw flea flee flew flip flow foam foil fold folk fond food fool foot ford fork form fort foul four fowl free frog from fuel full fume fund fuse fuss
gain gale game gang gape gate gave gaze gear gift gill girl give glad glow glue goal goat gold golf gone good gown grab gram gray grew grey grid grim grin grip grow gulf gull gust
hail hair half hall halt hand hang hard hare harm harp hate haul have hawk head heal heap hear heat heel heir held helm help herb herd here hero hers hide high hike hill hind hint hire hive hold hole holy home hood hoof hook hoop hope horn hose host hour howl huge hull hunt hurl hurt hush hymn
icon idea idle inch into iron item jade jail joke jolt jump junk jury just
keen keep kept kick kind king kite knee knew knit knot know lace lack lady laid lake lamb lame lamp land lane lark lash last late lava lawn lazy lead leaf leak lean leap left lend lens less liar lice lick lied life lift like limb lime limp line link lion list live load loaf loan lock loft logo lone long look loom loop lord lose loss lost loud love luck lump lung lure lush
made mail main make male mall malt mane many mare mark mash mask mass mast mate math maze mead meal mean meat meet melt memo mend menu mere mess mice mild mile milk mill mime mind mine mint miss mist moan moat mock mode mole monk mood moon moor more moss most moth move much mule must mute myth
nail name navy near neat neck need nest news next nice nine node none noon norm nose note noun oath obey odds okay omit once only onto open oral oven over
pace pack page paid pail pain pair pale palm pane pant park part pass past path pave peak pear peel peer pest pick pier pike pile pill pine pink pint pipe pith plan play plea plot plow plug plum plus poem poet pole poll pond pony pool poor pope pore pork port pose post pour pray prey prop pull pulp pump pure push
quit race rack raft rage raid rail rain rake ramp rang rank rare rash rate rave read real reap rear reef reel rely rent rest rice rich ride ring riot ripe rise risk road roam roar robe rock rode role roll roof room root rope rose rout rude ruin rule rung rush rust
sack safe sage said sail sake sale salt same sand sane sang sank save scan scar seal seam seat seed seek seem seen self sell send sent shed ship shoe shop shot show shut sick side sigh sign silk sill sing sink site size skin skip slab slam slap sled slid slim slip slot slow slug snap snow snug soak soap soar sock soda sofa soft soil sold sole some song soon sore sort soul soup sour spin spot spun spur stab star stay stem step stew stir stop such suit sulk sung sunk sure surf swan swap swim
tail take tale talk tall tame tank tape task taxi team tear tell tend tent term test than that them then they thin this thud tick tide tidy tied tile till tilt time tine tiny tire toad told toll tomb tone took tool torn toss tour town trap tray tree trek trim trio trip true tube tuck tuna tune turf turn twig twin type
ugly undo unit upon urge user vain vale vase vast veil vein verb very vest vice view vile vine visa void vote
wade wage wail wait wake walk wall wand want ward warm warn wart wary wash wasp wave wavy weak wear weed week weep well went were west what when whip whom wide wife wild will wilt wind wine wing wink wipe wire wise wish with woke wolf wood wool word wore work worm worn wrap yard yarn yawn year yell your zero zone zoom`;

/** Common words that a child knows too, in American and British English. */
export const WORDS: Record<number, string[]> = { 3: THREE.trim().split(/\s+/), 4: FOUR.trim().split(/\s+/) };

/** Things that can be seen or touched, where a round starts and ends. */
export const THINGS: Record<number, string[]> = {
  3: `ant ape axe bag bat bed bee box boy bug bun bus cab cap car cat cod cow cub cup dog ear eel egg elf elk eye fan fig fly fox gem gum ham hat hen hog hut ink jam jar jaw jet jug key kid
    leg lip log man map mop mud mug net nun nut oar owl pan paw pea pen pet pie pig pin pot pug pup rat rib rug sky spy sun tea tie toe toy tub van wax web wig wok yak zip`.split(/\s+/),
  4: `baby ball band bank barn bath bead beak bean bear beer bell belt bike bill bird boar boat bone book boot bowl bull cafe cage cake calf card cart cave clam claw coal coat coin comb cone cook cork corn crab crib crow cube
    deer desk dice dish disc doll door dove drum duck duke dust farm fern film fire fish fist flag flea foam food foot fork fort frog gate gift girl goat gold gown gull hair hall hand hare harp hawk head hill hole hoof hook horn hose
    jail junk king kite knee knot lace lady lake lamb lamp lava lawn leaf lion loaf lock mail mane mare mask mast maze meal meat mice milk mill mole monk moon moth mule nail neck nest nose palm park path peak pear pill pine pipe poet pole pond pony pool pork
    rain rake ring road robe rock roof room root rope rose sack sail salt sand seal seed ship shoe shop silk sink snow soap sock sofa soup star suit swan tail tank tape taxi tent tile toad tomb tool town tree tube tuna vase vest wall wand wasp wave weed well wife wine wing wolf wood wool word worm yard`.split(/\s+/),
};
