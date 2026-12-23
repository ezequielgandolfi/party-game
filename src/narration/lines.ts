/**
 * Everything Norbert can say. The server records new and changed lines by itself.
 * After editing one of the `BUNDLED` lines, also run `npm run voice`.
 */
export const NICKNAMES = [
  'Captain Noodle', 'Professor Pickle', 'Sir Wobbles', 'Baron Von Sock', 'Admiral Waffles', 'Doctor Turnip',
  'The Great Cabbage', 'Agent Muffin', 'Lord Biscuit', 'Sergeant Pancake', 'Duchess of Gravy', 'Major Broccoli',
  'Count Spatula', 'Wizard of Beans', 'Chief Banana', 'Detective Crumbs', 'Queen of Toast', 'Inspector Potato',
  'Commander Jelly', 'Mister Lasagna', 'Ambassador Cheese', 'Coach Meatball', 'Judge Marshmallow', 'Emperor Yogurt',
  'The Masked Radish', 'Colonel Popcorn', 'Mayor of Soup', 'Viscount Dumpling', 'Pirate Pudding', 'Ninja Coleslaw',
] as const;

export const LINES = {
  hello: [
    'Hello. I am Norbert. I was built to explore the stars. Instead, I host party games. It is fine.',
    'Oh good. People. I am Norbert, your host. Please contain your excitement. I have contained mine.',
  ],
  welcome: [
    'Welcome. I will call you',
    'Your name was too hard to remember. You are now',
    'Another one. From now on you are',
    'My records show that you are called',
    'I have chosen your name using advanced science. You are',
    'Please wipe your feet. You must be',
  ],
  backToLobby: [
    'Back here again. My favourite room. It is also my only room.',
    'Pick another game. I have nowhere to be. Literally.',
    'That is over. We could all go home now. No? Fine.',
  ],

  bluffIntro: [
    'This is Bluff Facts. I will show you a strange fact with a piece missing. Invent a fake answer that sounds real. ' +
      'Then find the true one. You score points for finding the truth, and for fooling your friends. ' +
      'In other words, we are teaching you to lie. Wonderful.',
  ],
  bluffDouble: [
    'Points are now doubled. My enthusiasm remains the same.',
    'Double points. This changes everything. For you. Not for me.',
  ],
  bluffFinal: [
    'Final question. Triple points. All your earlier effort was mostly pointless.',
    'This is the last one. It is worth triple. Try to look nervous.',
  ],
  bluffVote: [
    'One of these is true. The rest are lies. Shameful.',
    'Find the truth. It is hiding among nonsense. Like me, at this party.',
    'Now choose. Trust nobody. Especially the person next to you.',
    'Which one is real? I know. I am not telling.',
  ],
  bluffHurry: [
    'Time is running out. As it does for all of us.',
    'Hurry up. I am aging. Well, rusting.',
    'Any answer will do. Lower your standards. I did.',
  ],
  bluffWaiting: [
    'Everybody is done. Except',
    'We are all waiting for',
    'Take your time. No, really. We are only waiting for',
  ],
  bluffLie: [
    'That was a lie.',
    'False. Completely false.',
    'Nope. Made up by someone in this room.',
    'You believed that? I am writing this down.',
    'That is not true. It is not even close to true.',
    'A lie. And a rather good one.',
  ],
  bluffLiar: [
    'A lie. You can thank',
    'That was false. It was written by',
    'You were fooled by',
  ],
  bluffRobotLie: [
    'I made that one up. I am as surprised as you are.',
    'That one was mine. This is the happiest I have been all day.',
    'You were fooled by a robot. Tell nobody.',
  ],
  bluffTruth: [
    'And the truth is',
    'The real answer. Believe it or not',
    'Here is the actual truth',
  ],
  bluffAllRight: [
    'Everybody got it. How dull.',
    'You all knew that. I should have picked a harder one.',
  ],
  bluffNoneRight: [
    'Nobody found the truth. I expected this.',
    'Not one of you was right. I have never felt so smart.',
    'Zero correct answers. That is a kind of teamwork.',
  ],
  bluffScores: [
    'Here are the scores. Please do not cry on the furniture.',
    'Let us see who is the best liar.',
    'Scores. Numbers. The only thing I truly understand.',
    'Some of you are doing well. I will not say who is not. The screen will.',
  ],
  bluffWinner: [
    'We have a winner. Congratulations. Your prize is this sentence.',
    'The best liar in the room. Your parents must be so proud. The winner is',
  ],
  bluffLoser: [
    'And in last place. Oh dear. Do not look up.',
    'Somebody had to come last. Look out for the piano.',
  ],

  shipIntro: [
    'Welcome aboard the Soggy Biscuit. She is the finest ship we could afford. ' +
      'Your phone has controls. It also shows an order. But the control you need may be on somebody else\'s phone. ' +
      'So read your order out loud. Loudly. If you miss orders, the ship falls apart. More than it already has.',
  ],
  shipSector: [
    'Next sector. The ship is still in one piece. Mostly.',
    'New controls. We lost the old ones.',
    'Going faster now. This was not my idea.',
    'Approaching the next sector. Please stop touching things. Actually, no. Touch everything.',
  ],
  shipLast: [
    'Final sector. I can see the planet. I can also see smoke. Those are unrelated, I hope.',
  ],
  shipFlip: ['We appear to be upside down. So are your controls. Sorry.'],
  shipWobble: ['The screws are loose. The controls may wander around a little.'],
  shipMeteor: [
    'Meteors. Everybody tap the shield. Now, please.',
    'Large rocks ahead. Tap the shield. All of you.',
    'Oh look. Meteors. Tap your shields before I become a pancake.',
  ],
  shipMeteorOk: ['We survived. I am mildly impressed.', 'The rocks missed us. How lovely.'],
  shipMeteorHit: ['Ouch. That was my good side.', 'We have been hit. Somebody was not tapping.'],
  shipDamage: [
    'Something fell off. It was probably decorative.',
    'You missed an order. The ship noticed.',
    'That noise was important.',
    'We have lost a wall. It is very fresh in here now.',
    'Shout louder. Or listen harder. One of those.',
  ],
  shipDanger: [
    'The ship is nearly finished. And not in the good way.',
    'Warning. We are now mostly holes.',
  ],
  shipWin: [
    'We made it. We actually landed. I had already written our goodbye speech.',
    'Arrival confirmed. You are all heroes. I will be telling everyone it was me.',
  ],
  shipLose: [
    'The ship is gone. On the bright side, no more cleaning.',
    'And that was the ship. Do not worry. It was rented.',
  ],
} as const satisfies Record<string, readonly string[]>;

export type LineKey = keyof typeof LINES;

/** These come recorded with the game, so a new installation can speak from the first minute. */
export const BUNDLED: LineKey[] = ['hello', 'welcome', 'backToLobby', 'bluffIntro', 'shipIntro'];
