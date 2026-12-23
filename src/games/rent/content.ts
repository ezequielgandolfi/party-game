export const MONSTERS = [
  { id: 'pigeon', name: 'Mega Pigeon', likes: 'Statues' },
  { id: 'granny', name: 'Lava Grandma', likes: 'Hot tea' },
  { id: 'octopus', name: 'Octopus & Sons', likes: 'Handshakes' },
  { id: 'sofa', name: 'The Sofa', likes: 'Lost coins' },
  { id: 'broccoli', name: 'Broccolisaurus', likes: 'Not being eaten' },
  { id: 'duck', name: 'Duckzilla', likes: 'Big baths' },
  { id: 'hamster', name: 'Hamster of Doom', likes: 'Tiny wheels' },
  { id: 'teapot', name: 'Earl Grave', likes: 'No milk' },
] as const;

export type MonsterId = (typeof MONSTERS)[number]['id'];
export const monsterOf = (id: string) => MONSTERS.find((m) => m.id === id)!;

/** What a card changes for as long as somebody has it. */
export type Perk =
  | 'dice' | 'rolls' | 'claw' | 'stomp' | 'armour' | 'thorns' | 'health' | 'rent' | 'enter' | 'bath' | 'income' | 'regen' | 'peace'
  | 'discount' | 'collector' | 'ones' | 'twos' | 'threes' | 'straight' | 'set' | 'pickpocket' | 'bounty' | 'spare' | 'insured' | 'alarm'
  | 'exit' | 'nurse' | 'magnet';

/** What a card does once, when somebody buys it. */
export type Trick =
  | 'points' | 'heal' | 'blast' | 'cityBlast' | 'robLeader' | 'tax' | 'wallets' | 'lottery' | 'taxi' | 'party' | 'selfie' | 'again'
  | 'trophies' | 'repo';

export interface PowerCard {
  id: string;
  name: string;
  does: string;
  cost: number;
  keep?: Partial<Record<Perk, number>>;
  once?: [trick: Trick, amount: number];
}

export const CARDS: PowerCard[] = [
  { id: 'arm', name: 'Spare Arm', does: 'You roll one more die', cost: 6, keep: { dice: 1 } },
  { id: 'coffee', name: 'Bucket of Coffee', does: 'You can roll once more every turn', cost: 5, keep: { rolls: 1 } },
  { id: 'ring', name: 'Friendly Knuckles', does: 'Your attacks do 1 more damage', cost: 5, keep: { claw: 1 } },
  { id: 'boots', name: 'Enormous Boots', does: 'You always have 1 claw, without rolling it', cost: 6, keep: { stomp: 1 } },
  { id: 'helmet', name: 'Saucepan Helmet', does: 'Every attack hurts you 1 less', cost: 6, keep: { armour: 1 } },
  { id: 'cactus', name: 'Cactus Pyjamas', does: 'Whoever hits you loses 1 health', cost: 4, keep: { thorns: 1 } },
  { id: 'lunch', name: 'Second Stomach', does: '2 more health, and room for it', cost: 4, keep: { health: 2 } },
  { id: 'increase', name: 'Rent Increase', does: '1 more point when your turn starts in the city', cost: 5, keep: { rent: 1 } },
  { id: 'carpet', name: 'Red Carpet', does: '1 more point when you move into the city', cost: 3, keep: { enter: 1 } },
  { id: 'bath', name: 'Rooftop Bathtub', does: 'Your hearts also work in the city', cost: 5, keep: { bath: 1 } },
  { id: 'piggy', name: 'Nervous Piggy Bank', does: '1 coin at the start of your turns', cost: 4, keep: { income: 1 } },
  { id: 'soup', name: 'Endless Soup', does: '1 health at the start of your turns', cost: 4, keep: { regen: 1 } },
  { id: 'halo', name: 'Good Behaviour', does: '1 point for every turn without claws', cost: 4, keep: { peace: 1 } },
  { id: 'loyalty', name: 'Loyalty Card', does: 'Cards cost you 1 coin less', cost: 3, keep: { discount: 1 } },
  { id: 'receipts', name: 'Box of Receipts', does: '1 point for every card you buy after this', cost: 4, keep: { collector: 1 } },
  { id: 'candle', name: 'Lonely Candle', does: 'Three 1s give 2 more points', cost: 3, keep: { ones: 2 } },
  { id: 'tutu', name: 'Tutu', does: 'Three 2s give 2 more points', cost: 3, keep: { twos: 2 } },
  { id: 'bears', name: 'Three Bears', does: 'Three 3s give 2 more points', cost: 4, keep: { threes: 2 } },
  { id: 'school', name: 'School Report', does: 'A 1, a 2 and a 3 together give 2 points', cost: 4, keep: { straight: 2 } },
  { id: 'album', name: 'Sticker Album', does: 'All six different faces give 5 points', cost: 3, keep: { set: 5 } },
  { id: 'fingers', name: 'Sticky Tentacle', does: 'You steal 1 coin from everybody you hit', cost: 4, keep: { pickpocket: 1 } },
  { id: 'bill', name: 'Final Reminder', does: '2 more points when you knock somebody out', cost: 4, keep: { bounty: 2 } },
  { id: 'cat', name: 'Borrowed Cat Life', does: 'Once, you stay on 5 health instead of falling', cost: 4, keep: { spare: 1 } },
  { id: 'insurance', name: 'Monster Insurance', does: 'You lose no points when you are knocked out', cost: 3, keep: { insured: 1 } },
  { id: 'clock', name: 'Rude Alarm Clock', does: 'You wake up with full health and all your dice', cost: 3, keep: { alarm: 1 } },
  { id: 'slide', name: 'Emergency Slide', does: 'Leave the city, and that attack does not hurt', cost: 4, keep: { exit: 1 } },
  { id: 'plaster', name: 'Giant Plaster', does: 'Rolling hearts heals 1 more', cost: 3, keep: { nurse: 1 } },
  { id: 'magnet', name: 'Greedy Magnet', does: 'Rolling coins gives 1 more', cost: 3, keep: { magnet: 1 } },
  { id: 'pizza', name: 'Pizza for Ninety', does: 'Heal 4 health', cost: 3, once: ['heal', 4] },
  { id: 'spa', name: 'Week at the Spa', does: 'Heal all your health', cost: 5, once: ['heal', 99] },
  { id: 'kiosk', name: 'Haunted Kiosk', does: '2 points', cost: 4, once: ['points', 2] },
  { id: 'flats', name: 'Block of Flats', does: '3 points', cost: 5, once: ['points', 3] },
  { id: 'tower', name: 'Wobbly Skyscraper', does: '4 points', cost: 7, once: ['points', 4] },
  { id: 'burp', name: 'Spicy Burp', does: 'Everybody else loses 2 health', cost: 4, once: ['blast', 2] },
  { id: 'quake', name: 'Belly Flop', does: 'Everybody else loses 3 health', cost: 6, once: ['blast', 3] },
  { id: 'piano', name: 'Piano Delivery', does: 'Others in the city lose 4 health', cost: 4, once: ['cityBlast', 4] },
  { id: 'letter', name: 'Angry Letter', does: 'Steal 2 points from the best of the others', cost: 4, once: ['robLeader', 2] },
  { id: 'tax', name: 'Surprise Tax', does: 'Steal 1 point from everybody', cost: 5, once: ['tax', 1] },
  { id: 'wallets', name: 'Hole in the Pocket', does: 'Steal 2 coins from everybody', cost: 3, once: ['wallets', 2] },
  { id: 'lottery', name: 'Lottery Ticket', does: 'Between 1 and 8 coins, with luck', cost: 3, once: ['lottery', 8] },
  { id: 'taxi', name: 'Very Big Taxi', does: 'Move into the city now, and throw them out', cost: 3, once: ['taxi', 1] },
  { id: 'party', name: 'Street Party', does: 'Everybody heals 2, and you get 2 points', cost: 3, once: ['party', 2] },
  { id: 'selfie', name: 'Dangerous Selfie', does: '3 points, but you lose 3 health', cost: 3, once: ['selfie', 3] },
  { id: 'again', name: 'Double Breakfast', does: 'Play another turn right now', cost: 6, once: ['again', 1] },
  { id: 'trophies', name: 'Trophy Cabinet', does: '1 point, and 1 more for each card you have', cost: 4, once: ['trophies', 1] },
  { id: 'repo', name: 'Repossession', does: 'The best of the others with a card loses one', cost: 3, once: ['repo', 1] },
];

export const cardOf = (id: string) => CARDS.find((card) => card.id === id)!;
