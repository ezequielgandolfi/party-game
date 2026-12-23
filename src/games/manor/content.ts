import type { WeaponKind } from './view.ts';

export interface Weapon { id: string; name: string; kind: WeaponKind; power: number; room: number }

const weapon = (id: string, name: string, kind: WeaponKind, power: number, room: number): Weapon => ({ id, name, kind, power, room });

export const WEAPONS: Weapon[] = [
  weapon('telescope', 'Boxing telescope', 'fall', 3, 0),
  weapon('meteor', 'Pet meteorite', 'squash', 5, 0),
  weapon('pillow', 'Pillow full of bricks', 'squash', 3, 1),
  weapon('bed', 'Hungry folding bed', 'squash', 4, 1),
  weapon('blanket', 'Wet electric blanket', 'zap', 3, 1),
  weapon('duck', 'Electric duck', 'zap', 4, 2),
  weapon('soap', 'Carefully placed soap', 'fall', 2, 2),
  weapon('moose', 'Loose moose head', 'squash', 4, 3),
  weapon('bear', 'Stuffed bear on a spring', 'fall', 3, 3),
  weapon('books', 'All 40 encyclopedias', 'squash', 4, 4),
  weapon('ink', 'Cup of ink called tea', 'poison', 3, 4),
  weapon('chair', 'Rocket armchair', 'boom', 5, 4),
  weapon('armour', 'Wobbly suit of armour', 'squash', 4, 5),
  weapon('portrait', 'Heavy portrait, thin nail', 'squash', 3, 5),
  weapon('piano', 'Grand piano on a rope', 'squash', 5, 6),
  weapon('chandelier', 'Chandelier and scissors', 'squash', 4, 6),
  weapon('marbles', 'Two hundred marbles', 'fall', 2, 6),
  weapon('soup', 'Exploding soup', 'boom', 4, 7),
  weapon('candles', 'Dynamite candlestick', 'boom', 5, 7),
  weapon('barrel', 'Runaway barrel', 'fall', 3, 8),
  weapon('cork', 'Champagne cannon', 'boom', 3, 8),
  weapon('flask', 'Fizzing green flask', 'boom', 4, 9),
  weapon('jar', 'Lightning in a jar', 'zap', 5, 9),
  weapon('scone', 'Poisoned scone', 'poison', 4, 10),
  weapon('turkey', 'Frozen turkey', 'squash', 3, 10),
  weapon('banana', 'Banana skin', 'fall', 2, 10),
  weapon('mushrooms', 'Suspicious mushrooms', 'poison', 4, 11),
  weapon('bees', 'Hatbox full of bees', 'zap', 3, 11),
];
/** For somebody without anything better. It belongs in no room. */
export const PUSH = weapon('push', 'A good push', 'fall', 1, -1);

export type LuckArt = 'bird' | 'coin' | 'phone' | 'shoe' | 'cat' | 'hat' | 'tea' | 'door' | 'wind' | 'nap' | 'letter' | 'sneeze';
/** Why nothing happened to the count. */
export const LUCK: [art: LuckArt, text: string][] = [
  ['bird', 'A pigeon flew in.'], ['bird', 'A swan needed the space.'], ['bird', 'His parrot shouted: duck!'], ['bird', 'An owl was in the way.'],
  ['coin', 'He bent down for a coin.'], ['coin', 'He stopped to count his money.'], ['coin', 'His wallet is thicker than a wall.'], ['coin', 'It was a chocolate coin. He ate it.'],
  ['phone', 'The telephone rang.'], ['phone', 'Wrong number. Right moment.'], ['phone', 'His sister called about the cheese.'],
  ['shoe', 'His shoelace was open.'], ['shoe', 'He put on two left shoes, and walked in circles.'], ['shoe', 'His slipper stuck to the floor.'], ['shoe', 'He tripped, and missed it all.'],
  ['cat', 'The cat took it.'], ['cat', 'He stopped to stroke a cat. It was a cushion.'], ['cat', 'The cat sat on the plan.'], ['cat', 'He followed a mouse out of the way.'],
  ['hat', 'His hat blew off, and he ran after it.'], ['hat', 'His wig caught it.'], ['hat', 'He raised his hat to a lamp.'], ['hat', 'There was a second hat under his hat.'],
  ['tea', 'It was exactly tea time.'], ['tea', 'He went back for a biscuit.'], ['tea', 'He had spilled jam there, and stepped aside.'], ['tea', 'His spoon reflected it.'],
  ['door', 'He opened the wrong door.'], ['door', 'Somebody had moved the wall.'], ['door', 'He forgot why he came in, and left again.'], ['door', 'The floor had been waxed.'],
  ['wind', 'A draught. It is always a draught.'], ['wind', 'The curtain was hungrier.'], ['wind', 'An umbrella opened indoors. For once, it helped.'],
  ['nap', 'He fell asleep standing, and leaned left.'], ['nap', 'He was dreaming one step to the right.'], ['nap', 'He yawned at the perfect moment.'], ['nap', 'His pyjamas are made of iron.'],
  ['letter', 'He had an appointment elsewhere.'], ['letter', 'It was addressed to the neighbours.'], ['letter', 'He was reading the small print.'], ['letter', 'It was a public holiday.'],
  ['sneeze', 'He sneezed, and flew backwards.'], ['sneeze', 'He dropped his teeth, and dived for them.'], ['sneeze', 'His knee predicted rain, and moved.'], ['sneeze', 'He was dancing. Nobody knows why.'],
];

/** What the count says after he survived. */
export const REMARKS = [
  'Did somebody say biscuits?', 'Draughty in here.', 'Ah. New furniture.', 'I do love a quiet evening.', 'Is it Tuesday again?', 'You all look so tired.', 'What a helpful young person.',
  'I must have the ceiling looked at.', 'Have you seen my other slipper?', 'I feel ninety again.', 'Such a safe old house.', 'They do not build floors like they used to.',
  'Was that the doorbell?', 'My doctor says I am lucky.', 'I should walk more often.', 'Do close the window, dear.', 'That reminds me of the war.', 'Mind the carpet, please.',
  'I shall live to be two hundred.', 'Who left that there?', 'A tickle. How nice.', 'Splendid. Is there cake?', 'I never liked that wall.', 'You must all stay another week.',
];

const list = (prefix: string, texts: string[]) => texts.map((text, i) => ({ id: `${prefix}${i}`, text }));

/** Why somebody wants to get rid of him. */
export const MOTIVES = list('m', [
  'He borrowed your umbrella in 1987.', 'He calls you by the name of his horse.', 'He promised you the house. And everybody else.', 'He taught your parrot to insult you.', 'He gives you socks. One at a time.',
  'He tells the same story every dinner.', 'He ate your half of the wedding cake.', 'He beat you at chess, while asleep.', 'He left your letters to the goat.', 'He owes you eleven million and a sandwich.',
  'He sat on your violin. Twice.', 'He has the only key to the good biscuits.', 'He sold your bedroom to a museum.', 'He whistles before breakfast.', 'He painted a moustache on your portrait.',
  'He won the raffle. Every year. Since 1951.', 'He put you in his will, and then crossed you out.', 'He uses your diary to light the fire.', 'He invited you for a weekend, in 2009.', 'He charges you rent for the armchair.',
  'He named a disease after you.', 'He traded your car for a tuba.', 'He plays the tuba.', 'He says you have your aunt\'s knees.', 'He gave your seat to a stuffed otter.',
  'He laughs at your hat. You do not wear one.', 'He told the newspaper about the incident.', 'He has never once closed a door.', 'He read the last page of your book aloud.', 'He thinks you are the plumber.',
  'He turned your garden into a lake.', 'He pays you in old stamps.', 'He put your name on the bill.', 'He kept your trophy, to stop a door.', 'He keeps a list of your mistakes. In rhyme.',
  'He won your boat in a coin toss. With his coin.', 'He feeds your dinner to the armour.', 'He snores through four walls.', 'He said your soup was brave.', 'He hid your inheritance, and forgot where.',
  'He gave you a haircut. You were asleep.', 'He is allergic to being wrong.', 'He wears your slippers.', 'He has cut you out of every photograph.', 'He said you would grow into your face.',
  'He made you play the back half of the horse.', 'He tips you one penny. With a speech.', 'He put your cat in charge.',
]);

/** What suspects tell the detective. */
export const ALIBIS = list('a', [
  'I was asleep. In the armour.', 'I was counting the spoons.', 'I do not even know what a count is.', 'I was admiring a wall.', 'I have never been in a house.', 'It was like that when I came in.',
  'I was behind a curtain. All evening. Alone.', 'Ask the goat. The goat knows.', 'I was teaching a fish to swim.', 'I only came to use the bathroom.', 'I was writing him a birthday card.', 'I had my eyes closed. On purpose.',
  'My twin did it. I have no twin.', 'I was in the soup. It is complicated.', 'I am too short for that.', 'I was looking for my alibi.', 'I faint when I see furniture.', 'I was in another game.',
  'I loved him like a parking ticket.', 'I was polishing my halo.', 'I was ironing a cheese.', 'I thought it was a surprise party.', 'I was busy being innocent.', 'I can explain. No, I cannot.',
  'I was talking to the moose.', 'My hands were in my pockets. Both of them.', 'I was at the dentist. For fun.', 'I was stuck in a lift. We have no lift.', 'I tripped, and the rest was physics.', 'He seemed fine. Flatter than usual.',
  'I was hiding from somebody else.', 'I heard nothing, very clearly.', 'I was doing my taxes. Happily.', 'I do not remember tonight. Or Wednesday.', 'I was the one who screamed. Politely.', 'I am only here for the scones.',
  'I was measuring the rain.', 'Is this about the spoons?', 'I was holding a door for a ghost.', 'I was brushing the bear.',
]);

/** The front page. `{weapon}` and `{room}` are what ended him. */
export const HEADLINES = [
  'Count dead at last', 'Luck runs out', 'It was not the butler', 'Nobody saw anything', 'Old count, new carpet', 'Terrible accident, say all', 'Count leaves house for good', 'Police: "Oh well"',
  'Tea cancelled', 'Tragic, but tidy', 'He was only 97', 'Count finally notices',
];
