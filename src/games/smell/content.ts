export type Half = 'north' | 'south';
export type PlaceId = 'wreck' | 'jungle' | 'cave' | 'lab' | 'nest' | 'beach' | 'river' | 'swamp' | 'meadow' | 'shop';

export interface Place {
  id: PlaceId;
  name: string;
  half: Half;
  /** Smell that you take away from there. */
  smell: number;
  /** For the map on the TV. */
  short: string;
  /** For the phone. */
  does: string;
}

export const PLACES: Place[] = [
  { id: 'wreck', name: 'The Wreck', half: 'north', smell: 1, short: 'Rescue +1', does: 'Repair the radio: the rescue moves 1 step, however many of you are here.' },
  { id: 'jungle', name: 'The Jungle', half: 'north', smell: 1, short: 'Find a new place', does: 'Discover a new place. You get its card.' },
  { id: 'cave', name: 'Snoring Cave', half: 'north', smell: 1, short: '+1 heart', does: 'Sleep among the bats, and get 1 heart back.' },
  { id: 'lab', name: 'The Sad Lab', half: 'north', smell: 1, short: '2 trick cards', does: 'Search the empty laboratory: take 2 trick cards.' },
  { id: 'nest', name: 'The Nest', half: 'north', smell: 2, short: 'Dinner goes back 1', does: 'Hide its spoons: the dinner track goes back 1 step.' },
  { id: 'beach', name: 'Bone Beach', half: 'south', smell: 0, short: '1 trick card', does: 'Look through the luggage: take 1 trick card.' },
  { id: 'river', name: 'Warm River', half: 'south', smell: 0, short: 'Wash, keep the card', does: 'Wash off all your smell. This card always comes back.' },
  { id: 'swamp', name: 'Old Swamp', half: 'south', smell: 2, short: 'All cards back', does: 'Dig up all your other used cards.' },
  { id: 'meadow', name: 'Soap Meadow', half: 'south', smell: 0, short: 'No trail tomorrow', does: 'The flowers hide every smell: tomorrow nobody leaves a trail.' },
  { id: 'shop', name: 'The Gift Shop', half: 'south', smell: 1, short: 'All: 1 card back', does: 'Everybody takes back their oldest used card. No refunds.' },
];
export const placeOf = (id: PlaceId) => PLACES.find((p) => p.id === id)!;
export const START: PlaceId[] = ['wreck', 'jungle', 'beach', 'river', 'swamp'];

export type TrickId = 'soap' | 'fan' | 'bar' | 'pack' | 'thoughts' | 'sandwich' | 'dead' | 'shield' | 'flare' | 'map' | 'radio' | 'tape';
export interface Trick {
  id: TrickId;
  name: string;
  does: string;
  /** Works at once, for all to see. The others stay secret until the reveal. */
  now?: boolean;
}
export const TRICKS: Trick[] = [
  { id: 'soap', name: 'Last Soap', does: 'Wash off all your smell, right now.', now: true },
  { id: 'fan', name: 'Big Fan', does: 'Nobody leaves a trail today. Only before the sniff.', now: true },
  { id: 'bar', name: 'Old Biscuit', does: 'Get 1 heart back, right now.', now: true },
  { id: 'pack', name: 'Deep Pockets', does: 'Take back all your used cards, right now.', now: true },
  { id: 'thoughts', name: 'Second Thoughts', does: 'After the sniff, secretly go to another place.' },
  { id: 'sandwich', name: 'Ham Sandwich', does: 'If you are caught, it eats the sandwich, and you stay free.' },
  { id: 'dead', name: 'Play Dead', does: 'If you are caught, you lose no hearts.' },
  { id: 'shield', name: 'Brave Face', does: 'If you are caught, the others in your place escape.' },
  { id: 'flare', name: 'Flare Gun', does: 'The rescue moves 1 step, even if you are caught.' },
  { id: 'map', name: 'Tourist Map', does: 'Discover a new place, even if you are caught.' },
  { id: 'radio', name: 'Do It Twice', does: 'Your place helps you twice today.' },
  { id: 'tape', name: 'Sticky Tape', does: 'If the creature plays a hunt card today, it does nothing.' },
];
export const trickOf = (id: TrickId) => TRICKS.find((t) => t.id === id)!;

export type HuntId = 'roar' | 'burp' | 'tongue' | 'nose' | 'cable' | 'fog' | 'fingers' | 'feast' | 'mud' | 'chewing' | 'sulk' | 'howl';
export interface Hunt {
  id: HuntId;
  name: string;
  does: string;
  /** Needs the drool, which comes later in the game. */
  late?: boolean;
}
export const HUNTS: Hunt[] = [
  { id: 'roar', name: 'Big Roar', does: 'Whoever is caught loses 2 hearts.' },
  { id: 'burp', name: 'Burp Cloud', does: 'Every passenger smells 1 more.' },
  { id: 'tongue', name: 'Long Tongue', does: 'The drool catches people too.', late: true },
  { id: 'nose', name: 'Second Nostril', does: 'At once: a second trail, from the next smelliest.' },
  { id: 'cable', name: 'Chewed Cable', does: 'The rescue ship does not come closer tonight.' },
  { id: 'fog', name: 'Bad Breath', does: 'No place helps anybody today.' },
  { id: 'fingers', name: 'Sticky Paws', does: 'Whoever is caught also loses 2 place cards.' },
  { id: 'feast', name: 'Extra Hungry', does: 'A catch moves the dinner track 1 more step.' },
  { id: 'mud', name: 'Big Wet Lick', does: 'Whoever is caught smells as bad as possible.' },
  { id: 'chewing', name: 'Loud Chewing', does: 'Secret trick cards do nothing today.' },
  { id: 'sulk', name: 'Bad Loser', does: 'If it catches nobody, everybody smells 2 more.' },
  { id: 'howl', name: 'Sad Howl', does: 'Everybody with all their hearts loses 1.' },
];
export const huntOf = (id: HuntId) => HUNTS.find((c) => c.id === id)!;

/** What each passenger smells of. */
export const SCENTS = ['old cheese', 'wet dog', 'gym socks', 'garlic', 'fried fish', 'boiled eggs'];
