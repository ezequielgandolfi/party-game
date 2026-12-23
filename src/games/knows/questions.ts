export interface Question {
  id: string;
  text: string;
  options: string[];
}

/** Text, then four answers. They work for adults and children, and have no right answer. */
const RAW = `
Which superpower would you choose?|Flying|Being invisible|Reading minds|Stopping time
What would you save first from a flooded house?|My phone|A photo album|My bed|The snacks
What scares you the most?|Spiders|The dark|Heights|Speaking to a crowd
Which breakfast would you eat every day?|Pancakes|Cereal|Eggs|Cold pizza
What would you do with a free day?|Sleep|Go outside|Watch films|Build something
Which animal would you like to be for a day?|Eagle|Dolphin|Cat|Elephant
Which job would you be worst at?|Surgeon|Pilot|Teacher|Clown
What do you do when you are lost?|Ask somebody|Look at a map|Keep walking|Panic quietly
Which season do you like best?|Spring|Summer|Autumn|Winter
What would you spend a big prize on first?|A trip|A house|Toys and gadgets|I would save it
What annoys you most?|Loud chewing|Being late|Slow internet|Wet socks
How would your friends describe you?|Funny|Kind|Loud|Clever
What would you rather have for a pet?|A tiny dragon|A talking dog|A lazy dinosaur|A polite snake
Which chore do you hate most?|Washing dishes|Ironing|Cleaning the toilet|Making the bed
What would you order at an ice cream shop?|Chocolate|Vanilla|Strawberry|Something strange
Where would you hide in hide and seek?|Under the bed|Inside a wardrobe|Behind a curtain|Outside, which is cheating
What would you do if you met a ghost?|Scream|Say hello|Take a photo|Run
Which planet would you visit?|Mars|Saturn|The Moon, which is not a planet|None, I like it here
What do you do first in the morning?|Look at a screen|Go to the bathroom|Eat|Complain
Which film would you star in?|A comedy|An adventure|A horror film|A cartoon
What would your ideal holiday be?|A beach|Mountains|A big city|My own sofa
Which food could you never give up?|Cheese|Chocolate|Bread|Potatoes
What are you most likely to forget?|Names|Keys|Birthdays|Why I came into the room
What is your worst habit?|Being late|Interrupting|Leaving a mess|Biting my nails
Which instrument would you play in a band?|Guitar|Drums|Piano|I would sing
What would you do with a time machine?|See dinosaurs|See the future|Fix a mistake|Sell it
How do you behave when you are hungry?|Quietly|Dramatically|Angrily|I am always eating
Which sport would you try at the Olympics?|Swimming|Gymnastics|Archery|Sitting
What would your robot do for you?|Clean|Cook|Work or homework|Tell me I am great
Which smell do you like best?|Fresh bread|Rain|Flowers|Petrol
What do you do when you cannot sleep?|Read|Look at my phone|Stare at the ceiling|Get a snack
How do you eat a biscuit?|In one bite|Slowly|Dipped in something|I eat five
Which party guest are you?|The dancer|The talker|The one near the food|The first to leave
What would you do if nobody could see you?|Steal cake|Scare people|Listen to secrets|Take a nap
Which weather suits you?|Hot sun|Snow|A storm|Fog
What would you put on every pizza?|Extra cheese|Mushrooms|Pineapple|Pepperoni
How do you win an argument?|With facts|By being loud|By leaving|I never win
What would you be famous for?|Singing|Inventing|Being very fast|An embarrassing video
Which colour would you paint your whole house?|Yellow|Blue|Pink|Black
What do you do with a present you hate?|Say I love it|Give it to somebody else|Hide it|Tell the truth
Which vehicle would you like to drive?|A fire engine|A submarine|A race car|A tractor
What would you eat on a desert island?|Fish|Coconuts|The other survivors|I would starve politely
Which subject was or is your best?|Maths|Art|Sport|Break time
What makes you cry most easily?|Sad films|Onions|Losing a game|Being tired
How would you travel around the world?|By boat|By train|By balloon|On foot
What would you do first as king or queen?|Free sweets for all|Longer weekends|Build a castle|Quit
Which magical creature would you like to meet?|A unicorn|A dragon|A mermaid|A troll
What do you wear at home?|Pyjamas|Normal clothes|Something with holes|A blanket
How brave are you on a roller coaster?|Front row|Middle row|Eyes closed|I hold the bags
Which sound do you hate most?|An alarm clock|A mosquito|A drill|My own voice
What would you grow in a garden?|Strawberries|Tomatoes|Sunflowers|Weeds, by accident
What is your secret talent?|Dancing|Cooking|Impressions|Sleeping anywhere
Which drink do you choose at a party?|Lemonade|Juice|Water|Something fizzy and blue
What would you do if you broke a vase?|Confess|Glue it|Blame the cat|Hide the pieces
How many alarms do you need?|One|Three|A person shaking me|None, I am a rooster
Which fairy tale house would you live in?|The gingerbread house|The castle|The brick house|The beanstalk
What do you do in a boring meeting or class?|Draw|Dream|Whisper|Listen, sadly
Which cake would you want for your birthday?|Chocolate cake|Carrot cake|Cheesecake|Ice cream cake
What would you do with a huge empty field?|Football pitch|Animal farm|Giant maze|Lie in it
Which part of a sandwich matters most?|The bread|The filling|The sauce|The second sandwich
How do you enter a cold swimming pool?|I jump|One toe at a time|Somebody pushes me|I do not
What would you do if a bear appeared?|Climb a tree|Play dead|Shout at it|Offer it a sandwich
Which toy would you keep for ever?|A teddy bear|Building bricks|A ball|A board game
What is the best place to read?|In bed|On a sofa|Under a tree|On the toilet
How do you pack for a trip?|A week before|The night before|On the way out|Somebody packs for me
Which dessert would you steal?|Apple pie|Brownies|Doughnuts|The whole trolley
What would you change about yourself?|My height|My hair|My memory|Nothing, obviously
Which animal would you never touch?|A snake|A rat|A spider|A jellyfish
What would you do with one extra hour a day?|Sleep|Play|Exercise|Waste it
Which shop could you spend all day in?|A bookshop|A toy shop|A clothes shop|A supermarket
How do you react to a surprise party?|I cry|I scream|I pretend I knew|I hide
What would your boat be called?|The Fast One|The Floating Potato|Something romantic|Please Do Not Sink
Which crisps do you prefer?|Plain salted|Cheese|Something spicy|All, mixed together
What kind of driver are you, or would you be?|Careful|Fast|Lost|Always shouting
Which room is your favourite?|Bedroom|Kitchen|Living room|Bathroom
What would you do in a zombie attack?|Fight|Hide|Lead everybody|Become a zombie early
Which talent show act would you do?|Magic|Comedy|Singing|Juggling, badly
What is on your desk or table right now?|Nothing|Papers|Cups|I cannot see the desk
How long could you live without a phone?|A week|A day|An hour|I do not have one
Which question do you hate most?|What is for dinner?|Are you tired?|Did you break this?|What are you thinking?
What do you do when it snows?|Snowball fight|Build a snowman|Stay inside|Slip
Which vegetable is the worst?|Broccoli|Brussels sprouts|Aubergine|They are all lovely
What would you like to be able to speak?|Every language|Animal language|Baby language|Computer language
How do you feel about Mondays?|Fine|Tired|Angry|I like them, sorry
Which old thing would you bring back?|Dinosaurs|Knights|Pirates|Letters on paper
What is the best thing about a hotel?|Breakfast|The pool|Tiny soaps|Jumping on the bed
Which ending do you prefer?|A happy one|A sad one|A surprise|I fall asleep before it
What would you do with a million bananas?|Sell them|Eat them|Feed monkeys|Build a slippery road
How would you escape from prison?|Dig a tunnel|Trick the guard|Climb the wall|Stay for the soup
Which word do you say too often?|Sorry|No|Wait|What?
What do you look at first in a restaurant menu?|Main courses|Desserts|Prices|Pictures
Which villain would you be?|A clever one|A funny one|A misunderstood one|A lazy one
What would you like to find in an attic?|Treasure|Old letters|A secret room|Nothing alive
How do you walk in the rain?|With an umbrella|Running|In every puddle|I wait inside
Which body part do you laugh with?|My mouth|My whole body|My nose|Silently, with my shoulders
What would you ban for ever?|Homework|Traffic|Mosquitoes|Early mornings
Which circus job would you take?|Acrobat|Clown|Ringmaster|Selling popcorn
What do you do when music plays?|Dance|Sing|Tap a foot|Turn it down
Which house rule would you invent?|Dessert first|No shoes|Quiet hours|Pyjamas on Sundays
How do you open presents?|I tear the paper|Very carefully|I shake them first|I guess and ruin it
What would you ask a wizard for?|A magic wand|A flying broom|A potion|His hat
Which cold thing do you like best?|Ice cream|Snow|The other side of the pillow|My feet on somebody else
What would you be in a school play?|The hero|The villain|A tree|The person with the lights
Which insect would you be?|A bee|A butterfly|An ant|A fly
How do you behave at a buffet?|I plan|I take everything|I start with dessert|I go back four times
What would you collect?|Stones|Coins|Hats|Dust
Which moment of the day is best?|Early morning|Noon|Evening|Deep night
What would you do if you won an elephant?|Name it|Ride it|Return it|Hide it in the garden
Which shoes suit you best?|Trainers|Boots|Slippers|No shoes
What do you do with the last slice?|Offer it|Take it fast|Cut it in half|Stare until somebody else does
How do you feel about clowns?|Funny|Scary|Sad|I am one
Which film snack is best?|Popcorn|Sweets|Crisps|Something smuggled in
What would you like to be better at?|Drawing|Sports|Cooking|Being on time
Which wild place would you explore?|The jungle|The desert|The North Pole|The deep sea
How do you say goodbye?|A hug|A wave|For half an hour|I just disappear
What would you do if the lights went out?|Find candles|Tell scary stories|Go to bed|Shout
Which game do you always want to win?|Board games|Cards|Video games|All of them
What is the most useful thing in your bag?|Tissues|Snacks|A charger|I have no bag
Which hair would you try for a day?|Bright green|Very long|None|A tall mohawk
How do you treat a new gadget?|I read the manual|I press everything|I ask for help|I break it
What would your superhero weakness be?|Chocolate|Stairs|Sleep|Compliments
Which noise do you make when you stand up?|None|A small groan|A long groan|I do not stand up
What would you do on the Moon?|Jump|Take photos|Plant a flag|Ask when we go home
Which soup would you swim in?|Tomato|Chicken|Noodle|Cold soup, for safety
What is the best invention?|The wheel|The internet|The toilet|The sofa
How do you cut a sandwich?|Triangles|Rectangles|I do not cut it|Somebody cuts it for me
Which dance would you do in public?|A slow one|A silly one|A real one that I know|None, ever
What would you tell an alien first?|Hello|Please do not eat us|Sorry about everything|Take me with you
Which kind of messages do you send?|One word|Long stories|Only pictures|I forget to answer
What do you do when you find a coin?|Keep it|Leave it|Make a wish|Look for more
Which animal do you eat like?|A bird|A wolf|A sloth|A hamster
How do you prepare for an exam or a big day?|Weeks before|The night before|On the way|I trust in luck
What would you do if you shrank?|Ride the cat|Explore the kitchen|Call for help|Live in a doll house
Which decade would you visit?|The twenties|The sixties|The eighties|The 2090s
What would you name a parrot?|Captain|Kevin|Something elegant|Be Quiet
Which bed would you choose?|A hammock|A bunk bed|A huge soft bed|A sleeping bag
What do you do when a song is stuck in your head?|Sing it|Fight it|Give it to others|Dance
How do you make decisions?|Quickly|With a list|I ask everybody|I wait until it is too late
Which prize would you want on a game show?|A car|A trip|Money|A lifetime of cheese
What is the worst thing to step on?|A toy brick|Something wet|A slug|A plug
Which statue pose would you choose?|A heroic one|A thinking one|A silly one|Lying down
What would you do in a haunted hotel?|Explore|Sleep well|Leave|Ask for a discount
Which jam is best?|Strawberry|Apricot|Raspberry|Traffic
How do you take photos of yourself?|With a smile|With a silly face|From far away|Never
What would you like to taste?|A cloud|The sun|Gold|A rainbow
Which bird describes you?|An owl|A parrot|A penguin|A chicken
What would you do as a teacher for a day?|Play games|Be very strict|Tell stories|Send everybody home
Which button would you press?|The red one|The one marked Do Not Press|The small one|None of them
How do you behave in a museum?|I read every sign|I walk fast|I look for the cafe|I touch things
What is your best excuse?|I was asleep|I forgot|There was traffic|It was not me
Which kitchen tool are you?|A sharp knife|A big spoon|A whisk|A broken toaster
What would you like for dinner tonight?|Pasta|Pizza|Something healthy|Breakfast again
Which mountain activity do you prefer?|Climbing|Skiing|Taking photos|Hot chocolate
What do you do when you lose a game?|Say well done|Ask for a rematch|Blame the rules|Sulk
Which pirate job would you want?|Captain|Cook|Lookout|The parrot
How tidy is your room?|Perfect|Fine|A small disaster|There is a room under it?
What would you do with a magic carpet?|Travel|Deliver pizza|Race|Vacuum it
Which smell would you remove from the world?|Old fish|Feet|Bins|Wet dog
What would your statue be made of?|Gold|Chocolate|Ice|Old socks
Which word fits your cooking?|Excellent|Edible|Dangerous|What cooking?
How do you wake somebody up?|Gently|With music|With water|I would never
What would you like to see from your window?|The sea|A forest|A busy street|A giraffe
Which secret would you tell last?|Who I like|What I broke|What I ate|My real age
What would you do if your twin appeared?|Swap places|Hug|Argue|Send them to work or school
Which card game attitude is yours?|Calm|Cheating|Very loud|What are the rules again?
What is the best part of a birthday?|The cake|The presents|The people|When it is over
Which robot part would you like?|Fast legs|Strong arms|Camera eyes|An off button
How long do you take in the shower?|Three minutes|Ten minutes|A whole album|Is this a trap?
What would you do if you found a map?|Look for treasure|Give it to a museum|Frame it|Hold it upside down
Which train seat do you want?|Window|Aisle|Near the food|The driver's seat
What do you say when you stub a toe?|Ouch|A bad word|Nothing, I suffer|I blame the table
Which cheese are you?|Mild|Smelly|Full of holes|Very old
What would you hide from guests?|The good biscuits|The mess|My pet|Myself
How do you dance at a wedding?|All night|Only slow songs|When nobody looks|Like a broken robot
Which emergency would you handle best?|A fire|A flood|A lost child|No more cake
What would you teach a monkey?|To cook|To play chess|To clean|To do my job
Which punishment would be worst?|No sweets|No screens|No talking|No sleep
What is your reaction to a loud thunder?|I love it|I jump|I count seconds|I hide
Which plant are you?|A cactus|A rose|A tall tree|Grass
What would you do at a very fancy dinner?|Behave|Use the wrong fork|Laugh too loudly|Hide bread in a pocket
Which app or screen eats your time?|Videos|Games|Chats|I hardly use screens
How do you react to spicy food?|I love it|I cry and continue|I drink a lake|I refuse
What would you like written on a trophy?|The Best|The Kindest|The Loudest|At Least I Came
Which side of the bed is yours?|Left|Right|The middle|The floor
What would you do if you could fly for one hour?|See my town|Cross the sea|Scare birds|Skip traffic
Which giant thing would be the most fun?|A giant slide|A giant cake|A giant dog|A giant bed
What would you whisper to a horse?|You are beautiful|Run|Slower, please|Neigh
How do you queue?|Patiently|I count people|I sigh a lot|I send somebody else
Which sauce goes on everything?|Ketchup|Mayonnaise|Hot sauce|Gravy
What do you keep for far too long?|Old clothes|Boxes|Tickets|Grudges
Which one would you trust with your phone?|My best friend|My family|Nobody|A stranger, by mistake
What do you do on a long car trip?|Sleep|Sing|Ask if we are there|Need the toilet
Which cartoon rule would you make real?|Falling never hurts|Painted doors work|Hammers from nowhere|Birds dress me
What would you do with invisible paint?|Paint a wall|Paint my room|Paint my brother or sister|Lose the tin
Which mood do you wake up in?|Cheerful|Confused|Furious|Hungry
How do you eat spaghetti?|I twirl it|I cut it|I slurp it|With sauce on my shirt
What would be your last words before a big jump?|Watch this|I love you all|Whose idea was this?|I changed my mind
Which kind of friend are you?|The planner|The joker|The listener|The one who is late
What would you do if a queen came for tea?|Clean everything|Bake a cake|Put on a tie|Pretend nobody is home
Which gift would you make yourself?|A drawing|A cake|A poem|I would buy one
What is the bravest thing you would do?|Skydive|Hold a tarantula|Sing alone|Phone a stranger
Which noise would your car horn make?|A trumpet|A duck|A scream|A polite cough
What do you do when somebody sneezes?|Bless you|I step back|I sneeze too|I pretend nothing happened
Which old person will you be?|The funny one|The grumpy one|The sporty one|The one with cats`;

export const QUESTIONS: Question[] = RAW.trim().split('\n').map((line) => {
  const [text, ...options] = line.split('|');
  return { id: text, text, options };
});
