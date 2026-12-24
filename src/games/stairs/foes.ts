export interface Move {
  /** What it says above its head. */
  name: string;
  hit?: number;
  times?: number;
  cover?: number;
  grumpy?: number;
  heal?: number;
  wobbly?: number;
  tired?: number;
  /** Useless cards for the player. */
  leaflets?: number;
}
export interface Foe {
  name: string;
  text: string;
  health: number;
  /** It goes through these in order, again and again. */
  moves: Move[];
}

export const LOW: Record<string, Foe> = {
  mat: { name: 'Unwelcome Mat', text: 'It says GO AWAY, in a nice font', health: 34, moves: [{ name: 'Trip you up', hit: 8 }, { name: 'Lie flat', cover: 6 }, { name: 'Fold itself', hit: 10 }] },
  bulb: { name: 'Nervous Light Bulb', text: 'It has been about to die since 1998', health: 29, moves: [{ name: 'Flicker', tired: 1, hit: 4 }, { name: 'Buzz loudly', grumpy: 2 }, { name: 'Spark', hit: 9 }] },
  bunny: { name: 'Dust Bunny', text: 'It is made of you, mostly', health: 31, moves: [{ name: 'Hop into your eye', hit: 5 }, { name: 'Collect dust', heal: 5, grumpy: 1 }, { name: 'Hop again', hit: 7 }] },
  sign: { name: 'Wet Floor Sign', text: 'The floor is dry. It lies', health: 32, moves: [{ name: 'Warn you', wobbly: 2 }, { name: 'Fall on you', hit: 9 }, { name: 'Snap shut', hit: 7 }] },
  pigeons: { name: 'Pigeon Committee', text: 'They voted against you', health: 30, moves: [{ name: 'Peck in turns', hit: 2, times: 3 }, { name: 'Hold a meeting', grumpy: 1, cover: 4 }, { name: 'Peck together', hit: 10 }] },
  umbrella: { name: 'Forgotten Umbrella', text: 'Its owner moved out. It did not', health: 31, moves: [{ name: 'Open suddenly', cover: 7, hit: 3 }, { name: 'Poke', hit: 9 }, { name: 'Poke harder', hit: 12 }] },
};
export const HIGH: Record<string, Foe> = {
  snake: { name: 'Banister Snake', text: 'You were holding on to it', health: 64, moves: [{ name: 'Squeeze', hit: 11 }, { name: 'Hiss', wobbly: 2, cover: 6 }, { name: 'Bite', hit: 16 }] },
  dog: { name: 'Very Long Dog', text: 'It has been passing for ten minutes', health: 73, moves: [{ name: 'Lean on you', hit: 10 }, { name: 'Lick your face', tired: 2, hit: 4 }, { name: 'Wag everything', hit: 4, times: 3 }] },
  plant: { name: 'Neglected Plant', text: 'Nobody watered it. It drank something else', health: 62, moves: [{ name: 'Grow', grumpy: 2, heal: 4 }, { name: 'Whip', hit: 8 }, { name: 'Whip twice', hit: 4, times: 2 }] },
  hoover: { name: 'Wild Vacuum Cleaner', text: 'It is looking for its owner. He is inside', health: 67, moves: [{ name: 'Swallow a sock', hit: 8, leaflets: 1 }, { name: 'Make noise', tired: 1, cover: 7 }, { name: 'Full power', hit: 17 }] },
  alarms: { name: 'Smoke Alarm Choir', text: 'All of them have low batteries', health: 59, moves: [{ name: 'Beep', hit: 3, times: 3 }, { name: 'Beep in harmony', wobbly: 1, tired: 1 }, { name: 'Beep forever', hit: 3, times: 5 }] },
  sofa: { name: 'Stuck Sofa', text: 'Two men tried to turn it. It ate them', health: 70, moves: [{ name: 'Block the way', cover: 12 }, { name: 'Slide down', hit: 16 }, { name: 'Find old coins', cover: 6, grumpy: 2 }] },
  laundry: { name: 'Haunted Laundry', text: 'One sock is always missing. It knows', health: 63, moves: [{ name: 'Wrap you up', tired: 2, cover: 5 }, { name: 'Slap you wetly', hit: 13 }, { name: 'Drip', hit: 7, leaflets: 1 }] },
  boiler: { name: 'Bad-Tempered Boiler', text: 'It was repaired by an uncle', health: 70, moves: [{ name: 'Rumble', grumpy: 2 }, { name: 'Hiss steam', hit: 11 }, { name: 'Burst a pipe', hit: 14 }] },
};
export const TOUGH: Record<string, Foe> = {
  neighbour: { name: 'Neighbour From Below', text: 'He heard you walking. Every step', health: 76, moves: [{ name: 'Knock with a broom', hit: 5, times: 2 }, { name: 'Take notes', grumpy: 2 }, { name: 'Leave a note', leaflets: 2, hit: 7 }, { name: 'Call the office', hit: 16 }] },
  prams: { name: 'Two Double Prams', text: 'They came to block the stairs, and to chat', health: 81, moves: [{ name: 'Roll over your foot', hit: 5, times: 2 }, { name: 'Take up space', cover: 12 }, { name: 'Cry in stereo', hit: 4, times: 4 }] },
  statue: { name: 'Statue of the Architect', text: 'He forgot the lift. He is not sorry', health: 84, moves: [{ name: 'Look down on you', wobbly: 2, tired: 1 }, { name: 'Lose an arm', hit: 15 }, { name: 'Stand firm', cover: 12, grumpy: 1 }] },
  moth: { name: 'The Big Moth', text: 'It ate the lamp, and then the coats', health: 73, moves: [{ name: 'Flap', hit: 3, times: 3 }, { name: 'Eat your sleeve', hit: 9, heal: 6 }, { name: 'Shake off dust', tired: 2, grumpy: 2 }] },
};
export const BOSSES: Record<string, Foe> = {
  caretaker: { name: 'The Caretaker', text: 'He just mopped here', health: 150, moves: [{ name: 'Jingle the keys', wobbly: 2, grumpy: 1 }, { name: 'Swing the mop', hit: 14 }, { name: 'Read the house rules', leaflets: 2, cover: 12 }, { name: 'Mop you away', hit: 7, times: 3 }] },
  landlord: { name: 'The Landlord', text: 'You owe him for the air, too', health: 144, moves: [{ name: 'Raise the rent', grumpy: 3 }, { name: 'Send bills', hit: 8, leaflets: 2 }, { name: 'Count money', cover: 10, heal: 8 }, { name: 'Throw you out', hit: 20 }] },
  lift: { name: 'The Lift', text: 'It was working all along', health: 156, moves: [{ name: 'Ding', cover: 14 }, { name: 'Close the doors', hit: 9, times: 2 }, { name: 'Play music', tired: 2, wobbly: 2 }, { name: 'Drop', hit: 23 }] },
};
export const FOES: Record<string, Foe> = { ...LOW, ...HIGH, ...TOUGH, ...BOSSES };
