import type { Law } from './view.ts';

const VILLAGE = `
Benches must face something nice
Soup is served on Tuesdays
Everybody waves at the postman
Bins go out before eight
The library may never close early
Ducks have right of way
All fences are painted beige
Neighbours return borrowed ladders
Puddles are announced in advance
Tea breaks last until the tea is gone
One free apple per person per day
The clock tower will be nearly right
Dogs may attend all meetings
Whispering in the bakery is allowed
Old chairs get a second chance
Everybody learns one bird by name
The bus waits for people who run
No meetings about meetings
Lost gloves are hung on the fence
Hedges must not surprise anybody
The village band may practise, softly
Cakes are cut into equal pieces
Snow is shared fairly between gardens
Every bridge gets a handrail
Umbrellas may be borrowed from the hall
The pond is cleaned on Fridays
Shoelaces are checked before races
Nobody has to dance at parties
Letters are answered within a month
Potatoes are weighed honestly
The swings are for all ages
Grandparents skip the queue
Doors are held open for ten seconds
Street lamps go on before it is dark
Everybody gets a turn with the good pen
The baker decides when bread is ready
Sheep may cross without paying
Compliments are free on Mondays
No music before breakfast
Rain is nobody's fault
The mayor waters the flowers
Bicycles sleep indoors in winter
Spare buttons go in the big jar
Birthdays may be moved to a Saturday
Every cat may have two homes
The notice board gets more pins
Signs must be spelled correctly
Free blankets at the outdoor cinema
Snails are helped across the road
Wells are covered at night
Quiet hour begins after lunch
Jam jars must say what is in them
The school bell gets a softer tone
Gravel is raked once a week
Visitors are offered a biscuit
Nobody finishes the last biscuit in secret
Kites are allowed near the hill
The ferry leaves when it says so
Old jokes are still welcome
Trees may not be shouted at
All potholes get a name, then a repair
Carrots do not have to be straight
The museum shows its other spoon
Chimneys are swept in spring
Mittens are mended for free
Picnics may use the mayor's lawn
Everybody may be bad at singing
Weather complaints go in the blue box
The market has a chair for tired people
Tall people help with high shelves
Moss is left in peace
Newcomers get a map and a pie
Post boxes are emptied twice a day
Yawning is not an insult
The river keeps its bend
Wheelbarrows are parked in a row
Homework is optional on sunny days
Buckets are stored upside down
Every street gets one more tree
Goodbyes may take up to an hour
The fire brigade gets a longer hose
Bees are thanked in person
Porridge is no longer compulsory
Stray socks are reunited monthly
Maps must show the good shortcuts
The town crier uses his inside voice
Broken cups may become flower pots
Everybody carries one shopping bag for somebody
Naps are a reason to be late
The roof of the hall is fixed at last
Pigeons are counted, and then thanked
Slow walkers keep to the left
The village green stays green
A towel is provided at the duck pond
Handwriting may be ugly
All stairs get the same height
Leftovers go to whoever asks first
The telescope is free after dark
Scarecrows get a day off
Boots are left at the door
Fishing is allowed, catching is not required
Tomatoes may be called a fruit
Every bench gets a cushion
The weather vane is oiled
Neighbours feed each other's fish
Two kinds of cheese at every meeting
`;

const GOOSE = `
All mirrors must face the pond
Bread is money, and the Goose is the bank
Nobody closes both eyes at once
Every cradle gets a feather, and a warning
Honking replaces good morning
Children learn to count to egg
Doors stay open for whatever waddles in
The moon is now called the Great Egg
Statues of people are turned into statues of beaks
Nobody asks what the pond is for
Shoes are banned on nights with two shadows
All pillows must be returned to the Goose
The hall bell rings itself from now on
Everybody walks in a V
Grass is sacred, and also lunch
Whoever has the longest neck decides
Wear the hood, even in the bath
Hissing counts as a signature
Sleep facing north, for Her
The ducks know what they did
Each house leaves one window for the beak
Bakers bake only for the beak
No running from the Goose, even when chased
A white feather means you were chosen
Say thank you to the fog
The scarecrow is a member of the council
Eggs may not be discussed after dark
Every tenth sandwich belongs to Her
Stairs go down only
The library keeps one book, and it honks
Clocks stop when She is sleeping
Candles are lit even when they say no
All names now end in a honk
Nobody wins against the Goose at chess
Swans are a rumour
The well answers, so be polite
Umbrellas are an insult to the sky wing
Tuesdays belong to the Goose
Everybody must own a small bell and fear it
The fence is there to keep you in
Family portraits must include the Goose
Do not feed the pond after it says stop
The third knock is never a visitor
Rubber ducks will be judged
Songs must have one note, and it is honk
Teeth are only for show
Blankets are nests, and nests are shared
All roads lead to the pond, by law
Nobody mentions Christmas dinner
The eyes in the painting may move
Webbed gloves at every wedding
Wake up at four, and stare
The mayor's chair is now an egg
Whistling at night is an invitation
Lamps must be warm enough to hatch things
The oldest goose reads your letters
Nobody owns a pie with a lid
Everybody bows to the big footprint
Your shadow must wear a hood too
Rain is collected, and apologised to
Winter begins when She says so
The egg in the cellar is not an egg
Do not count the geese twice
Mushroom circles have right of way
Grandmothers report to the nest
Feathers in your soup are good news
All hats must have room for a beak
The echo is allowed to vote
Never turn your back on the pond
Each street keeps one goose awake
Dreams are handed in on Monday
Boats are for those who will not return
Foxes are not real, stop asking
Whoever finds the golden egg must sit on it
The choir hums until the lamps go out
Barking is forbidden, dogs must learn
Every garden digs a nest for one adult
The clouds are Her cousins
Smiling needs a permit from the beak
Mud is the uniform
No secrets from anything with wings
The bridge toll is one warm sock
Look up when the wind says your name
The Goose is always the birthday guest
Your best chair is no longer yours
Potatoes are painted white and guarded
Nobody leaves before the third honk
Ponds may grow at night, do not measure
The school play is about Her, again
Snow angels must have beaks
Keep one foot in cold water
The calendar has a thirteenth month for moulting
Crumbs are to be offered, never swept
Your reflection may leave without you
All flags show the Beak
Kneel for the wheelbarrow, She is in it
Scissors are locked away for the feathers
The hum in the walls is normal
A goose may enter any bath
Every goodbye is final near the reeds
Neighbours who fly south are not missed
The big egg gets the warm bed
Nobody asks who knitted the hoods
Lanterns point at whoever doubts
The village sign now says Beware
`;

const read = (texts: string, side: Law['side']): Law[] =>
  texts.trim().split('\n').map((text) => ({ id: text, side, text }));

export const LAWS = { village: read(VILLAGE, 'village'), goose: read(GOOSE, 'goose') };
