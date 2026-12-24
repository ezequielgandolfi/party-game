import type { GameId } from '../../shared/protocol.ts';

export interface Rules {
  goal: string;
  play: string[];
  /** Points, or how to win in games without them. */
  win: string[];
  /** What people ask in the middle of the game. */
  know?: string[];
}

/** What the lobby shows before a game. Numbers have to match the game's server. */
export const RULES: Record<GameId, Rules> = {
  bluff: {
    goal: 'Find the true answer among the lies of the other players, and make them believe yours.',
    play: [
      'The TV shows a strange fact with a missing word.',
      'Everybody writes a lie that could be true.',
      'All the lies and the truth appear together. Vote for the one you think is true.',
    ],
    win: ['Finding the truth: 1000 points.', 'Each player who believes your lie: 500 points.', 'There are 5 rounds. Rounds 3 and 4 count double, and the last one triple.'],
    know: ['No ideas? Ask Norbert for a lie on your phone.', 'With few players, Norbert adds some lies of his own.'],
  },
  ship: {
    goal: 'Everybody is in the same crew. Survive 5 sectors before the ship falls apart.',
    play: [
      'Your phone has a control panel, and an order with a time limit.',
      'The control in your order is usually on the phone of somebody else, so shout it out loud.',
      'Listen to the others at the same time, because they need your controls.',
      'When meteors come, everybody taps their phone as fast as possible to raise the shields.',
    ],
    win: ['You win or lose together.', 'A late order costs 1 of the 10 hull points, and meteors that hit cost 2.', 'Each finished sector repairs 3. The next one is faster.'],
    know: ['Some sectors shake the panels or turn them upside down. That is normal.'],
  },
  brain: {
    goal: 'Write the same answer as the others.',
    play: [
      'The TV asks something with many possible answers, such as a kind of fruit.',
      'Everybody writes one answer in secret. Do not look for the best one, look for the one the others will write.',
      'Before the points, you can join answers that mean the same.',
      'Rounds 3 and 6 are the opposite: write an answer that nobody else has.',
    ],
    win: ['Each other player with your answer: 250 points.', 'If the whole group agrees: 500 more for everybody.', 'In the opposite rounds, an answer that only you have: 500 points.', 'There are 8 rounds, and the last one counts double.'],
    know: ['In the opposite rounds, the others can vote against an answer that makes no sense.'],
  },
  doodle: {
    goal: 'Draw something odd, and hide its real title among fake ones.',
    play: [
      'Everybody gets a different secret title and draws it on their phone.',
      'The drawings appear one by one. Everybody except the artist invents a title for each.',
      'Then everybody votes for the title they think is the real one.',
    ],
    win: ['Finding the real title: 1000 points.', 'Each player who believes your title: 500 points.', 'The artist gets 500 points for each player who finds the real title.'],
    know: ['Do not write words in your drawing.'],
  },
  agents: {
    goal: 'Find the secret words of your team with clues of one word.',
    play: [
      'The TV shows a board of words. Only the player who gives the clues sees which are yours.',
      'They give one word and a number. "Water, 2" means that two of your words have to do with water.',
      'The team talks, and points at the same word to choose it. You can choose one more word than the number.',
      'A wrong word ends your turn.',
    ],
    win: [
      'With 4 players or more, there are two teams. The first one to find all its words wins.',
      'One word is a trap. The team that chooses it loses at once.',
      'With 3 players, you are one team with 3 missions. Find 7 words with 4 clues, and avoid the trap.',
    ],
    know: ['A clue cannot be a word on the board, or part of one.'],
  },
  monster: {
    goal: 'Answer questions, survive the monster, and be the first to escape from it.',
    play: [
      'There are 7 questions with several answers to choose from.',
      'Those who are wrong play a small game against the monster. The TV explains it each time.',
      'If you lose it, you become a ghost. Ghosts keep playing, and come back to life with a right answer or by surviving a small game.',
      'At the end comes the chase: each quick right answer is a step towards the exit, and a wrong one stops you for a moment.',
    ],
    win: ['Right answers and survival give coins. Being eaten costs some.', 'More coins mean a better start in the chase.', 'The first one out wins, even a ghost.'],
    know: ['If the monster catches you in the chase, you become a ghost and lose some steps, but you still run.'],
  },
  dial: {
    goal: 'Find a hidden spot between two opposites, with only one clue.',
    play: [
      'Everybody sees their own scale on the phone, such as cold and hot, with a secret spot on it.',
      'Write a clue that belongs exactly there. For a spot close to hot, "soup" could work.',
      'The clues appear one by one. Everybody except its author turns their dial to where they think the spot is.',
    ],
    win: ['The closer you are, the more you get: 1000, 600 or 300 points.', 'The author of the clue gets the average of the others, so help them.'],
    know: ['Talk about it as much as you like. The author has to stay quiet.'],
  },
  rooms: {
    goal: 'Leave the haunted house with as much treasure as you can.',
    play: [
      'All of you open one door after another, together.',
      'Behind a door there is treasure, which is shared by everybody inside, or a monster.',
      'After each door, choose in secret: leave with what you carry, or stay for more.',
      'The first time a monster appears, nothing happens. When the same monster appears again, everybody inside loses what they carry.',
    ],
    win: ['Only treasure that you took out of the house counts.', 'There are 5 houses. The richest player wins.'],
    know: ['Coins that cannot be shared stay on the floor. Whoever leaves takes them, and shares them with those who leave at the same time.', 'Leaving is safe, but you are out until the next house.'],
  },
  count: {
    goal: 'Put down all your numbers in order, from low to high, without talking.',
    play: [
      'Everybody gets secret numbers between 1 and 100. In level 1 you get one, in level 2 two, and so on.',
      'There are no turns. Put down your lowest number when you feel that nobody has a lower one.',
      'No talking and no signs. Only wait and feel the time: a high number waits longer.',
    ],
    win: ['You win or lose together. Finish the last level: 10 for two players, 8 for three, and 6 for more.', 'If somebody had a lower number, the group loses a life and those lower numbers are gone.', 'Some levels give a life or a focus.'],
    know: ['Focus: if everybody presses it, each player loses their lowest number for free. You have a few of these.', 'If nobody does anything for a long time, that costs a life too.'],
  },
  dice: {
    goal: 'Be the last player who still has dice.',
    play: [
      'Everybody rolls their dice in secret. Only you see yours.',
      'In turns, say how many dice of one number there are on the whole table, counting everybody. For example: four 5s.',
      'The next player has to say something higher, or call you a liar.',
      'Higher means more dice of any number, or the same amount of a higher number.',
      'When somebody calls, all dice are shown and counted.',
    ],
    win: ['If there are at least as many as you said, whoever called you loses a die. If there are fewer, you lose one.', 'Without dice, you are out.', 'From round 11, it costs two dice.'],
    know: ['Ones are stars. They count as any number, so you never bid on ones.', 'Players who are out guess whether each bid is true.'],
  },
  clues: {
    goal: 'Explain a secret with sentences made of silly tiles, or guess it first.',
    play: [
      'One player chooses a secret and explains it, but can only build sentences from the tiles on their phone.',
      'The sentences appear on the TV. The others type guesses, as many as they like.',
      'Everybody explains once or more, for 90 seconds each time.',
    ],
    win: ['The first to guess it gets 1000 points, the second 800, then 650, 500 and so on.', 'The player who explains gets more if more people guess it, and faster.'],
    know: ['The player who explains does not talk or make signs.', 'Wrong guesses cost nothing.'],
  },
  tasks: {
    goal: 'Take the funniest photo for each task.',
    play: [
      'The TV gives a silly task. You have 90 seconds to take a photo with your phone, anywhere in the house.',
      'All photos appear on the TV without names.',
      'Everybody gives a gold and a silver medal, but not to their own photo.',
    ],
    win: ['Gold: 300 points. Silver: 100 points.', 'The last task counts double.'],
    know: ['You can take the photo again as long as there is time.', 'The photos are deleted after the game.'],
  },
  defuse: {
    goal: 'Disarm 5 bombs together, before their time is up.',
    play: [
      'One player has the bomb on their phone. The others have the pages of its manual, and nobody shows their phone.',
      'The player with the bomb says what they see. The others look for it in their pages and say what to do.',
      'A bomb has several parts. Solve all of them to disarm it.',
      'With each new bomb, somebody else has it.',
    ],
    win: ['You win or lose together.', 'A mistake costs 10 seconds. With 3 mistakes, the bomb explodes.', 'After 3 explosions, the game is over.'],
    know: ['Each page says which part of the bomb it is for. Start with that.'],
  },
  sheep: {
    goal: 'You are one of 30 sheep. Do your jobs without being noticed, and find the other players.',
    play: [
      'Your phone shows the number of your sheep, and a joystick to walk.',
      'Your jobs are on the phone, such as eating hay or standing still at the gate.',
      'The other sheep are not players. Walk like them, because running straight to a job looks suspicious.',
      'When you think that a sheep is a player, point at it. You can do that twice per round.',
    ],
    win: ['All your jobs: 600 points, shared among them, and 300 more when you finish.', 'Catching a player: 400 points.', 'Never being caught: 200 points.', 'There are 3 rounds.'],
    know: ['If you point at a real sheep, yours says BAA, and everybody sees it.', 'If you are caught, you come back as another sheep.', 'In round 2 a dog appears, and in round 3 a bell calls the sheep to eat. Go with them.'],
  },
  knows: {
    goal: 'Guess what the others said about themselves.',
    play: [
      'First, everybody answers some questions about themselves in secret.',
      'Then the TV shows a question about one player, and the others guess what they answered.',
      'Once per game, you can say that you are sure.',
    ],
    win: ['A right guess: 1000 points, or 2000 if you were sure.', 'A wrong guess costs nothing, but being sure and wrong costs 500.', 'The player it is about gets up to 1000 points, more if more people know them.'],
    know: ['Answer honestly. Being easy to guess gives you points.'],
  },
  five: {
    goal: 'Survive tiny challenges that get faster and faster.',
    play: [
      'A short order appears, such as tapping the biggest number. Do it on your phone before the time is up.',
      'You start with about 5 seconds, and end with about 2.',
      'Every challenge is different, so read quickly.',
    ],
    win: ['Everybody has 3 lives. A failed challenge costs one.', 'The last player with lives wins.'],
    know: ['Without lives, you keep playing. With 3 good challenges in a row you come back, but only once.', 'If the last players all fail together, nobody loses a life.'],
  },
  costume: {
    goal: 'Go to the party in a costume that the fortune teller did not see.',
    play: [
      'There are 8 costumes on the TV. One player is the fortune teller, and secretly sees which ones are dangerous.',
      'The fortune teller must name two costumes as dangerous. It can be true or a lie.',
      'The others choose a costume in secret.',
      'Then the dangerous ones are shown, and whoever wears one is caught.',
    ],
    win: ['A safe costume: 1000 points, or 500 if somebody else wears the same.', 'The fortune teller gets more for each guest who is caught, up to 1600 points.'],
    know: ['Everybody is the fortune teller once, or twice with up to 4 players.', '3 costumes are dangerous at first, and 5 at the end.'],
  },
  closest: {
    goal: 'Guess a number, and then bet on the best guess.',
    play: [
      'The TV asks something with a number as the answer. Nobody is expected to know it.',
      'Everybody writes a guess in secret.',
      'All guesses appear in order. Put your two chips on the ones you believe in, yours or not.',
    ],
    win: ['The closest guess: 1000 points, and 1000 more if it is exact.', 'Each chip on the closest guess: 400 points in the middle, and more towards the ends.', 'There are 7 questions.'],
    know: ['Too high and too low are the same. Only the distance matters.', 'You can put both chips on the same guess.'],
  },
  skulls: {
    goal: 'Turn over discs without finding a skull, and make the others find yours.',
    play: [
      'Everybody has 4 discs: 3 flowers and 1 skull. Put one face down in secret.',
      'In turns, add another disc, or say how many discs you can turn over without a skull.',
      'After that, each player says a higher number or passes.',
      'The highest one has to do it, starting with all of their own discs. Then they choose from the others.',
    ],
    win: ['Do it twice and you win.', 'If you find a skull, you lose one of your discs.', 'Without discs, you are out. The last player left also wins.'],
    know: ['If you put down your own skull, you can still bid, to make somebody else go higher. But if nobody does, it is your problem.'],
  },
  hire: {
    goal: 'Convince the boss to give you a ridiculous job.',
    play: [
      'One player is the boss, and the TV shows the job.',
      'Each candidate gets 4 strange skills and keeps 2.',
      'You have 45 seconds to explain, out loud, why you are perfect for it.',
      'After 15 seconds, the TV shows a terrible flaw of yours. Explain that too.',
      'The boss chooses one candidate, and then somebody else is the boss.',
    ],
    win: ['Getting the job: 1000 points.', 'With 6 players or more, some of you are the crowd. Its favourite gets 500 points.'],
    know: ['Nothing has to be true. It only has to sound good.'],
  },
  alibi: {
    goal: 'Two suspects invent the same story. The detectives look for the mistakes in it.',
    play: [
      'The two suspects have 75 seconds to agree on what they did. Go somewhere else and whisper.',
      'Meanwhile, the detectives choose their questions.',
      'Then the suspects answer each question on their phones, without talking.',
      'The TV compares both answers.',
    ],
    win: [
      'Each answer that matches: 300 points for both suspects.',
      'Each answer that does not: 400 points for the detective who asked.',
      'If more than half match, the suspects are innocent and get 600 more. If not, each detective gets 300.',
    ],
    know: ['Suspects, agree on details: food, colours, times, and who was there.', 'Everybody is a suspect at least once.'],
  },
  friends: {
    goal: 'You have 2 secret friends, and you can lie about who they are. Be the last player with a friend.',
    play: [
      'In your turn, do one thing. Some are for everybody, and others need a certain friend.',
      'You can always say that you have the friend you need. If nobody doubts you, it works.',
      'If somebody doubts and you lied, you lose a friend. If you told the truth, the one who doubted loses one.',
      'For everybody: work for 1 coin, take a gift of 2, or pay 7 so that somebody loses a friend. Nobody can stop that last one.',
      'Banker: take 3 coins. Also stops gifts.',
      'Pickpocket: steal 2 coins from somebody. Also stops other pickpockets.',
      'Reporter: pay 3 coins, and somebody loses a friend.',
      'Diplomat: swap your friends for new ones. Also stops pickpockets.',
      'Lawyer: stops the reporter.',
    ],
    win: ['Without friends, you are out. The last player with a friend wins.'],
    know: ['Stopping something can be a lie too, and can be doubted.', 'With 10 coins or more, you have to pay the 7.', 'Your phone shows what you can do, so there is nothing to learn by heart.'],
  },
  gifts: {
    goal: 'Get rid of horrible presents. The first player with 4 of the same kind loses.',
    play: [
      'In your turn, choose a present from your phone, choose who gets it, and say what it is. You can lie.',
      'Whoever gets it says if that is true or a lie, and the present is unwrapped.',
      'If they are right, you keep the present. If they are wrong, they keep it.',
      'Or they look inside and pass it on to somebody who has not seen it, with the same story or a new one.',
      'The last one who can get it has to decide.',
      'Whoever keeps the present gives the next one.',
    ],
    win: ['The game ends when somebody has 4 of the same kind, or has no presents left to give in their turn. That player is last.', 'For the others, the fewest presents wins. If that is equal, the smallest set does.'],
    know: ['The presents that everybody keeps are always on the TV. With 3 of the same, you are in danger.', 'There are 8 of each present. 3 players use all 8 kinds, 4 players use 7, and more players use 6.'],
  },
  funeral: {
    goal: 'You look after a family. Make it as miserable as possible, and then bury it.',
    play: [
      'In your turn, play up to 2 of your 5 cards. You choose them on your phone.',
      'Sad news goes to your own family, and happy news to the others. The numbers change their mood.',
      'Everybody only remembers the last 3 events. A new one replaces the oldest.',
      'With a mood of −4 or less, somebody can have an ending. It works on any family, but only as the first card of your turn.',
      'Whoever is buried keeps that mood for good.',
      'There are also a few tricks: turn the newest event around, make somebody forget everything, or get a new hand for free.',
    ],
    win: [
      'The game ends when a whole family is buried, or after 15 rounds (12 with 4 or 5 players).',
      'Only the moods of the buried count. The lowest total wins.',
    ],
    know: ['Plan your turn while the others play: choose a card and a person, and it stays chosen.', 'No good card? Burn it. That counts as one of your 2 cards.', 'End a relative of somebody else early, and they are stuck with a poor score.'],
  },
  queue: {
    goal: 'Nobles are waiting for the guillotine. Collect the heads with the most points in 3 days.',
    play: [
      'In your turn, you may play one card to change the queue. Your phone shows what it does before you decide.',
      'Then you take the head of whoever is first in the queue, and draw a card.',
      'You have 30 seconds. After that, you just take the first head.',
      'When the queue is empty, the day is over and a new queue comes.',
    ],
    win: [
      'Royals and officials: 1 to 5 points, as it says.',
      'Guards: 1, 4, 9 or 16 points for 1, 2, 3 or 4 of them.',
      'Kitchen staff: 1 point each, and 4 more for every 3.',
      'Couples: 1 point each, and 5 more for both.',
      'Nobles that the people love: you lose 1 to 3 points.',
      'Clowns: 2 points less, but you give them to somebody else.',
    ],
    know: ['You start with 4 cards, and can have 6 at most.', 'While you wait, try your cards on your phone to plan your turn.', 'A noble with a padlock cannot be picked by cards until the next day.'],
  },
  dungeon: {
    goal: 'Fill a dungeon with monsters, and make somebody else go in.',
    play: [
      'Each round has a hero with some health and 6 pieces of equipment.',
      'On your turn, draw a monster in secret. Hide it in the dungeon, or keep it out by throwing away one piece of equipment.',
      'Or pass, and you are safe until the next round.',
      'The last player who has not passed goes in, with the equipment that is left.',
      'Monsters come out one at a time. Equipment beats some of them. The others take as much health as their strength.',
    ],
    win: ['Survive the dungeon: 1 treasure. With 2 treasures, you win.', 'Fail: you lose 1 of your 2 lives. Without lives, you are out.', 'The last player left also wins.'],
    know: [
      'There are 13 monsters: two of each strength from 1 to 5, and one each of 6, 7 and 9.',
      'Nobody can pass while the dungeon is empty.',
      'If you hide the last monster of the deck, you go in.',
      'Your phone remembers which monsters you saw, and explains the equipment.',
    ],
  },
  lift: {
    goal: 'Send passengers into the lifts, and never be the one who sends one too many.',
    play: [
      'Everybody gets 8 passengers with numbers, and secretly sends one at the same time.',
      'They walk in from the lowest number to the highest.',
      'Each one takes the lift where the last number is the closest below its own.',
      'If the lift is full, everybody inside leaves, and you get their complaints. Yours starts the lift again.',
      'If your number is lower than the last one in every lift, you choose a lift, take its complaints, and start it again.',
    ],
    win: ['The fewest complaints at the end win.', 'With up to 4 players there are 3 rounds, and with more there are 2.'],
    know: [
      'The red marks are complaints: 1 for most, 2 for numbers that end in 5, 3 for those that end in 0, 5 for 11, 22, 33 and so on, and 7 for 55.',
      'The places in a lift depend on the number of players: 2 for 2 players, 3 for 3, 4 for 4, 5 for 5 or 6, 6 for 7, 7 for 8, and 8 for 9 or 10.',
      'There are 3 lifts for up to 3 players, and 4 for more.',
      'When you have only one passenger left, it goes by itself.',
    ],
  },
  quip: {
    goal: 'Write the funniest answers, and win the votes of the others.',
    play: [
      'With 5 players or more, everybody gets prompts on their phone, and somebody else gets the same ones.',
      'Both answers meet on the stage without names, and everybody else votes.',
      'With 3 or 4 players, all of you answer the same prompt, and then vote for the others.',
      'There are 2 rounds, and then a special prompt for everybody. The second round and the final count double.',
    ],
    win: [
      'On the stage, two answers share 1000 points: with half of the votes, you get 500.',
      'When everybody answers the same prompt, first choice is gold for 400 points, and second is silver for 200. With 3 players, there is only gold.',
      'Quip Slam: at least 3 votes, and none for the others. 500 points extra.',
    ],
    know: [
      'No idea? Press "Norbert, help!" and he writes it, for half the points. He also does it when the time is up.',
      'With 9 or 10 players, the second round has only one prompt each.',
    ],
  },
  story: {
    goal: 'Write pieces of stories that you have not seen, and find out what you wrote.',
    play: [
      'Your phone asks you up to 5 small questions, and you have 90 seconds. Each answer is a part of a secret story.',
      'Norbert adds a few answers of his own. He also helps if you have no idea, but then the points are gone.',
      'Then the TV opens the stories. Norbert reads the normal parts, and one of you reads the answers out loud.',
      'Press "Ha!" on your phone when a line makes you laugh.',
      'Everybody votes for the best story, and then for the best line.',
    ],
    win: [
      'Best story: 300 points for each part that you wrote.',
      'Best line: each gold medal is 200 points, each silver 100, and the favourite gets 500 more.',
      'There are 2 rounds. In the second one, everything counts double.',
    ],
    know: ['The lines with the most laughs can win the vote for the best line, but at most 2 of the same person.', 'If a vote is a tie, the laughs decide.'],
  },
  percent: {
    goal: 'Guess percentages as the expert, and bet against the guesses of the others.',
    play: [
      'With 3 players or more, you all answer a few yes or no questions first, in secret. The TV only shows percentages later, never names.',
      'Each round has one expert, who sets a percentage on the phone. Everybody can give advice, good or bad.',
      'Then the others bet: is the real number higher or lower? Or even much higher or much lower?',
      'The tube fills up to the real number. In the last round, everybody picks the 3 highest of 9 percentages.',
    ],
    win: [
      'Expert: 1500 points for the exact number, 1000 within 3, 700 within 8, 400 within 15 and 200 within 25.',
      'Higher or lower: 500 points. Much higher or lower: 1000, but only if the real number is 15 or more away.',
      'Last round: 500 points for each of the 3 highest, and 500 more for all of them.',
    ],
    know: [
      'Questions about the room: 1000 points for the exact number and 300 for one step away. The others can also bet that it is exactly right, for 500.',
      'If the expert does not set a number in time, the machine does, and the expert gets nothing.',
      'With 2 players, all questions are about the world.',
    ],
  },
  trolley: {
    goal: 'Convince the driver of a runaway trolley to hit the other track.',
    play: [
      'One player drives. The others are two teams, and each team protects a track.',
      'Put lovely characters on your own track, and awful ones on the other.',
      'Then add details to anybody on the rails, for better or worse. Each character can have one.',
      'Each team argues out loud, up to 40 seconds. Then everybody argues at once, and secretly guesses what the driver will do.',
      'The driver moves the lever, and hits one track.',
    ],
    win: [
      'Your track is still there: 1000 points for everybody in the team.',
      'You guessed the track: 200 points.',
      'The driver gets 800 if more than half guessed right, and 400 if it was exactly half.',
    ],
    know: ['Both teams play the same number of cards, even if one is smaller.', 'You can object once per round, while the other team is talking.', 'A driver who does not move the lever gets nothing, and the trolley chooses.'],
  },
  snails: {
    goal: 'Bet on slow snails, and have the most coins after 2 races.',
    play: [
      'Each snail crawls once per leg, 1 to 3 spaces, in a random order. It carries everybody on its back, and the highest of a stack is ahead.',
      'Before each crawl, everybody chooses one thing at the same time: a ticket, a race bet, something for the garden, or waiting.',
      'A ticket is for the snail that leads at the end of the leg. The first ones pay 5, then 3, then 2.',
      'A race bet is secret, for the first or the last snail of the whole race. You have 3 envelopes per race.',
      'Once per leg, put lettuce or salt on an empty space. Lettuce moves whoever lands there 1 ahead, and salt 1 back.',
    ],
    win: [
      'Ticket: its price if the snail leads after the leg, 1 coin if it is second, and minus 1 for the others.',
      'Race bet: 8 coins if you made it in leg 1, then 6, 4, 3 and 2. A wrong one costs 1.',
      'Each landing on your lettuce or salt: 2 coins. Waiting: 1 coin.',
    ],
    know: [
      'Players who take the same ticket at the same time all get the same price.',
      'Lettuce and salt appear at once, so be quick. They cannot be next to each other, and they go away after the leg.',
      'You start with 3 coins, and never have less than 0. If you do not choose in time, you get nothing.',
    ],
  },
  train: {
    goal: 'Leave the train with the most money.',
    play: [
      'Everybody gets 7 cards, and secretly puts 5 of them in order.',
      'Then the TV shows the open cards of everybody. Moves in a tunnel stay secret, and you may swap one of your own.',
      'The first move of every player happens, then the second, and so on. Each round, somebody else goes first.',
      'Walk goes one carriage, or up to 3 on the roof. Climb goes up or down. Grab takes the best loot in your place.',
      'Punch hits the richest bandit in your place, who drops the best loot and flies to the next carriage.',
      'Pie hits the nearest bandit: inside only in the next carriage, on the roof at any distance.',
      'Whoever is inside with the sheriff gets a pie and has to go up to the roof. The sheriff card moves him.',
    ],
    win: [
      'Purses are worth $200 to $500, jewels $600, and the strongbox $1000.',
      'The bandit who hits the most others with pies gets $1000.',
      'After the last round, everybody at carriage 1 gets $500.',
      'There are 5 rounds, or 6 with 3 players.',
    ],
    know: [
      'A pie in your face adds a messy card to your cards. It does nothing, but if you play it, it is gone.',
      'Every round ends with an event. The TV shows it before you plan.',
    ],
  },
  waiters: {
    goal: 'Program a robot waiter, and bring soup to the tables before it is all on the floor.',
    play: [
      'Each round, choose 4 of your 8 cards in secret, in order. Your phone shows where they lead.',
      'Then everybody plays the first card, then the second, and so on. Whoever is higher in the list moves first.',
      'After each card, belts carry the robots one space, and round doors turn them. Whoever stops on a wet floor slides one more space.',
      'Robots push each other. Whoever is pushed, or bumps into something, spills a portion.',
      'Stop next to the table in your colour to serve it. Then drive over a red mat at the kitchen for more soup.',
    ],
    win: [
      'A full bowl has 3 portions. Each portion that arrives is 1 point.',
      'The game ends after the round in which somebody gets 15 points (10 with 5 or 6 players), or after 18 rounds (16 with 5 or 6).',
    ],
    know: [
      'Whoever falls into the cellar loses the soup, and comes back in the kitchen next round with a full bowl.',
      'Turbo drives 4 spaces. The horn pushes away the robots next to you. The dance turns them around.',
      'With 2 or 3 players, Moppy also drives around. She pushes everybody, and cleans the floor.',
      'If your time is up, your robot plays the cards that you chose so far.',
    ],
  },
  board: {
    goal: 'Go around the board of Norbert, and buy more trophies than anybody else.',
    play: [
      'Everybody starts with 10 coins and rolls a die with 10 sides at the same time. Before that, you may use one item and choose your way.',
      'The pieces move one after another. Whoever reaches the trophy with 15 coins buys it, and then it moves away.',
      'Spaces give or take 3 coins, sell items, spin the wheel, start a duel, warp you, or surprise you.',
      'A trap takes 4 coins. Then you set your own, and whoever stops there pays you 5.',
      'After every round, everybody plays a challenge for coins. There are 7 kinds, from a race to teams.',
    ],
    win: [
      'The most trophies win. After a tie, the most coins.',
      'At the end there are 2 extra trophies: for the best at the challenges, and one more that is a surprise.',
      'There are 11 rounds with up to 4 players, 10 with up to 6, and 9 with more. In the last 2, everything counts double, and you can buy 2 trophies at once.',
    ],
    know: [
      'You can carry 3 items. The umbrella works by itself.',
      'In a duel, whoever does better in the next challenge takes 5 coins from the other.',
      'Whoever is last sometimes gets a gift from Norbert.',
      'Younger players get more time in the challenges, and need one win less in the race.',
    ],
  },
  rent: {
    goal: 'You are a giant monster, and the city owes you rent. Collect the most, and do not get knocked out.',
    play: [
      'On your turn, roll 6 dice up to 3 times, and keep the ones you like.',
      'Hearts heal you, coins buy cards, and claws attack.',
      'One monster lives in the city. It gets rent, and its claws hit everybody outside. Hearts do not heal it there.',
      'Claws from outside hit the monster in the city. It can stay, or leave and let the attacker move in.',
      'At the end of your turn, buy power cards, or pay 2 coins for three new ones.',
    ],
    win: [
      'Three equal numbers: that many points, and 1 more for each extra one.',
      'Moving into the city: 1 point. Starting your turn there: 2 points.',
      'Without health: you lose 3 points, and the attacker gets 2.',
      'The first with 20 points wins. With 2 players, 30.',
    ],
    know: [
      'A knocked-out monster wakes up on its next turn, with 6 health and only 4 dice.',
      'If the city is free, attack to move in.',
      'With 5 or 6 players, everybody starts with 3 points, and a second monster lives in the suburbs for 1 point per turn.',
      'When it is not your turn, throw tomatoes or flowers from your phone.',
    ],
  },
  gremlin: {
    goal: 'Keep a terrible hotel standing until 5 am. One of you may be a gremlin who wants it to collapse.',
    play: [
      'Your phone tells you in secret who you are. There may be no gremlin at all.',
      'Every hour, pick a broken room in secret, do a quick repair, and sign the slip. A gremlin can ruin the repair there, and nobody sees it.',
      'The TV shows how many people went into each room, and how many repairs failed. It never says who.',
      'A good repair takes away 1 crack. A failed repair, or a room without anybody, gets 1 more, up to 3.',
      'Then the hotel loses 1 health for every crack that is left.',
      'A guest says what they saw, and how often they are wrong. Talk, and vote for somebody to lock in the pantry for the next hour.',
    ],
    win: ['The hotel stands after 5 hours: the staff wins.', 'It collapses: the gremlin wins.', 'At the end, everybody votes for who the gremlin was. After a collapse, the right answer makes it a draw.'],
    know: [
      'In the pantry, peel potatoes for 1 health, or listen at the door to find out where somebody is.', 'Nobody is locked up twice in a row. After a tie, nobody is.',
      'Sometimes a good repair falls apart by itself.', 'With 7 players or more, there can be 2 gremlins, who know each other.',
    ],
  },
  smell: {
    goal: 'Your spaceship crashed. Hide from the creature until the rescue ship lands, or be the creature, and have dinner.',
    play: [
      'One player is the creature. The others are passengers, and they win or lose together.',
      'Every day, each passenger secretly chooses one of their places. The creature chooses where to hunt.',
      'The smelliest passenger leaves a trail: everybody hears if they went north or south. Then the creature can still move, and the passengers can play a trick card.',
      'If the creature is somewhere else, your place helps you. If it finds you, you get no help, and lose 1 of your 3 hearts.',
      'A used place is crossed out until you take your cards back. Everybody sees that, and so does the creature.',
    ],
    win: [
      'The rescue moves 1 step every day, and 1 more if somebody repairs the wreck. At the end of it, the passengers win.',
      'Dinner moves 1 step on every day with a catch, and 1 more when a passenger has no hearts left. At the end of it, the creature wins.',
    ],
    know: [
      'You begin with 5 places, or 6 with 4 or more players. The jungle finds new ones.',
      'All your cards back: for 1 heart, in the swamp, or when you lose your last heart. Then you also get 3 new hearts.',
      'Some places make you smell. The river washes it off, and its card always comes back.',
      'You can play one trick card a day. The creature can play one hunt card a day.',
      'From day 4, the creature also drools in a second place: no help there, and 1 more smell.',
      'You may talk about your plans, but the creature is listening.',
    ],
  },
  grandma: {
    goal: 'One of you is Grandma, who has escaped from the home. The others are her family, and hunt her together through the town.',
    play: [
      'Each turn, everybody chooses a move at the same time: walk, bus or tram. Grandma has to move, but the family may stay.',
      'The TV shows only which ticket Grandma used. She can be at the stops that glow. After every third turn, except the last, everybody sees where she is.',
      'She is caught when somebody ends the turn on her stop, or meets her on the same street from the other side.',
      'With 3 or 4 players, the family leads a dog in turns. He runs up to 2 stops, catches her too, and barks when she is one stop away on foot.',
      'Grandma has tricks: two moves in one turn, a secret ticket that hides how she travelled, and a disguise that shows her in 3 places.',
      'Everybody in the family has a gadget for one use: a barrier for 3 turns, biscuits, a call to a neighbour, a bike or a strike. Your phone explains it.',
    ],
    win: [
      'Grandma gets 1 point for each turn that she stays free, 5 more if nobody catches her until the end, and 2 for each plate of biscuits.',
      'If she is caught, each of the family gets 8 points and 1 for each turn that was left. Whoever catches her, or leads the dog that does, gets 3 more.',
      'Each turn that you end one move away from her is worth 1 point as well.',
    ],
    know: [
      'With 3 or 4 players, everybody is Grandma once. With 5 or 6, there are 3 rounds, and whoever wants to be her can say so.',
      'She has to stay free for 9 turns with 3 players, 8 with 4, 11 with 5, and 10 with 6.',
      'Biscuits stay until she eats them. If she passes, she cannot resist, and everybody sees where she was.',
    ],
  },
  manor: {
    goal: 'Get rid of the very lucky count, when nobody can see you.',
    play: [
      'Everybody chooses a room at the same time, up to 2 rooms away. Then you all search it: clovers are luck, bombs are weapons, keys are tricks.',
      'Everybody in the same room sees you. So does everybody in the next room, if there is an arch with an eye. You find more when nobody sees you.',
      'The count follows the numbers of the rooms, and visits 2 to 4 of them per round. Be there before him.',
      'If you are alone with him and nobody sees you, choose a weapon. It is 2 stronger in the right room.',
      'The others secretly spend luck to save him. If all of it together is at least the strength of the plan, nothing happens to him.',
      'A plan that fails makes your next ones 1 stronger, for ever. After midnight, all plans get 1 stronger every round.',
      'He has 2 guardian angels, or 3 with up to 4 players. A plan that works costs him one, and makes your next ones 3 stronger.',
      'With 3 or 4 players, the staff walk around as well. They are witnesses.',
      'If you are too slow, you wander into the next room. Alone with the count, your best plan happens by itself.',
    ],
    win: [
      'Whoever succeeds when no angels are left wins.',
      'The others are ranked by their grudge.',
    ],
  },
  island: {
    goal: 'You are shipwrecked. Build a raft, and be on it when the storm comes.',
    play: [
      'Every day, everybody secretly chooses: fish (1 to 4 food), fetch water (1 to 3, it depends on the weather), chop wood (1 to 6 logs, each extra one risks a snake), or search the wreck (1 secret item).',
      'If you fish or fetch water, you can hide 1 for yourself. The others only see how much is missing. Sometimes the monkey took it.',
      'Every evening, everybody eats 1 food and drinks 1 water. If there is not enough, and no item helps, you vote. Whoever has the most votes has to go.',
      'People who are sent away join the coconut cult on the other side. Every day they secretly help or haunt the camp, and they decide when a vote is a tie.',
      '7 logs make 1 place on the raft. From day 3, more than half of you can decide to leave in the evening. Everybody who travels needs a place, 1 food and 1 water.',
    ],
    win: [
      'Escape on the raft: 40 points. Each food, water or log that you brought: 1 point.',
      'Hidden food and water that you still have when you escape: 3 points each.',
      'Outcasts choose a secret goal: get a free place on the raft and escape too, or 30 points if at least half of you do not escape.',
      'If you vote for an outcast who gets a free place: 5 points.',
    ],
    know: [
      'Nobody is sent away on the first 2 days, and never more than 1 per evening (2 with more than 5 people). Then the others share the crumbs.',
      'A snake bite costs you most of your logs, and the next day.',
      'Play items in the evening. When something is missing, some of them can also feed only you, and then nobody can vote against you.',
      'The bag of whoever is sent away is opened in front of everybody.',
      'The storm comes on day 7 or 8. With 5 or 6 players on day 6 to 8, with more on day 6 or 7.',
    ],
  },
  customs: {
    goal: 'Smuggle silly goods through the airport, and be the richest player at the end.',
    play: [
      'In each round, one player is the customs officer. With 3 players, everybody is the officer twice. With more, once.',
      'The others have 6 cards on their phone. Swap up to 3 of them once, pack 1 to 5 things, and declare one kind of legal goods. The number is always true. The kind can be a lie.',
      'The suitcases reach the officer one by one. Talk! The passenger can also offer a bribe in secret, on the phone.',
      'The officer opens the suitcase, lets it through, or takes the bribe. If the time runs out, it goes through.',
      'If everything was declared, the officer pays 2 coins for each item. If not, the passenger loses what was not declared, and pays the officer 4 coins for each.',
      'The next passenger in the queue saw one thing in the suitcase, and can tell the truth about it or lie.',
      'The other passengers guess if a lie will be found. A right yes wins 3 coins, and a right no wins 1.',
    ],
    win: ['Everything that got through is sold at the end. Then the most of each legal kind wins 8 extra coins, also in a tie.', 'The player with the most coins wins.'],
    know: ['Everybody starts with 20 coins. If you cannot pay, you pay what you have.', 'The officer chooses one forbidden thing for the wanted poster. Finding it in a suitcase pays 5 extra coins, once per suitcase.', 'Socks and rubber ducks are worth 2, cheese 3 and garden gnomes 4. Forbidden goods are worth 5 to 9.'],
  },
  directors: {
    goal: 'Have the most money when the company closes. How you get it is your problem.',
    play: [
      'Everybody runs a department, and starts with 10 million and 2 secret cards.',
      'Each deal has a chair, a value, and departments that can sign it. The chair chooses the partners, and what each of them gets. Argue about it out loud.',
      'Meanwhile, send secret envelopes with money to anybody, with a note such as "Sign it" or "Use no cards". Promises and envelopes are never binding.',
      'If the time runs out, the deal loses a third of its value, and you have 30 seconds more. Then it is lost.',
      'When all partners have signed, there are a few seconds for objections: use a card, or lose the chance.',
    ],
    win: [
      'If the deal is signed, everybody gets what the contract says, in millions. The chair keeps the rest.',
      'In the end, the TV opens all the envelopes, and shows who kept their promises. Whoever has the most money wins.',
    ],
    know: [
      'A new contract needs new signatures. Until the last one is there, you can take yours back.',
      'Cards: take a place in the deal, swap a department, change the value by a quarter, veto (the time is up at once), or show the fattest envelope of the deal.',
      'If a deal brings you no money, you get a new card. You can have 3.',
      'An envelope pays when it is accepted. Open ones go back when the deal is over.',
      'Everybody has the chair 3 times with 3 players, 2 times with 4, and once with 5 or 6.',
    ],
  },
  fake: {
    goal: 'Sell awful paintings, buy the ones in fashion, and be the richest at the end.',
    play: [
      'You start with 50 coins and some paintings on your phone. 2 or 3 of them are forged. Only you know which.',
      'Take turns to sell a painting. Praise it out loud. You may lie. The buyer pays the seller.',
      'Open auction: everybody bids, and each bid restarts the clock. Secret bids: one bid each, and the highest one buys it. Falling price: the first to tap buys it. Fixed price: the seller names a price, and the first in line who says yes buys it.',
      'The seller can bid too, and then pays the bank. If nobody wants a painting, the seller gets it for free, but at a fixed price the seller has to pay.',
      'If you buy a painting, you can call the expert. Forged: the seller gives you the price back, and the same amount on top. Real: you pay the price again.',
    ],
    win: [
      'There are 3 seasons, each with 5 or 6 paintings. After each one, the bank buys all paintings that were sold.',
      'Paintings of the artist who sold most pay 30, of the second 20, and of the third 10. The others pay nothing.',
      'An artist who is in the top 3 again also pays everything from before.',
      'A forgery pays nothing to whoever has it at the end of the season.',
      'The most money wins. Nobody sees your money until the end.',
    ],
    know: [
      'If two artists sold equally often, the one who sold last is ahead.',
      'A forgery that the expert catches does not count as sold. The others do count.',
      'If your money is less than the price, you only risk what you have, and you win the same amount.',
      'You will not sell all your paintings. What you keep is worth nothing.',
      'If two secret bids are equal, the first in line after the seller gets the painting.',
    ],
  },
  heist: {
    goal: 'Share the loot of a robbery, and be the richest one who survives.',
    play: [
      'Load one shot in secret. You have 3 real ones and 5 empty ones for the whole game. Then choose who to aim at.',
      'Everybody points at the same time. The boss may send one person who aims at the boss to another target.',
      'Now talk, threaten and bluff. If you duck, you are safe and keep your shot, but you get no loot, and lose $5k of pride.',
      'Then the guns go off. A real hit is a wound: no loot this round, and the shooter takes up to $20k of your cash.',
      'Those who are still standing take turns to pick a piece of loot, the boss first. If nobody stands, it stays on the table.',
      'With 3 wounds you are a ghost. Guess who gets the most guns for $5k, and haunt a gun: if it is real, it fails, and you get $10k.',
    ],
    win: [
      'Banknotes: $5k, $10k or $20k.',
      'Diamonds: 1 is $5k, 2 are $14k, 3 are $27k, 4 are $44k, 5 are $65k, 6 are $90k.',
      'Paintings: 1 is $2k, 2 are $12k, 3 are $36k, 4 are $70k, 5 are $110k, 6 are $150k.',
      'Every diamond or painting after the sixth is $15k.',
      'The richest survivor wins. Ghosts come after all the survivors.',
    ],
    know: [
      'The first aid kit heals 1 wound, or is worth $10k if you have none. The glove is 1 more real shot.',
      'Whoever takes the hat is the boss in the next round. Otherwise it goes to the next person.',
      'The red gloves next to a name are real shots. Grey ones have been fired.',
      'There are 7 rounds with 4 or 5 players, 6 with 6 or 7, and 5 with more.',
    ],
  },
  telephone: {
    goal: 'Pass a sentence around the room, as drawings and words, and make the pages that people love most.',
    play: [
      'Everybody starts a book: choose 1 of 3 sentences, or write your own, and draw it.',
      'Then the books change hands. Write what you see in the drawing you get. The next person draws your words.',
      'You only ever see the page before yours. No letters and no numbers in the drawings.',
      'At the end, the books open on the TV. Whoever started a book turns its pages with the phone.',
    ],
    win: [
      'Send a laugh, a heart or a shock to the pages of the others. Each of the three is worth 1 heart, once per page.',
      'After each book, choose your favourite page. Its author gets 3 more hearts for every vote.',
      'The most hearts win. There are also prizes for the best drawing, the best description, and the most lost book.',
    ],
    know: [
      'You have 80 seconds to draw, and 40 to describe. A half finished drawing counts.',
      'Norbert fills the pages that stay empty.',
      'If you are done, you can throw paper at the people who are not.',
      'There are 2 rounds with 3 or 4 players, and 1 with more. A book has 5 pages, or 7 with 5 or 6 players.',
    ],
  },
  oneline: {
    goal: 'Make one drawing together, and find the fraud who does not know what it is.',
    play: [
      'The TV shows a subject, such as an animal. Hold the card on your phone to read what exactly to draw. One of you is the fraud, and only knows the subject.',
      'Take turns to add one line to the same drawing, without lifting your finger. With 4 players everybody draws 3 lines, otherwise 2.',
      'Show the others that you know what it is, but do not make it so clear that the fraud finds out.',
      'While you wait, tap in secret on whoever looks lost.',
      'Argue about the lines, and then vote in secret for the fraud. Whoever has the most votes is caught.',
      'A fraud who is caught gets one guess: which of 8 things did you draw?',
    ],
    win: [
      'Nobody catches the fraud: the fraud gets 1000 points.',
      'The fraud is caught, but guesses the drawing: 750 points for the fraud.',
      'The fraud is caught and does not know it: 500 points for everybody else.',
      'You voted for the fraud: 250 points. You suspected the fraud before the argument: 100 points.',
      'There are 4 drawings, or 3 with 7 players or more. The most points win.',
    ],
    know: [
      'In a tie, everybody with the most votes is caught. If the fraud is one of them, that counts.',
      'The fraud draws first less often than the others, but it can happen.',
      'If the time is up, the line stays as it is. A turn takes 20 seconds, 16 with 7 players or more, and 5 more for children.',
      'Never say the word out loud during the argument. The fraud is listening.',
    ],
  },
  shirts: {
    goal: 'Make the shirt that wins the tournament, or draw and write what somebody else wins with.',
    play: [
      'Everybody draws pictures for shirts, whatever they like, and then writes slogans that could go with any picture.',
      'Your phone shows you 3 pictures and 4 slogans by the others. Choose one of each, a colour and a lettering, and sew the shirt.',
      'The shirts fight in pairs. First every shirt fights once. Then the winners meet, and whoever wins stays in the ring.',
      'Everybody votes in secret. After each fight you find out who made the loser. The winner stays a mystery.',
      'The second tournament has a theme, with one new drawing and a few new slogans each. Then both champions meet in the final.',
    ],
    win: [
      'Every shirt has three jobs: the picture, the words, and the design. Each of them gets the same points.',
      'Each vote: 50 points. Winning a fight: 100. Winning a tournament: 300. Winning the final: 500.',
    ],
    know: [
      'With 3 or 4 players, everybody sews 2 shirts per tournament and may vote for any shirt. With more, it is 1 shirt, and its designer cannot vote when it fights.',
      'When the votes are equal, Norbert decides.',
      'No ideas? Your phone has some, for pictures and for slogans.',
      'If something is missing, Norbert draws or writes it himself. Nobody gets points for his work.',
    ],
  },
};
