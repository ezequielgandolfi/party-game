export interface Person {
  id: string;
  name: string;
  /** For the portrait. */
  female: boolean;
  text: string;
}

export interface Story {
  id: string;
  text: string;
}

/** New ones go at the end, because the ids are line numbers. */
const people = (prefix: string, text: string): Person[] => text.trim().split('\n').map((line, i) => {
  const [name, sex, more] = line.split('|');
  return { id: `${prefix}${i}`, name, female: sex === 'f', text: more };
});
const stories = (prefix: string, text: string): Story[] => text.trim().split('\n').map((line, i) => ({ id: `${prefix}${i}`, text: line }));

/** Said by Norbert. They never mention a place, a cause or a job, because the clue tiles do. */
export const VICTIMS = people('v', `
Baroness Ottilie Plum|f|Baroness Ottilie Plum never once said thank you.
Sir Percival Gravy|m|Sir Percival Gravy borrowed things, and called them his own.
Madame Clothilde Fig|f|Madame Clothilde Fig knew everybody's secrets, and all of their birthdays.
Professor Igor Turnip|m|Professor Igor Turnip was always right, and always said so.
Aunt Mildred Crumb|f|Aunt Mildred Crumb had eleven nephews, and hated twelve of them.
Count Bruno von Sock|m|Count Bruno von Sock had not paid a bill since he was four.
Dolores Pickle|f|Dolores Pickle laughed at her own jokes, before she told them.
Lord Archibald Spoon|m|Lord Archibald Spoon slept through three of his own weddings.
Petronella Quince|f|Petronella Quince corrected the spelling on birthday cards.
Uncle Horace Lard|m|Uncle Horace Lard told the same story every Sunday. It had no end.
Dame Agatha Muffin|f|Dame Agatha Muffin won every competition that she was the judge of.
Barnaby Wigglesworth|m|Barnaby Wigglesworth parked across two spaces, all his life.
Contessa Livia Broccoli|f|Contessa Livia Broccoli had more hats than friends. She had two hats.
Captain Rufus Bilge|m|Captain Rufus Bilge never apologised, not even to the iceberg.
Miss Prudence Prawn|f|Miss Prudence Prawn wrote down what everybody did wrong, in green ink.
Reginald Stoat|m|Reginald Stoat always ate the last biscuit, and put back the empty box.
Olga Snapdragon|f|Olga Snapdragon owned nine cats, and preferred none of them.
Mister Edmund Drizzle|m|Mister Edmund Drizzle explained films while you were watching them.
Grandma Philippa Knuckle|f|Grandma Philippa Knuckle cheated at cards, and at bingo, and at funerals.
Maurice Lampshade|m|Maurice Lampshade whistled one song for forty years. It was not a good one.
Lady Hortensia Mould|f|Lady Hortensia Mould gave the same candle to everybody, every year.
Doctor Felix Ointment|m|Doctor Felix Ointment was not a doctor. He only liked the word.
Wilma Thunderbun|f|Wilma Thunderbun called at six in the morning, to ask if you were awake.
Baron Casimir Eggs|m|Baron Casimir Eggs sold the same castle to nine different people.
Beatrice Bogwater|f|Beatrice Bogwater remembered everything, except what she owed you.
Humphrey Ploppington|m|Humphrey Ploppington clapped when the plane landed.
Tante Gisela Schnurz|f|Tante Gisela Schnurz measured the grass of her neighbours.
Ambrose Cuttlefish|m|Ambrose Cuttlefish read his poems out loud. Nobody could stop him. Until now.
Miss Euphemia Tweed|f|Miss Euphemia Tweed said that she was not angry, only disappointed. In everybody.
Gustav Noodle|m|Gustav Noodle had one friend, and it was a coat stand.
Queenie Marmalade|f|Queenie Marmalade was rich, rude and very loud about both.
Alderman Clive Puddle|m|Alderman Clive Puddle opened every meeting, and never closed one.
Ingeborg Fishwick|f|Ingeborg Fishwick took her own chair to every party, and complained about it.
Señor Raul Pepinillo|m|Señor Raul Pepinillo had four wallets, and always forgot all of them.
Florence Gristle|f|Florence Gristle returned every present, including the ones that she gave.
Judge Cornelius Bark|m|Judge Cornelius Bark found everybody guilty of something.
Tabitha Crumpet|f|Tabitha Crumpet put pineapple on everything, even on soup.
Old Mister Wendell Moss|m|Old Mister Wendell Moss had seen it all before, and he told you when.
Priscilla Goose|f|Priscilla Goose sang in the choir. The choir never asked her to.
Boris Tuppence|m|Boris Tuppence counted his money every night. Out loud. With the window open.
Nanny Ethel Grimm|f|Nanny Ethel Grimm raised fourteen children, and frightened every one.
Lionel Custard|m|Lionel Custard replied to all. Always.
Magdalena Zucchini|f|Magdalena Zucchini read the last page first, and then told everybody.
Sir Basil Handkerchief|m|Sir Basil Handkerchief was allergic to work, and to blame for most of it.
Winifred Slope|f|Winifred Slope asked for the manager in every room that she entered.
Theodore Bucket|m|Theodore Bucket stood still at the top of escalators.
Cousin Jolene Turnbuckle|f|Cousin Jolene Turnbuckle came for one night, and stayed for six years.
Admiral Nigel Splint|m|Admiral Nigel Splint never went near the water. He never stopped talking about it.
Miss Lavinia Bunion|f|Miss Lavinia Bunion had an opinion on your haircut.
Waldo Pumpernickel|m|Waldo Pumpernickel invented a new handshake. It took four minutes.
Bernadette Moth|f|Bernadette Moth owned half of the town, and wanted the other half.
Duke Leopold Cheddar|m|Duke Leopold Cheddar named every one of his dogs after himself.
Mrs Constance Plunk|f|Mrs Constance Plunk played the piano. That is all that anybody will say about it.
Hector Snodgrass|m|Hector Snodgrass started every sentence with the word actually.
Ophelia Grubb|f|Ophelia Grubb made a scrapbook of other people's divorces.
Big Tony Radish|m|Big Tony Radish was small, and his name was not Tony.
Gertrude Von Hiccup|f|Gertrude Von Hiccup changed her last will every Tuesday.
Mortimer Pants|m|Mortimer Pants laughed at everybody else's name.
Sister Agnes Trumpet|f|Sister Agnes Trumpet prayed for you, by name, in public.
Cuthbert Wobble|m|Cuthbert Wobble brought a guitar to every picnic.
`);

/** Who found the body, said after the victim. */
export const FINDS = stories('f', `
The body was found by a postman, who still wanted a signature.
A neighbour called the police, and then all the other neighbours.
Nobody noticed for three days, because it was so nice and quiet.
A cat found the body first. It has refused to make a statement.
The body was found by two burglars, who were very upset about it.
The cleaner found the body, and cleaned around it.
A tourist found the body, and gave it four stars.
The body was found by a child, who thought that it was boring.
The victim's own dog called for help, or it was hungry.
Somebody screamed. Then somebody else screamed, louder, to win.
The body was found by the pizza man. He was paid, for once.
The police came quickly. They thought that there was cake.
A yoga group found the body, and copied the position.
The first officer on the scene fainted. So did the second one.
The body was found by an insurance salesman, one day too late.
Everybody says that they were asleep. At four in the afternoon.
The body was found during a surprise party. It worked.
A pigeon was seen leaving the scene. It is not a suspect, for now.
The victim was found by a twin. The twin is fine, thank you.
A wedding photographer found the body, and took three hundred pictures.
The body was found by a mime. It took a long time to understand him.
Eleven people found the body, and none of them wanted to say so first.
The police found the body with the help of a map, held upside down.
An estate agent found the body, and called it a feature.
A bus full of pensioners stopped to look. Nobody has left yet.
The body was found by somebody who came to ask for money.
The victim had sent an invitation for that evening. It said, bring nothing.
A clairvoyant found the body. She said that she was surprised.
The clocks stopped, the lights went out, and somebody giggled.
The body was found by a jogger. It is always a jogger.
A delivery robot found the body, and asked for a rating.
The victim was still holding a list. It is a list of suspects.
The body was found by a choir, in four different voices.
Somebody left flowers. Somebody else left a bill.
The body was found by the tax office. They had been looking for years.
A very small crowd came to the scene. One of them applauded.
The body was found by a driving instructor and a nervous student.
The parrot saw it all. The parrot only speaks Portuguese.
Two scouts found the body, and each got a badge for it.
The body was found between lunch and the second lunch.
The inspector stepped on three clues on the way in. We have what is left.
The body was found by a man who counts lamp posts. It is number 212.
The victim had one last visitor. The visitor book was stolen.
A plumber found the body. He says that it will be expensive.
The body was found by the mayor, in front of every newspaper.
Someone locked the door from the inside, and then left through it.
The body was found by a magician. He swears that it is not part of the act.
Nobody saw anything. Everybody described it very well.
The victim was expected to live for ever, mostly by the victim.
The body was found by a book club that had not read the book.
`);

/** Invented suspects, for the co-operative version. */
export const SUSPECTS = people('s', `
Colonel Hamish Brisket|m|Retired lion tamer
Doctor Greta Vole|f|Vet for large birds
Fernando Trouser|m|Tango teacher
Sister Bernarda Pong|f|Table tennis nun
Lars Butterfingers|m|Moves pianos
Mimi Chandelier|f|Opera singer, mostly loud
Chuck Magnet|m|Television chef
Inga Snowshovel|f|Polar explorer
Otto Pretzel|m|Accordion salesman
Penelope Fuse|f|Fireworks designer
Judge Barry Hammer|m|Shouts at people for money
Yolanda Krill|f|Submarine captain
Norris Dustpan|m|Butler with opinions
Zelda Moonface|f|Reads palms and post
Big Vince Pudding|m|Wrestler and cake judge
Harriet Sprocket|f|Inventor of bad robots
Monsieur Gaston Leek|m|Vegetable painter
Tilda Ferret|f|Private detective, very private
Arnold Wimple|m|Professional mourner
Roxy Turbo|f|Races lawnmowers
Father Dominic Crisp|m|Priest and part-time DJ
Lucinda Bark|f|Poodle hairdresser
Klaus Zipper|m|Fashion designer
Mabel Gunpowder|f|Bingo champion
Nico Tentacle|m|Aquarium guard
Bertha Boom|f|Demolition expert
Sven Marmot|m|Ski teacher in summer
Dame Rosalind Fudge|f|Owns a chocolate factory
Eddie Hubcap|m|Sells almost new cars
Ursula Fang|f|Dentist at night
Percy Flapjack|m|Hot air balloon pilot
Consuela Dynamite|f|Knitting teacher
Walter Drip|m|Plumber to the stars
Trixie Velvet|f|Magician's assistant
Hugo Shrimp|m|Weather man, always wrong
Agnes Thimble|f|Makes tiny furniture
Rocco Spatula|m|Pancake artist
Lady Jemima Tonic|f|Rich for no reason
Dmitri Scarf|m|Chess master, sore loser
Peggy Wrench|f|Repairs what she breaks
Benny Kazoo|m|One-man orchestra
Svetlana Swan|f|Ballet dancer, size 48
Major Colin Trench|m|Guards an empty box
Dixie Cobweb|f|Ghost tour guide
Omar Teaspoon|m|Tea expert
Gloria Stapler|f|Office manager
Wolfgang Beard|m|Sings on mountains
Fifi Laser|f|Eye doctor with a cough
Ernie Bagpipe|m|Street musician, by force
Matilda Moss|f|Talks to plants
Jacques Croissant|m|Baker with a past
Ruth Lessing|f|Tax inspector
Pablo Cactus|m|Desert gardener
Edna Harpoon|f|Fishing champion
Lord Toby Crumbs|m|Ate his own inheritance
Wanda Vacuum|f|Sells hoovers at the door
Igor Napkin|m|Waiter who sighs
Celeste Comet|f|Astronomer, sleeps all day
Hank Biscuit|m|Cowboy from a big city
Nadia Whisper|f|Librarian with a loud voice
Reverend Al Dente|m|Blesses pasta
Shirley Tarmac|f|Taxi driver, no brakes
Monty Python-Smith|m|Snake collector
Bella Donna|f|Makes herbal tea
Oskar Bratwurst|m|Sausage critic
Coco Trampoline|f|Circus artist, retired twice
Vincent Van Dough|m|Sculptor, uses bread
Olive Greenfinger|f|Steals garden gnomes
Clarence Mothball|m|Museum guard, asleep
Betty Tornado|f|Hairdresser in a hurry
Ivan Icicle|m|Ice sculptor
Dora Doorbell|f|The neighbour. That neighbour
Stanley Knife|m|Cuts ribbons at openings
Marge Karaoke|f|Never lets go of the microphone
Prince Alfonso Flop|m|Prince of a car park
Heidi Hedgehog|f|Runs an animal hospital
Gordon Bleu|m|Cook with a temper
Violet Ultra|f|Sells sun cream
Randy Compass|m|Tour guide, always lost
Polly Graph|f|Tests liars for a living
Emil Earwig|m|Listens at doors
Carmen Castanet|f|Dances on tables
Duncan Disorderly|m|Football fan
Ingrid Pickaxe|f|Digs for treasure
Terry Bull|m|Terrible at everything
Sybil Crystal|f|Knew that you would ask
Luigi Lasagne|m|Has nine layers
Joan of Parc|f|Runs the car park
Neville Neverwas|m|Was nearly famous
Minnie Bus|f|Drives forty children to school
Rex Mousetrap|m|Pest control
Paulina Pillow|f|Tests mattresses
Buster Gasket|m|Repairs lifts, sometimes
Greta Garage|f|Collects engines
Cedric Quill|m|Writes angry letters
Tina Tuna|f|Works at the fish counter
Frank N. Stein|m|Doctor of spare parts
Rosie Cheeks|f|Suspiciously friendly
Axel Grease|m|Mechanic with clean hands
Barbara Barbell|f|Lifts anything, asks nothing
`);

/** Why somebody wanted the victim gone. They follow a name, and fit anybody. */
export const MOTIVES = stories('m', `
Was left out of the last will. Twice.
Lent the victim a ladder in 1998.
Was called average, in front of everybody.
Lost a pumpkin competition by two grams.
Wanted the house. Mostly the bathroom.
Was the only one who read the poems.
Heard the victim eat soup, every day.
Never got the good biscuits.
Was going to be blamed anyway.
Wanted to know what it feels like.
Shared a wall with the victim.
Was not invited to the birthday party.
Was invited to the birthday party.
Lost a goat in a bet.
The victim knew the old haircut.
Had to hear about the holiday. For hours.
Owed the victim a very large sum.
Wanted the parking space.
The victim spoiled the end of the series.
Was second at everything, since school.
Found a hair in the soup.
Was sold a broken boat.
Loves the same person. So does everybody.
Was replaced by a plant at work.
The victim never returned the pen.
Has hated that hat for years.
Was tired of saying hello.
The victim cheated at bingo.
Needed a new hobby.
Got a candle for Christmas. Again.
Was photographed with eyes closed, on purpose.
Promised it on a Monday morning.
Heard that there would be money.
The victim fed the neighbour's cat first.
Was corrected during a wedding speech.
Wanted to be on television.
The victim knew about the cheese.
Cannot remember. Was very angry, though.
Paid for every single lunch.
Was forgotten at a petrol station.
The victim told everybody about the rash.
Wanted some peace and quiet.
Lost the family business in a card game.
The victim laughed at the painting.
Was blackmailed with a karaoke video.
Had been in the queue first.
The victim moved the fence by one metre.
Has a list. The victim was next.
Was asked to water the plants. For a year.
Did not like the way the victim blinked.
The victim stole the recipe.
Was made to dance.
Was told to calm down.
The victim took the window seat.
Got the smaller half, always.
Sold the victim something. It works too well.
The victim broke a very old vase.
Was named after the victim's dog.
Bought a black outfit, and had to use it.
Wanted to inherit the parrot.
The victim replied with one letter: K.
Was promised a pony in 1987.
The victim sang in the shower. Next door.
Wrote the victim's book, and got no credit.
Was woken up by a trombone.
The victim knew what happened in Portugal.
Was the victim's assistant. That is enough.
Had already ordered the flowers.
Was cut out of the family photograph.
The victim put the milk in first.
Lost an argument about a bridge.
Wanted the last slice of cake.
The victim marked the exam.
Was charged for a glass of water.
Is a bad loser, and it was chess.
The victim touched the thermostat.
Was called by the wrong name for six years.
Knew that the safe was open.
The victim took off the shoes on the train.
Wanted to give the speech at the funeral.
Was thrown out of the choir.
Trusted the victim with a hamster.
Was engaged to the victim. By mistake.
The victim sold the story to a newspaper.
Had a terrible day, and saw a chance.
Always finds the body. It gets suspicious.
The victim ate the evidence of the last crime.
Was told that nobody would ever suspect a thing.
The victim had the only key.
Got a haircut from the victim.
Wanted to win, for once.
Was asked for a favour, once too often.
The victim called it a cute little hobby.
Bought a flat with a view. Of the victim.
Lost a wig because of the victim.
The victim put a stone in the snowball.
Was in the way of true love. Or in the wrong room.
Had a coupon.
The victim told the bees.
Will not talk about the swimming lesson.
`);
