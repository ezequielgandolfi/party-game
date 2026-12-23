const list = (prefix: string, text: string) => text.trim().split('\n').map((line, i) => ({ id: `${prefix}${i}`, text: line.trim() }));

/** Said by Norbert. New ones go at the end, because the ids are line numbers. */
export const CRIMES = list('c', `
Somebody ate the mayor's birthday cake. All five floors of it.
Somebody stole every left shoe in town.
Somebody painted the police horse pink.
Somebody let the penguins out of the zoo, and gave them bus tickets.
Somebody replaced the king's crown with a pineapple.
Somebody filled the swimming pool with jelly.
Somebody stole the moon from the theatre, just before the show.
Somebody put a moustache on the famous painting in the museum.
Somebody taught the school parrot forty rude words.
Somebody drove off with the ice cream van, with the music on.
Somebody swapped all the salt and sugar in the city.
Somebody stole the last piece of the world's biggest puzzle.
Somebody glued the headmaster's chair to the ceiling.
Somebody sold the town hall to a tourist.
Somebody rang the church bells all night, to the tune of a pop song.
Somebody knitted a jumper for the statue, and it cannot be removed.
Somebody took a bite out of every apple in the supermarket.
Somebody stole the referee's whistle in the middle of the final.
Somebody turned all the road signs around.
Somebody shaved the prize-winning sheep the night before the competition.
Somebody hid four hundred alarm clocks in the library.
Somebody put bubble bath in the town fountain.
Somebody kidnapped the giant teddy bear from the toy shop.
Somebody ordered nine hundred pizzas in the name of the queen.
Somebody stole the captain's hat, and the ship.
Somebody dug a very deep hole in the golf course.
Somebody replaced the orchestra's violins with fish.
Somebody ate the evidence from another crime.
Somebody tied all the shoelaces at the wedding together.
Somebody took the wheels off the police car, and left flowers.
Somebody stole the giant cheese from the cheese festival.
Somebody put googly eyes on everything in the bank.
Somebody sent the wrong animals to the wrong farms.
Somebody unplugged the lighthouse to charge a phone.
Somebody stole all the numbers from the clock tower.
Somebody let a goat into the opera.
Somebody drank the magician's disappearing potion. We think.
Somebody opened every umbrella in the shop at once.
Somebody wrapped the whole bus in toilet paper.
Somebody stole the dinosaur's tail from the museum.
Somebody made a snowman in the bank manager's bed.
Somebody changed the airport announcements to jokes.
Somebody stole the baker's secret recipe, and improved it.
Somebody rode a cow through the car wash.
Somebody took all the balls from the bowling alley downhill.
Somebody let the air out of the hot air balloon, politely.
Somebody hid the winning lottery ticket inside a sandwich.
Somebody put itching powder in the superhero's costume.
Somebody stole the gold medals, and left chocolate ones.
Somebody turned the maze into a much worse maze.
Somebody swapped the mayor's speech with a shopping list.
Somebody took the escalator. The whole escalator.
Somebody taught the guard dogs to dance.
Somebody ate the gingerbread house from the shop window, with the family in it.
Somebody released a thousand balloons inside the cinema.
Somebody stole the duke's favourite duck.
Somebody filled the postbox with spaghetti.
Somebody changed every channel to the weather.
Somebody moved the finish line of the marathon by eleven kilometres.
Somebody stole Santa's reindeer, and left a bicycle.
Somebody put a for sale sign on the police station.
Somebody dyed the river green.
Somebody stole the queen's biscuits, but only the good ones.
Somebody locked the ghosts out of the haunted house.
Somebody replaced the astronaut's food with dog food.
Somebody built a wall of pancakes across the main road.
Somebody stole the stage while the band was still on it.
Somebody put wheels on the park benches, and pushed.
Somebody blew out the Olympic flame, and made a wish.
Somebody took the bridge home for cleaning.
Somebody swapped the chess champion's pieces for sweets.
Somebody stole the inventor's invisible bicycle. It is hard to describe.
`);

/** Where the suspects say that they were. */
export const PLACES = list('p', `
at the zoo
at the swimming pool
at a very boring wedding
on a camping trip
at the cinema
at a museum
at the funfair
on a fishing trip
at a fancy restaurant
at the hairdresser
at a karaoke bar
at the beach
in an escape room
on a boat trip
at a football match
at a cooking class
at a flea market
at the ice rink
on a night train
at a grandmother's birthday party
in a stuck lift
at a pottery class
at a farm
at a bowling alley
at the airport
on a mountain hike
at a dance competition
at a furniture shop
at the dentist
at a magic show
at a water park
at a chess tournament
in a haunted castle
at a yoga class
at a concert
at the library
at a barbecue
on a bicycle trip
at a garden centre
at the circus
at a school play
in a hot air balloon
at a car wash
at a costume party
in a traffic jam
at a petting zoo
at the opera
at a pancake festival
at a very long meeting
at a painting class
at the laundry
at the supermarket
at a birdwatching weekend
on a sightseeing bus
at a dog show
at a shopping centre
at a quiz night
on a skiing holiday
at a chocolate factory
at a neighbour's house, feeding the cat
`);

/** All of them have to work for any place. */
export const QUESTIONS = list('q', `
What did you eat there?
How did you get there?
Who arrived first?
What was the weather like?
What colour was the front door?
Who paid?
What was the first thing you did when you arrived?
What did your partner wear on their feet?
What went wrong?
Which song was playing?
Who did you talk to there?
What time did you leave?
What did you drink?
What did you lose there?
What did it smell of?
Which animal did you see?
What did you take home with you?
Who had to go to the toilet first?
What did you argue about?
What was the name of the person at the entrance?
How much did it cost?
What did your partner complain about?
How long did you stay?
What was the best part?
What was the worst part?
Who took the photos?
What is in the funniest photo?
What was in your partner's bag?
Which famous person did you see?
What did you do on the way home?
What made your partner laugh?
What broke?
Who fell over?
What was written on the big sign?
How many other people were there?
What did the loudest person there look like?
Which day of the week was it?
What did you forget to bring?
Whose idea was it to go?
What was your partner afraid of?
What did you find on the floor?
What did you sit on?
What did you do when the lights went out?
Which hat did your partner wear?
What did you buy?
What was the wifi password?
Who called you while you were there?
What did you talk about the whole time?
What was the strangest thing you saw?
What did you do while you waited?
How long was the queue?
What did your partner spill?
Which colour was your partner's coat?
Who gave you directions?
What did the staff wear?
What was for dessert?
Which game did you play?
What did you win?
Who fell asleep?
What did you promise never to do again?
What did you borrow, and from whom?
What did you leave behind?
What did the person next to you do?
What did you see through the window?
What did the staff ask you to stop doing?
Who was late, and why?
What was on your partner's T-shirt?
What did you hide?
What was the first thing your partner said?
What was the last thing your partner said?
What sound did you hear all the time?
Which vehicle was parked outside?
What did you write in the guest book?
Which language did the other visitors speak?
How many stairs were there?
What did your partner put in their pocket?
What did you have to sign?
Who won the bet, and what was it about?
What did your partner sing?
What stained your clothes?
What was on the wall?
What did you feed to the birds?
What did you do with the umbrella?
Who recognised you?
What did you say when you left?
What was the secret handshake?
How did you celebrate?
What was closed?
What did you share?
What did your partner refuse to do?
What did you see on the roof?
Which body part did your partner hurt?
What did the child next to you ask?
What did you find in your food?
Which flavour of ice cream did your partner have?
What did you use as a map?
What was the emergency?
Who saved the day?
What did you do at exactly three o'clock?
What was the prize?
What did your partner whisper to you?
What did the dog do?
What did you try for the first time?
What did you pretend to be?
What was the name of the cat?
Which rule did you break?
What did you do with your phones?
How did you know that it was time to go?
What was the souvenir?
What did your partner win?
What was wrong with the toilet?
Who took the last biscuit?
What did you two agree never to tell anybody?
What was in the vending machine?
Which button did your partner press?
What did you dance to?
What fell from the sky?
What did your partner trip over?
Who was the most annoying person there?
What was the most expensive thing there?
What did the poster by the door show?
What did you throw away?
Which insect bothered you?
What did you name the pigeon?
What did you order, and what did you get instead?
What was your partner's excuse?
What did you carry all day?
What colour was the carpet?
How many times did you get lost?
What did your partner do with the spoon?
What was the temperature?
What did you do when it started to rain?
Who did you mistake for somebody else?
What was the name of the band?
Which flowers were there?
What did you two have in your hands when you left?
What did the old man tell you?
Which sport did your partner try?
What did you read there?
What did you knock over?
What was the special offer?
Which tooth hurt, and whose was it?
What did your partner dream about on the way home?
What kind of chairs were there?
What was in the suspicious box?
What was the surprise?
What did you count to pass the time?
How did your partner's hair look?
What made the alarm go off?
What did the clown want?
Which superhero was on the plaster?
What did you do for the last ten minutes?
What was under the table?
Which vegetable was there?
What did the letter say?
Who did your partner wave at?
What did you climb?
What did your partner do with the balloon?
What did you say to the police officer outside?
What was the first photo you took?
What sort of cake was it?
Which cartoon was on the television?
What was your seat number?
What did you do with the empty bottle?
What did your partner buy for their mother?
How did you two look when you came home?
What was your team called?
What did you eat on the way?
What was stuck to your shoe?
What did your partner forget?
What do you two always do there?
What was different from last time?
Which door did you use to leave?
What did you drop?
Who carried whom?
What was the code for the door?
Which word did your partner say all day?
What did you two build?
What did you do when nobody was looking?
What did your partner cry about?
What was the biggest thing there?
What was the smallest thing you bought?
Which instrument did somebody play?
What did the parrot say?
What was behind the curtain?
What did you have for breakfast that day?
Where did you park?
What did your partner draw?
What was your nickname that day?
What did you ask the staff?
What did you do with your coats?
Which game did you lose?
What did your partner smell of?
What was the traffic like?
What did you find in your pocket afterwards?
What did you see that nobody will believe?
What did your partner count?
Which cheese was it?
What did the baby do?
What did you two do about the wasp?
What was on the menu?
What did you give as a tip?
How did you find each other again?
What did your partner eat too much of?
What was the background noise?
Which bag did you carry?
What would you do differently next time?
What did you see in the car park?
What did the speaker announce?
`);
