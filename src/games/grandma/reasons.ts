export type Prop = 'cards' | 'guitar' | 'cake' | 'helmet' | 'suitcase' | 'cup' | 'balloon' | 'fish';

/** Where Grandma wants to go tonight. `free` is what the TV says when she gets there. */
export interface Reason {
  id: string;
  to: string;
  prop: Prop;
  line: string;
  free: string;
}

const reason = (id: string, to: string, prop: Prop, line: string, free: string): Reason => ({ id, to, prop, line, free });

export const REASONS: Reason[] = [
  reason('bingo', 'the bingo final', 'cards', 'Tonight is the bingo final. She has waited all year, and she knows where the other players sleep.', 'Two rows and a full house. She is not even sorry.'),
  reason('casino', 'the casino', 'cards', 'She is on her way to the casino, with a handbag full of coins from the sofa.', 'She put the sofa coins on red. It was red.'),
  reason('metal', 'a heavy metal concert', 'guitar', 'There is a heavy metal concert tonight, and she has a ticket for the front row.', 'Front row. The drummer is afraid of her.'),
  reason('moto', 'the motorbike race', 'helmet', 'She has entered a motorbike race. She does not have a motorbike. Yet.', 'Third place, on a borrowed motorbike.'),
  reason('poker', 'a secret poker game', 'cards', 'Somebody invited her to a secret poker game. That was a mistake, for them.', 'She won a boat. Nobody knows where she will park it.'),
  reason('cakes', 'the cake contest', 'cake', 'She wants to win the cake contest. Her secret ingredient is also not allowed.', 'First prize for the cake. The judges are still asleep.'),
  reason('spain', 'the night train to Spain', 'suitcase', 'She has a ticket for the night train to Spain, and only one swimsuit.', 'The train has left. She has the window seat.'),
  reason('wrestle', 'a wrestling match', 'cup', 'She is going to a wrestling match. She is not going to watch.', 'The Masked Granny wins in round one.'),
  reason('karaoke', 'the karaoke night', 'guitar', 'It is karaoke night, and she knows one song. It has eleven verses.', 'All eleven verses. The crowd went home after three.'),
  reason('circus', 'the circus', 'balloon', 'The circus is in town, and it needs somebody for the cannon.', 'She flew forty metres, and kept her hat on.'),
  reason('fishing', 'a night of fishing', 'fish', 'She has gone fishing. The sign says that fishing is forbidden. She read it, and laughed.', 'One huge fish. She named it after the mayor.'),
  reason('skate', 'the skate park', 'helmet', 'She bought a skateboard last week. The nurses thought it was a tray.', 'She landed the big jump. Her knees sent a letter.'),
  reason('wedding', 'a wedding of strangers', 'cake', 'There is a wedding tonight. She does not know these people. She knows about the buffet.', 'She gave a speech. Everybody cried. Nobody knows her.'),
  reason('disco', 'the disco', 'guitar', 'The disco opens at ten. Her dancing shoes have been under the bed since the war with the neighbours.', 'She taught the whole disco one dance. It was a waltz.'),
  reason('balloonride', 'a hot air balloon', 'balloon', 'She would like to steal a hot air balloon. She calls it borrowing, but higher.', 'Up, up and away. She waved. It was rude.'),
  reason('pirates', 'a pirate ship', 'suitcase', 'A pirate ship is looking for a captain. She has her own parrot, and one good eye.', 'Captain Granny sails at dawn. Or after her nap.'),
  reason('robbery', 'the sweet factory', 'cake', 'The sweet factory has no guards at night. She has checked. Twice.', 'Eight kilos of toffee. No witnesses. No teeth either.'),
  reason('football', 'the cup final', 'cup', 'It is the cup final, and the team is missing a goalkeeper. She has very wide elbows.', 'Not one goal got past the elbows.'),
  reason('chess', 'a chess tournament', 'cup', 'She plays chess tonight, against a computer. She has brought a glass of water, to pour on it.', 'Checkmate. The computer is drying in the corner.'),
  reason('rally', 'the tractor rally', 'helmet', 'The tractor rally starts tonight. The home has lost a tractor. It is only a coincidence.', 'She crossed the line first, and took the line with her.'),
  reason('opera', 'the opera', 'cup', 'She is going to the opera, because the main singer owes her money.', 'She got her money, and the solo.'),
  reason('surf', 'the midnight surf', 'fish', 'There will be big waves at midnight. She has an ironing board, and an idea.', 'She rode the big wave, and ironed a shirt.'),
  reason('moon', 'a flight to the moon', 'helmet', 'A rocket leaves tonight, and they need volunteers. She told them she was forty.', 'She is on the moon. She says that it needs dusting.'),
  reason('hotdogs', 'the hot dog contest', 'cake', 'A contest for eating hot dogs. She has had nothing since breakfast. Breakfast was yesterday.', 'Thirty-one hot dogs. Then she asked about dessert.'),
  reason('gang', 'a meeting of her gang', 'suitcase', 'Her knitting club meets tonight. They call it a club. The police call it something else.', 'The gang is back together. Hide your wool.'),
  reason('tv', 'a television show', 'balloon', 'She will be on television tonight, live. The family is hoping to stop that.', 'She told the whole country about your baby photos.'),
  reason('zoo', 'the zoo', 'fish', 'She wants to visit a penguin at the zoo. They have been writing to each other.', 'The penguin says hello. It lives with her now.'),
  reason('auction', 'an auction', 'suitcase', 'There is an auction tonight. She plans to buy a castle, and pay with a coupon.', 'Sold, to the lady with the coupon.'),
  reason('boxing', 'the boxing club', 'cup', 'She has a fight at the boxing club. They call her the Handbag.', 'One punch. It was the handbag.'),
  reason('parachute', 'a parachute jump', 'balloon', 'She has booked a parachute jump. She has knitted the parachute herself.', 'The parachute worked. It is also a lovely jumper.'),
  reason('racing', 'the snail races', 'cup', 'She is going to bet on the snail races. The nurses took her last snail away.', 'Her snail came first. It took the whole night.'),
  reason('ghosts', 'a haunted house', 'balloon', 'She is going to spend a night in a haunted house. The ghosts have not been told.', 'The ghosts have moved out. They were very polite about it.'),
  reason('fireworks', 'the fireworks', 'guitar', 'She loves fireworks. The people of the fireworks do not love her.', 'She lit them all at once. It was beautiful, and short.'),
  reason('buffet', 'the all-night buffet', 'cake', 'There is a buffet that never closes. She sees that as a challenge.', 'The buffet has closed. She won.'),
  reason('duel', 'a duel at the port', 'fish', 'She has a duel tonight, over a recipe for fish soup. It is a long story, with a short ending.', 'She won the duel. The soup needs more salt.'),
  reason('mountain', 'the highest mountain', 'suitcase', 'She wants to climb a mountain, for the peace and quiet. Can you imagine why?', 'She is at the top. There is no phone signal. Bliss.'),
];
