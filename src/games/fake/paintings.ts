export const KINDS = ['open', 'sealed', 'clock', 'fixed'] as const;
export type AuctionKind = (typeof KINDS)[number];

export interface Artist {
  name: string;
  /** What this artist does, in a few words. */
  style: string;
  color: string;
}

export const ARTISTS: Artist[] = [
  { name: 'Gloria Spud', style: 'Sad vegetables', color: '#f2553d' },
  { name: 'Otto Wonk', style: 'Faces, more or less', color: '#9b6bf2' },
  { name: 'Ludo Beige', style: 'Almost nothing', color: '#e0b13c' },
  { name: 'Fifi Splatt', style: 'Accidents', color: '#3d9fe8' },
  { name: 'Hector Hoof', style: 'Has never seen a horse', color: '#3aa976' },
];

export interface Painting {
  id: string;
  artist: number;
  title: string;
  /** Words that say what to draw. Each artist has their own, in `src/client/lib/fake.ts`. */
  art: string;
}

/** Vegetable, mood, scene. */
const SPUD = `
Sad Potato, Tuesday | potato sad rain
Carrot With Regrets | carrot sad candle
The Last Tomato | tomato shocked stage
Aubergine at Midnight | aubergine bored night
Onion, Crying About Onions | onion sad bed
Peas in a Meeting | peas bored table
Lemon Who Trusted You | lemon angry rain
The Banana Has Left Us | banana asleep beach
Broccoli Wins Nothing | broccoli sad party
Egg, Moments Before | egg shocked table
Mushroom on Holiday | mushroom happy beach
Pear of Despair | pear sad night
King Potato the Third | potato bored crown
Carrot in Love With a Candle | carrot love candle
Tomato, Pretending to Be Fruit | tomato happy hat
Aubergine Takes a Bath | aubergine happy bath
Onion With an Umbrella | onion bored umbrella
Peas, Shouting | peas angry stage
The Lemon Opera | lemon shocked stage
Banana in Bed Until Noon | banana asleep bed
Broccoli, First Snow | broccoli shocked snow
Egg Alone at Sea | egg sad beach
Mushroom, Under a Smaller Mushroom | mushroom sad umbrella
Birthday Pear | pear happy party
Potato Who Saw a Fork | potato shocked table
Furious Carrot, Winter | carrot angry snow
Tomato in the Bath, Again | tomato asleep bath
Queen Aubergine Is Not Amused | aubergine angry crown
Onion in Love | onion love night
Peas Watching the Rain | peas sad rain
Lemon, Relaxed for Once | lemon asleep beach
Banana With a Good Hat | banana happy hat
Broccoli Takes the Throne | broccoli angry crown
Egg Goes to Bed Early | egg asleep bed
Lonely Mushroom Disco | mushroom sad party
Pear Reads the News | pear shocked candle
Potato, Moonlight, Gravy | potato love night
Carrot Refuses to Swim | carrot shocked bath
Tomato Snowman | tomato bored snow
Aubergine in a Borrowed Hat | aubergine bored hat
Onion the Magnificent | onion happy crown
Peas After Bedtime | peas asleep night
Lemon Gets No Presents | lemon sad party
Banana, Slightly Damp | banana angry umbrella
Broccoli Thinks About Lunch | broccoli shocked table
Egg in a Tiny Top Hat | egg love hat`;

/** Hat, extra, colours. */
const WONK = `
My Dentist, From Memory | bowler glasses a
Aunt Doris, Sideways | bun earrings b
The Man Who Sold Me This Chair | top moustache c
Portrait of a Headache | none wide d
Three Quarters of a Chef | chef moustache a
Lady With Too Many Noses | feather nose b
The Postman Is Upset | cap wide c
Uncle Bernard, Folded | none beard d
The Neighbour, Through a Fence | bowler wide b
Self-Portrait in a Broken Mirror | beret moustache a
Madame Rectangle | feather earrings c
A Very Honest Lawyer | bowler monocle d
Grandpa Hears a Noise | none glasses c
The Prince of Corners | crown nose a
My Teacher, Finally Happy | bun glasses d
Somebody Sat on This Man | top beard b
The Twins, Painted Together | party wide a
Captain of a Small Boat | cap beard a
Woman Waiting for Soup | bun nose c
The Other Side of Kevin | beret glasses b
Duke With His Face in Order | crown moustache d
The Plumber Remembers | cap moustache b
Birthday Boy, Aged 54 | party glasses c
Opera Singer, Highest Note | feather wide d
Head of the Parking Office | bowler moustache b
Cousin Olga and Her Other Eye | bun wide a
The Magician Forgot Something | top monocle a
A Cook Without a Recipe | chef wide c
My Landlord, If He Smiled | none monocle b
The Painter, Annoyed | beret beard d
Countess of Somewhere Flat | crown earrings b
Man Hiding Behind His Beard | none beard a
The Bus Driver Sees a Goose | cap nose d
Librarian, Very Loud | bun glasses b
Party Guest Nobody Invited | party nose d
The Baker and Half a Moustache | chef moustache d
Young Man With Old Knees | beret nose c
Mister Triangle Goes to Work | top glasses d
The Dancer Is Dizzy | feather glasses a
Sir Reginald, Slightly Rotated | top wide b
The Emperor of This Street | crown beard c
Inspector Who Found Nothing | bowler nose a
Mum, When I Was Late | none earrings d
Soup Critic | chef monocle b
The Weather Man Was Wrong | party moustache b
Sailor, Seasick in Oil | cap glasses c`;

/** Shape, place, colours. */
const BEIGE = `
Dot | dot middle a
Dot, Regretting It | dot corner b
Second Dot, Cheaper | dot low c
Line | line middle a
Line That Gave Up | line short b
Horizon, Without the Horizon | line low d
Square, Thinking | square middle c
A Square Falls Over | square tilt a
Small Square, Big Dreams | square corner d
Nothing, With Frame | empty middle a
More Nothing | empty middle c
I Ran Out of Paint | brush middle b
Fly on a White Wall | fly middle a
The Fly Has Moved | fly corner d
Hole, Original | hole middle b
Hole, After Lunch | hole low c
A Nail Where the Painting Was | nail middle a
Triangle Against Its Will | triangle tilt b
Triangle, Obviously | triangle middle d
The Ring of My Tea | ring corner a
Two Teas Later | rings middle c
Crack in the Wall, Signed | crack middle d
Crack, Improved | crack corner b
Please Do Not Touch | thumb corner a
Somebody Touched It | thumb middle c
Tape, the Whole Truth | tape tilt b
Price Tag, No Painting | tag middle d
The Tag Cost More | tag corner a
Two Dots Not Speaking | dots wide b
Two Dots, Married | dots middle a
Quite Long Line | line wide c
Stripe, Under Pressure | stripe middle a
Stripe at the Wrong Door | stripe side d
The Corner of a Better Painting | corner low b
Corner, Folded by Accident | corner side c
Triangle Looking for Friends | triangle corner a
A Square Leaves the Room | square side b
The Idea of a Banana | tape middle a
Dot With a Bodyguard | guard middle c
Half a Circle, Full Price | half middle b
Half a Circle, Asleep | half low d
Brush Stroke, One of One | brush tilt a
Sunset, If You Insist | half side b
Empty, Do Not Clean | empty middle d
This Way Up, I Think | arrow tilt c
Arrow Pointing at the Good Painting | arrow side b`;

/** What fell on it, colours. */
const SPLATT = `
I Sneezed | tissue a
The Day of the Jam | jar b
Sock in a Storm | sock c
Somebody Bumped the Table | cup d
Spaghetti, Launched | spaghetti b
Fish Leaves the Kitchen | fish c
Egg Hits the News | egg a
The Cat Did It | paws d
The Cat Did It Again | paws a
Left Boot, Right Colour | boot d
Rubber Duck in Trouble | duck c
My Ladder Slipped | ladder a
Teacup, at Full Speed | cup b
One Glove, Many Questions | glove d
Umbrella, Inside Out | umbrella c
Ketchup, a Memoir | bottle b
Do Not Shake the Bottle | bottle d
Phone Call at the Wrong Moment | phone a
Banana Skin, the Sequel | banana b
Explosion in a Hat Shop | hat d
Goose Through the Studio | goose c
The Goose Came Back | goose b
Pancake That Missed | pancake a
Fork, Spoon, Panic | fork d
Balloon With a Secret | balloon c
Lunch Was on the Ceiling | spaghetti a
The Bucket Was Full | bucket c
The Bucket Was Not Full Any More | bucket a
Trousers of a Brave Man | trousers d
Fish, Second Attempt | fish b
Sock That Won the War | sock a
Duck, Just Before Tea | duck d
Football, Living Room, Silence | ball b
Football Meets Grandma's Vase | ball c
Glove in Applause | glove a
Boot on Fresh Paint | boot b
Birthday Cake, From Above | cake c
Cake, Dropped With Feeling | cake d
A Hat Full of Weather | hat c
Rain, Wrong Colours | umbrella a
The Telephone Melted | phone c
Breakfast at High Speed | egg d
Pancake Over Paris | pancake c
Trousers in the Wind | trousers b
Fork in the Rainbow | fork c
I Said Pass Me the Jar | jar d`;

/** Legs, body, place, extra. */
const HOOF = `
Horse, From Memory | 4 sausage meadow none
Horse, Probably | 5 round meadow none
Horse With a Spare Leg | 5 sausage beach none
The Fast Horse | 7 sausage road none
Horse on Two Legs, Like Us | 2 tall meadow hat
Horse at the Seaside | 4 round beach shades
Horse Who Ate a Smaller Horse | 4 round night none
Tall Horse for a Tall Ceiling | 4 giraffe meadow none
Horse, Under a Lamp | 4 box room none
Moon Horse | 4 tall moon helmet
Horse With Wheels, Improved | 0 box road wheels
The Horse Is a Bit Dog | 4 dog meadow tongue
Winter Horse, Knitted | 4 round snow scarf
Horse in My Kitchen | 4 sausage room none
Two Horses, One of Them Lazy | 6 long meadow heads
Royal Horse, Badly Paid | 4 tall room crown
Horse Swims, More or Less | 0 round sea none
Horse of the Deep | 0 sausage sea shades
Night Horse, Sorry About the Eyes | 4 sausage night glow
A Horse Explained by Phone | 3 giraffe meadow horns
Horse With Wings, Not Used | 4 round road wings
The Horse Flew Once | 4 sausage sky wings
Horse in the Wrong Weather | 4 tall snow shades
The Longest Horse in Town | 8 long road none
Horse Goes to a Wedding | 4 tall room hat
Horse, Seen From a Train | 3 dog road none
Mountain Horse, No Mountain | 4 box snow none
The Square Horse | 4 box meadow none
Horse With a Beard, Wise | 4 giraffe night beard
Horse and His Tiny Hat | 4 round meadow hat
Cloud Horse, Late for Work | 4 round sky hat
Beach Horse Finds a Crown | 5 dog beach crown
Horse, Astronaut, Father | 4 box moon helmet
A Lizard Horse, I Was Told | 6 sausage beach tongue
Horse Who Heard the Fridge | 4 giraffe room none
Horse in a Scarf, Thinking | 4 tall road scarf
Snow Horse Before Lunch | 2 round snow beard
Horse With Horns, Who Knows | 4 box night horns
Submarine Horse | 0 long sea hat
Horse, Left Side Only | 2 sausage road none
The Horse I Was Promised | 4 dog snow tongue
Flying Horse, Economy Class | 0 long sky shades
Horse With Two Opinions | 4 long night heads
Horse Discovers the Moon | 5 giraffe moon none
King of All Horses, Aged Four | 4 round beach crown
Horse on a Rolling Budget | 0 sausage meadow wheels`;

export const PAINTINGS: Painting[] = [SPUD, WONK, BEIGE, SPLATT, HOOF].flatMap((list, artist) =>
  list.trim().split('\n').map((line, i) => {
    const [title, art] = line.split(' | ');
    return { id: `${artist}-${i}`, artist, title, art };
  }));
