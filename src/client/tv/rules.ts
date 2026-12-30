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
  impostor: {
    goal: 'Everybody answers the same question, except one person. Find that person, or do not be found.',
    play: [
      'Answer the question on your phone. One of you, the impostor, got a slightly different one and does not know it.',
      'All answers appear on the wall. Then Norbert shows the real question.',
      'Hold the card on your phone to read whether you are the impostor. If you are, invent a good reason for your answer.',
      'The light goes around, and everybody explains their answer. Argue, and tap when you are ready to vote.',
      'Accuse one person in secret, or nobody.',
    ],
    win: [
      'The impostor has the most votes: 400 points for everybody else.',
      'You accused the impostor, even if the others did not: 250 points.',
      'The impostor is not caught: 800 points for the impostor. An impostor who is caught still gets 100 for each person who voted wrong.',
      'There are 5 rounds, or 4 with 8 players or more. The most points win.',
    ],
    know: [
      'In a tie, the impostor gets away.',
      'Norbert cheats. In some rounds there is no impostor, and then accusing nobody is right. With 7 players or more there can be two.',
      'You can be the impostor twice, but never a third time while somebody else has not been it yet.',
      'If you do not answer in time, Norbert answers for you with something that suits both questions.',
      'In the argument, the time is 65 seconds with 4 players and up to 90 with more.',
    ],
  },
  badnight: {
    goal: 'Somebody ate a sheep. Throw a werewolf out of the village, or do not get caught if you are one.',
    play: [
      'Everybody gets a secret card, and 3 more lie in the middle. Hold the card on your phone to read it.',
      'At night, everybody taps at the same time. Some cards look at others, and some swap them.',
      'So your card may have changed while you slept, and you may not know it. Only the card you have in the morning counts.',
      'Argue. Say on your phone which card you had, true or not. The TV shows what everybody says.',
      'Then everybody votes. Whoever has the most votes is thrown out, with 2 votes or more. In a tie, all of them go.',
      'The TV plays the whole night again, and shows who you really are.',
    ],
    win: [
      'A werewolf is thrown out: 500 points for each villager.',
      'No werewolf is thrown out: 700 points for each werewolf and for the Wolf Fan.',
      'The Tourist is thrown out: 1000 points for the Tourist, and the werewolves do not win.',
      'A villager who voted for a werewolf gets 100 more.',
    ],
    know: [
      'All werewolves can be in the middle. Then vote for nobody, unless there is a Wolf Fan, who counts as a werewolf.',
      'The cards act in the order of the list: first the ones who look, then the Pickpocket, the Postman and the Sleepwalker, and last the Baker and the Constable.',
      'There are 3 nights with up to 6 players, and 2 with more. Each night has other cards.',
    ],
  },
  village: {
    goal: 'Most of you are villagers. Some of you secretly serve a giant goose, led by the Grand Gander. Pass the laws of your side.',
    play: [
      'Hold the card on your phone to see who you are. Friends of the goose know each other.',
      'The mayor chooses a clerk, and everybody votes yes or no. Without more yes than no, the next person is the mayor.',
      'An elected mayor sees 3 laws and throws 1 away in secret. The clerk passes 1 of the other 2.',
      'Then argue. The mayor and the clerk can tell on their phones which cards they had, true or not.',
      'Some goose laws give the mayor a power: check the side of a person, look at the next 3 laws, choose the next mayor, or send somebody away.',
    ],
    win: [
      'The village wins with 5 village laws, or by sending away the Grand Gander.',
      'The geese win with 6 goose laws, or if the Grand Gander is elected as the clerk after 3 goose laws.',
    ],
    know: [
      'Friends of the goose, besides the Grand Gander: 1 with 5 or 6 players, 2 with 7 or 8, 3 with more. From 7 players, the Grand Gander does not know them.',
      'The last clerk cannot be the clerk again right away. With more than 5 people at the table, nor can the last mayor.',
      'After 3 failed votes in a row, the top law of the pile passes. It gives no power.',
      'There are more goose laws than village laws in the pile, so honest people pass them too.',
      'After 5 goose laws, the clerk can ask the mayor to burn both laws. That counts as a failed vote.',
      'Whoever is sent away becomes a ghost, who cannot vote but can haunt the hall.',
    ],
  },
  idea: {
    goal: 'Survive 24 tiny disasters. The quicker you save yourself, the more points you get.',
    play: [
      'A danger appears on your phone, with a moving hand that shows what to do: tap, rub, drag, flick, hold or draw circles.',
      'Save yourself before the fuse burns out. Everybody plays at the same time, and the TV shows what happened to each of you.',
      'Sometimes the only right move is to do nothing at all.',
      'It gets faster every 4 rounds. A danger may come back later, with less time and more trouble.',
    ],
    win: [
      'Alive: 100 points, and up to 50 more for the time you had left. Where nobody can be faster, everybody alive gets 25 more.',
      'Not alive: nothing. You are back for the next round.',
      'You touched what you were told not to touch: 50 points less.',
      'The last 4 rounds count double. The most points win.',
    ],
    know: [
      'The game remembers the best score of each name, so you can also play alone against your own record.',
      'Juniors have more time.',
      'If you plug leaks with a mouse, each click stays in, because a mouse has only one finger.',
    ],
  },
  crime: {
    goal: 'Find out who did it, with which weapon, and which evidence was left behind. All three must be right.',
    play: [
      'One of you is the expert. The expert knows the whole truth, but may not say a word.',
      'With 4 players or more, somebody else is the murderer. Everybody picks a weapon and evidence from their own cards, but only the choice of the murderer is real.',
      'The expert fills in a report on the TV, with one tick per page. Which cards could those ticks mean?',
      'Argue. After the first and the second round, a new page replaces an old one. After the third round comes a last call.',
      'Sure about it? Tap Accuse on your phone. Each detective has only one badge for the whole case.',
    ],
    win: [
      'The case is solved: 300 points for the expert and for all the good people.',
      'Whoever made the right accusation gets 300 more in the first round, 200 in the second, and 100 later.',
      'Nobody finds the truth: 600 points for the murderer, and 450 for the accomplice.',
      'There are 2 cases. The most points win.',
    ],
    know: [
      'With 3 players you are one team, against 5 suspects that Norbert invented. Both detectives must sign an accusation. The murderer runs one step for each new page and each mistake, and is gone after 4. You play 3 cases for up to 3 stars each.',
      'On your phone, tap a card once for suspicious, and twice for impossible. Only you see it.',
      'With 6 players or more, the murderer has an accomplice.',
      'With 8 players or more, there is a witness who knows the murderer, but not how it was done. A caught murderer who finds the witness still wins, and only the right accusation keeps its points.',
      'If the expert forgets a page, it stays empty.',
    ],
  },
  town: {
    goal: 'Build the best town out of the same pieces that everybody gets.',
    play: [
      'Every turn shows 2 pieces of 2 tiles. Choose one, tap where it goes, tap again to turn it, and press Build.',
      'You can build anywhere that is empty. Your phone shows how many points the piece gives there.',
      'The residents have 3 goals, which change every game.',
    ],
    win: [
      'House: 3 points next to a road, or 1 without one. Each factory next to it takes 2 away.',
      'Shop: 2 for each house next to it. Park: 1 for each different thing next to it.',
      'Factory: 4, wherever it is. Pond: 1, and 1 more for each pond next to it.',
      'Road: 1 for each tile of your longest road.',
      'Goals: 6, 10 or 14 points for the first to reach one, and half of it for everybody later.',
    ],
    know: [
      'Next to means above, below, left or right. Corners do not count.',
      'If several of you reach a goal in the same turn, all of them get the full points.',
      'A goal that you reached stays yours, whatever you build later.',
      'There are 12 turns of 45 seconds. If you are too slow, Norbert builds for you. Alone, there is no clock.',
      'The ? on your phone shows what everything is worth.',
    ],
  },
  brakes: {
    goal: 'Get Norbert to the green door with as few moves as possible. He cannot stop by himself.',
    play: [
      'Everybody has the same floor on their phone. Swipe, and Norbert slides until a wall, the goose or some jam stops him.',
      'He has to stop exactly at the green door. Sliding past it does not count.',
      'You arrived? Your moves count, and you can look for a shorter way until the time is up.',
      'In some rounds there is a goose, which slides like Norbert. Tap it, then swipe. Its moves count too.',
    ],
    win: [
      'The shortest way of all gives 100 points. One move more gives 70, two more 50, and anything longer 30.',
      'Whoever was the first with the best way of the round gets 30 more.',
      'There are 8 rounds. The most points win.',
    ],
    know: [
      'You have 2 minutes. Once somebody finds the shortest way, the others have 30 seconds.',
      'Alone, there is no clock.',
      'For juniors, one move does not count.',
      'Undo and Start over cost nothing.',
    ],
  },
  cellar: {
    goal: 'Get through a deck of 44 cards with some of your hearts left. Alone, or against the others in the same cellar.',
    play: [
      'Every room has 4 cards. Deal with 3 of them, in any order. The last one stays for the next room.',
      'Monsters take as many hearts as their number. With a weapon, you only lose the difference.',
      'A weapon wears out: after a monster, it only works on weaker ones. Finding a new weapon replaces it.',
      'Food gives hearts back, but only once in each room, and never more than you started with.',
      'You may run away before touching anything in a room, but not from two rooms in a row. Those cards return at the end.',
    ],
    win: [
      'Each monster that is gone gives its number in points, even if you are eaten later. The one that eats you gives nothing.',
      'Getting out: 50 points, and 5 more for every heart you have left.',
      'There are 2 cellars. The most points win.',
    ],
    know: [
      'Everybody gets the same cards in the same order, until somebody runs away.',
      'Every cellar has something special, which the TV shows at the top.',
      'You have 5 minutes for each cellar. Alone, there is no clock.',
      'The monsters go from 2 to 14, two of each. Weapons and food go from 2 to 10.',
    ],
  },
  golf: {
    goal: 'Get your ball into the hole with as few strokes as possible. Everybody plays at the same time.',
    play: [
      'Drag back anywhere on your phone, like a slingshot, and let go. The further you pull, the harder you hit.',
      'Balls do not touch each other. You can hit again as soon as yours stops.',
      'Sand slows you down, ice does not. Slopes push the way of their arrows, and red posts throw you back.',
      'Water costs one more stroke, and you play again from the same place.',
      'A mole takes your ball to the other mole of the same colour.',
    ],
    win: [
      'Finishing at par gives 100 points. Each stroke less gives 30 more, each stroke over it takes 20 away.',
      'Finishing late still gives 10 points. Not finishing gives nothing.',
      'A hole in one gives 50 more. There are 9 holes, and the most points win.',
    ],
    know: [
      'You have 8 strokes and 80 seconds for each hole. Alone, there is no clock.',
      'If the ball is too fast, it flies over the hole.',
      'For juniors, one stroke does not count.',
    ],
  },
  spot: {
    goal: 'Guard an empty hotel until the morning. Say what has changed before too much is wrong.',
    play: [
      'First you see all 5 rooms as they should be. Remember them.',
      'At night the TV goes from camera to camera. Things only change in rooms that are not on the TV.',
      'You see something? Choose the room and the kind of change on your phone, and report it. Anybody can.',
      'Something can be gone, new, moved, bigger or smaller, upside down, or have another colour. Or somebody is standing there.',
      'Show it on your phone puts a room on the TV for a while.',
    ],
    win: [
      'Each change that you report first gives 100 points. A wrong report takes 25 away.',
      'If you all survive the night, everybody gets 200 points. The most points win.',
    ],
    know: [
      'Each red lamp on the TV is a change that nobody has reported. With 4 of them, the night is over.',
      'After a wrong report you have to wait 8 seconds. Being a little later than somebody else costs nothing.',
      'Small things on a table can change too.',
      'The night takes four and a half minutes, and it gets busier.',
    ],
  },
  peaks: {
    goal: 'Take three mountains of cards apart, faster and with longer rows than the others.',
    play: [
      'Everybody has the same deal on their phone. Your own card is at the bottom.',
      'Tap a free card that is one higher or one lower than yours, whatever its colour. It becomes your new card.',
      'The ace goes next to the king and next to the two.',
      'If nothing fits, tap the stock to turn over a new card.',
    ],
    win: [
      'A card gives 10 points, and 5 more for each card before it in the same row. Turning over a card ends the row.',
      'The top of a mountain gives 30 more. Clearing everything gives 100, and 10 for each card left in the stock.',
      'The first one to clear a deal gets 30 more. The most points after 5 deals win.',
    ],
    know: [
      'Every deal can be cleared, but it is easy to spoil it.',
      'You have two and a half minutes for each deal. Alone, there is no clock.',
    ],
  },
  geese: {
    goal: 'Open every place without a goose, all of you on the same field.',
    play: [
      'Tap a patch of grass on your phone to walk there.',
      'A number says how many geese are hiding in the 8 places around it. No number means none.',
      'You know where a goose is? Choose Goose here and put a sign, so that nobody steps on it. Tap the sign again to remove it.',
      'Everybody walks at the same time, and everybody can use all signs.',
    ],
    win: [
      'Each safe step gives 10 points, and a cleared field gives everybody 50. A goose takes 30 away.',
      'There are 5 fields. The most points win, but only if you do not lose all hearts first.',
    ],
    know: [
      'You share 3 hearts. A goose costs one, and a cleared field gives one back.',
      'After a bite you have to wait 4 seconds.',
      'Nobody ever has to guess: the numbers always show a safe place.',
      'You have 3 minutes for each field. Alone, there is no clock.',
    ],
  },
  roll: {
    goal: 'Be the first to reach the top of 3 ladders, or 2 with 4 or more players.',
    play: [
      'Roll four dice and make two pairs. Each pair climbs one step on the ladder with its sum, from 2 to 12.',
      'Then roll again, or stop. When you stop, your steps are safe, and it is the next one\'s turn.',
      'You can climb 3 different ladders in one turn. After that, only those count.',
      'If no pair fits, you fall, and lose all the steps of this turn.',
      'Once somebody has reached a top and stopped, that ladder is closed, and everybody else falls off it.',
    ],
    win: [
      'Whoever finishes enough ladders wins, with 200 points more.',
      'Each finished ladder gives 100 points, and each step on an open one 5.',
    ],
    know: [
      'The 7 comes up most often, so its ladder is the longest. The 2 and the 12 are rare, and short.',
      'You have 30 seconds to decide. Then you stop automatically.',
      'Alone, you play against Norbert, without a clock. He does not cheat.',
    ],
  },
  letters: {
    goal: 'Turn one word into another one, in as few steps as possible.',
    play: [
      'The TV shows two words. Your phone starts with the first one.',
      'Tap a letter, and then the one that replaces it. You only see letters that make a word.',
      'Go on until you have the second word. For example: cat, cot, dot, dog.',
      'Letters that are already right turn green, but sometimes you have to change them anyway.',
      'You can undo, start over, and look for a shorter way.',
    ],
    win: [
      'The shortest way gives 100 points. One step more gives 70, two more 50, and any other way 30.',
      'Whoever finds the best way first gets 30 more. The most points after 6 words win.',
    ],
    know: [
      'You have two and a half minutes. Once somebody finds the shortest way, the others have 30 seconds.',
      'The words get further apart in each round.',
      'Juniors may take one step more without losing points. Alone, there is no clock.',
    ],
  },
  adventure: {
    goal: 'Survive the story together, and be the one with the best ideas.',
    play: [
      'Norbert tells what happens. Each of you votes on the phone for what you all do next.',
      'The most votes decide. In a tie, Norbert chooses.',
      'You find things on the way. With the right thing, there is a golden choice, which always ends well. It uses the thing up.',
      'After 6 chapters comes the finale, which is more dangerous, and has more gold.',
    ],
    win: [
      'You voted for what happened, and it ended well? That gives 50 points.',
      'You voted against it, and it ended badly? That gives 20.',
      'At the end, everybody gets 10 points for each coin, and 100 if you are still alive. The most points win.',
    ],
    know: [
      'You start with 3 hearts for all of you, and can have up to 5. Without any, the story is over.',
      'You have 40 seconds after Norbert has finished talking. Alone, there is no clock.',
      'There are 5 stories, and the chapters are different each time.',
    ],
  },
  house: {
    goal: 'Win chips from Norbert at 21, and catch him when he cheats.',
    play: [
      'Risk 10, 20 or 50 chips on each of the 8 hands. You all start with 100, and they are worth nothing at all.',
      'Take cards to get close to 21. A picture card counts 10, and an ace 1 or 11. With 5 cards, you are done.',
      'With more than 21, you lose your stake at once. Norbert goes last.',
      'In most hands he cheats, once. Afterwards, everybody secretly says what he did, or that he was honest.',
    ],
    win: [
      'More than Norbert, or he goes over 21: you win your stake. The same: you keep it.',
      '21 with your first two cards wins half as much again.',
      'If you name his trick, you win the hand whatever your cards are, with 30 chips more.',
      'A wrong accusation costs 20 chips. Seeing that he was honest gives 10.',
    ],
    know: [
      'His tricks: swap his open card, pull a card from his sleeve, play a card that exists twice, peek at the deck, drop a card, take a chip, or count wrong.',
      'Not everything that his arm does is a trick. Sometimes he only wipes the table or straightens the deck.',
      'Without chips, he lends you 10.',
    ],
  },
  solitaire: {
    goal: 'Bring all four suits home, from the ace to the king, before the others do.',
    play: [
      'Everybody has the same cards on their phone. Tap a card and it moves to its best place, with the cards on top of it.',
      'In the columns, a card goes on one that is one higher and has the other colour. Only a king goes to an empty column.',
      'Tap the stock to turn over a card. You can go through it as often as you like.',
      'You can undo everything, and tap a card that is home to take it back.',
    ],
    win: [
      'Each card at home gives 10 points, and each hidden card that you turn over gives 5.',
      'You are done once no card is hidden: the rest goes home alone. That gives 100 points, and 1 for every 3 seconds left.',
      'The first one to finish gets 100 more, and then the others have 90 seconds left.',
    ],
    know: [
      'The cards can always be solved, but it is easy to spoil them.',
      'You have 10 minutes. Alone, there is no clock.',
      'No way out? Go back a few steps, or give up and keep your points.',
    ],
  },
  vending: {
    goal: 'Fill your vending machine with odd objects that earn a lot together.',
    play: [
      'Each day everybody gets the same 3 objects to choose from. Put one of them in your own machine, or nothing.',
      'Then every object earns what it is worth, and more or less because of its rule. "Next to it" means above, below, left or right.',
      'An object can go in the place of another one. The old one is thrown away.',
      'Some objects grow, eat their neighbours, or turn into something else at night.',
      'A week has 4 days. In each of the 5 weeks, the machine must earn more: 30, 90, 160, 250 and 350 coins.',
    ],
    win: [
      'Not enough coins? Norbert takes your most valuable object. If you play alone, your machine is closed.',
      'All the coins that your machine earned are your points. The most points win.',
    ],
    know: [
      'Tap a thing in your machine to read its rule again.',
      'Before you put an object down, the button shows what the whole machine would earn today, without luck.',
      'No object can earn less than 0.',
    ],
  },
  cake: {
    goal: 'Find out who ate each of the five cakes.',
    play: [
      'All clues are true. The suspects stand in a line, so left and right matter too.',
      'On your phone, tap a box once for a cross and twice for a tick. There is a page for each question, and one with the clues.',
      'Next to the empty plate, something was found. Whoever it belongs to is the thief.',
    ],
    win: [
      'The right name is worth 100 points, or 50 on the second try. After two mistakes, the thief gets away.',
      'Every right tick in your notes adds 10 points, and every wrong one costs 10.',
    ],
    know: ['You never have to guess: the clues prove everything.', 'A hint ticks one box for you and costs 20 points.', 'There is no clock.'],
  },
  removals: {
    goal: 'Stack the furniture in your lift. The highest pile that still stands after the ride gives the most points.',
    play: [
      'Drag the piece on your phone to aim. Turn it if you like, and then let it go.',
      'There are 8 pieces for each lift, the same for everybody. You see which one comes next.',
      'Everybody works at their own speed. If you like your pile, you can close the doors before the last piece.',
      'Then Norbert starts the lift, and it shakes. Only what is still on the platform counts.',
    ],
    win: [
      'Every centimetre gives 1 point. Every piece that falls off costs 10, also during the ride.',
      'With several players, the highest pile of each lift gives 50 more.',
      'There are 3 lifts, each with a narrower platform and a rougher ride. The most points win.',
    ],
    know: [
      'Round and pointed things are bad to stand on. They are better on top, or lying down.',
      'Children get a wider platform.',
    ],
  },
  overthrow: {
    goal: 'Bring down three jacks, three queens and three kings together, before your three torches go out.',
    play: [
      'On your turn, attack with one card, with several of the same number, or with an ace and any other card.',
      'The numbers are the damage, and the suits add their power. Spades make the attack of the royal weaker, and clubs hit twice as hard.',
      'Hearts put that many thrown cards back under the deck. Diamonds deal that many new cards around the table.',
      'If the royal is still there, they hit back: throw away cards that are worth at least the attack.',
      'If you cannot pay, a torch goes out, and you lose your cards and get 4 new ones. Without any cards on your turn, you get 2.',
    ],
    win: [
      'You win together when all nine are gone, and lose together without torches.',
      'You get points for the numbers you play, 10 for each royal you finish, and 100 each if you win.',
    ],
    know: [
      'The suit of a royal has no power against them. It still does damage.',
      'Bring a royal down to exactly zero and they join you: they go on top of the deck, worth 10, 15 or 20.',
      'You may talk about your cards as much as you like. The spades stay until the royal is gone.',
    ],
  },
  desk: {
    goal: 'Decide which monsters may sleep in the hotel, and earn the most coins.',
    play: [
      'The guest stands on the TV, next to the house rules and the date of today. The papers are on your phone.',
      'If everything follows the rules, let the guest in. If only one thing breaks a rule, send the guest away.',
      'There are 6 nights. Each night there is one more rule, and one more guest.',
    ],
    win: [
      'Each right decision gives 10 coins, and a tip of up to 10 more. The tip shrinks for 40 seconds.',
      'A night without a mistake gives 30 coins more.',
      'A wrong decision is a complaint. With 5 complaints you lose the job, and the game ends.',
    ],
    know: [
      'What a guest says never matters. Only the rules do.',
      'Something odd that no rule forbids is fine.',
      'The game is only for one player.',
    ],
  },
  afterdark: {
    goal: 'Steal one painting on each of the three floors, together, before the sun rises.',
    play: [
      'Everybody chooses a room at the same time and taps Go. Then all thieves move, and after them all guards.',
      'One room away is silent. Two rooms away is running: the nearest guard comes to look where you stopped.',
      'Stop in a room with a switch to turn it off. When all are off, stop at the painting to take it.',
      'Then the alarm rings, and the guards go two rooms per round. Everybody has to get back to the lift.',
    ],
    win: [
      'Each switch gives you 20 points, and taking the painting first gives 30.',
      'When you get out, everybody gets 100 points, and 10 for each round that is left. The most points win.',
    ],
    know: [
      'A guard walks along the line on the floor. He sees the room he is in and the next one on his way. Yellow rooms have light in them now, and pale ones get some during this round.',
      'Whoever is seen goes back to the lift and costs a heart. The hearts belong to all of you. The painting stays where it fell.',
      'Nobody is ever seen in the lift.',
      'Each of you has a gadget for each floor, to use once. Alone, you have two.',
      'Sunrise costs a heart too. A stolen painting gives one back.',
      'There is always a way without a gadget and without noise.',
    ],
  },
  potions: {
    goal: 'Find out what each ingredient does, and sell the right potions.',
    play: [
      'Every ingredient has exactly one effect. Which one is different in every game.',
      'On each of the 3 days you get 5 new ingredients and 5 new effects. The new ingredients have the new effects.',
      'A customer needs 2, 3 or 4 effects. Mix that many ingredients on your phone.',
      'A wrong mix tells you how many of the wanted effects were in it. It also shows one effect that was in it, and that nobody wanted.',
    ],
    win: [
      'Every customer waits for 4 tries. The first one pays 20 coins per effect, and each wrong mix costs 5 coins per effect.',
      'After 4 wrong mixes, the customer leaves without paying.',
    ],
    know: [
      'There are 12 customers, 4 each day.',
      'The notebook on your phone keeps all your mixes. Tap its table once for "no", twice for "yes".',
      'You can always work it out from the clues. There is no clock.',
      'The game is only for one player.',
    ],
  },
  stairs: {
    goal: 'Climb twelve floors alone, and beat whatever stands on the stairs.',
    play: [
      'On your turn you get 3 energy and 5 cards. Tap a card to play it, for the energy in its corner.',
      'End your turn when you have done enough. Then the enemy does what it announced, and you get new cards.',
      'After each fight you may take one of three cards for your deck.',
      'On a landing you do one thing: rest, make a card better, or throw one away.',
    ],
    win: [
      'You win if you beat the one who waits on the last floor.',
      'Each floor gives 10 points. The top gives 100 more, and 1 for each health that you have left.',
    ],
    know: [
      'Cover stops damage, but only until your next turn.',
      'Shame costs an enemy that much health before each move, and goes down by 1.',
      'Wobbly takes 50% more damage. Tired does 25% less. Grumpy adds to every hit. Prickly hurts whoever hits you.',
      'The red steps on the TV are tough enemies. They leave something that helps in every fight.',
    ],
  },
  thinking: {
    goal: 'Find out what Norbert is thinking of, with as few questions as possible.',
    play: [
      'He thinks of 4 things, one after another. All of them are things that everybody knows.',
      'In turns, one of you picks a question on the phone. Everybody sees the answer: yes, no, or it depends.',
      'Once you know it, tap "I know it", type the first letters, and choose the thing. The others do not see what you said.',
      'After 12 questions, or 4 after the first one who knows it, everybody else picks one of six things.',
    ],
    win: [
      'A right guess gives 120 points after the first question, and 10 less for each further one, but at least 20.',
      'Each wrong guess costs you 10 points of that, and you have to wait for the next answer.',
      'The last chance gives 20 points.',
    ],
    know: [
      '"It depends" means that people could argue about it, or that some are like that and others are not.',
      'If Norbert does not know a word, he is not thinking of it.',
    ],
  },
  nonsense: {
    goal: 'Find the cures for all four kinds of nonsense, together, before there is too much panic.',
    play: [
      'On your turn you have 4 actions. Going along one road costs 1, and you can tap a town further away.',
      'Calming one group of people costs 1. You also get a sample of that kind. You can carry 4.',
      'Hand in all your samples at the institute for 1 action. 5 samples of the same kind are a cure.',
      'After each turn a day ends, and new groups appear in 2 towns, or 3 later on.',
    ],
    win: [
      'You win together when all four kinds are cured. You lose after 6 panics or 24 days.',
      'Points: 5 for each group you calm, 10 for each useful sample, 40 for a cure. If you win, everybody gets 100, and 5 for each day left.',
    ],
    know: [
      'A town holds 3 groups of a kind. One more, and it spreads to all towns next to it. That is a panic.',
      'Every fourth night brings bad news: one town is full at once, and the towns that had news before come back first.',
      'After a cure, one action calms all groups of that kind in a town.',
      'Each of you has a role with a special talent. You see it on your phone.',
      'Not your turn? Tap a town to show the others where to go.',
    ],
  },
  dogs: {
    goal: 'You are sheepdogs. Together, drive the flock into the pen before the time is up, in 6 meadows.',
    play: [
      'Drag on the map on your phone, and your dog runs there. Alone, you lead two dogs.',
      'Sheep run away from dogs that come near, and like to stay together. Get behind them, on the side away from the gate.',
      'A bark scares every sheep around, also far away. Then your dog needs 5 seconds to breathe.',
      'Dogs jump over hedges and fences, and swim slowly. Sheep do neither.',
      'A sheep that is inside the pen stays there.',
    ],
    win: [
      'About three of every four sheep have to be home when the time is up. With fewer, you lose one of your 3 bones and try the same meadow again, with more time.',
      'Enough sheep give 1 star, all of them 2, and all of them with a third of the time left 3.',
      'You win after 6 meadows. Without bones the game is over, but you can try again from there.',
    ],
    know: [
      'Dark sheep are bad: they do not follow the others, and you have to come closer to scare them.',
      'More players bring more sheep.',
    ],
  },
  disappoint: {
    goal: 'Climb the ladder with right answers, and stop before you fall.',
    play: [
      'There are two ladders with 8 steps each: 10, 20, 40, 80, 150, 250, 400 and 700 points.',
      'Everybody gets the same question at the same time. A right answer takes you one step up.',
      'You can stop at any question, and keep what you have. Without an answer in time, you stop as well.',
      'After a wrong answer you fall to the last safe step, which is 20 or 150, or to the floor.',
      'You have three helps for the whole game: fifty-fifty, a friend, and the audience.',
    ],
    win: [
      'Your points from both ladders count together.',
      'Whoever has stopped or fallen can keep answering, for 10 points each time.',
    ],
    know: [
      'Fifty-fifty only takes away one wrong answer.',
      'A friend who is 70 percent sure is right 7 times out of 10. That is the truth, and it is the only good thing about them.',
      'The audience likes the right answer a bit more than the others. Many of them just shout "bread".',
      'Juniors get one wrong answer less to choose from.',
    ],
  },
  lockedin: {
    goal: 'Escape from three rooms before the time is up. You all work together.',
    play: [
      'Everybody has different furniture on the phone. Tap a piece to search it.',
      'All things go in one bag that everybody shares. Notes stay with whoever found them, so read them out loud.',
      'Some furniture needs a thing from the bag, and some needs a code. Some things only work after you put two of them together.',
      'The codes come from the notes, and some also need something that is on the TV.',
      'Any phone can enter the code of the door.',
    ],
    win: ['Finding something is worth 5 points, and opening a lock 20.', 'Leaving a room gives everybody 100 points, and 10 more for each full minute that is left.', 'Each wrong code takes 10 from that prize, and each hint 20.'],
    know: ['The TV shows which locks need a code (blue) and which need a thing (yellow).', 'After a wrong code, that phone has to wait 4 seconds.', 'Alone there is no clock.', 'If somebody leaves, another player gets their furniture and notes.'],
  },
  crumbs: {
    goal: 'Clean every room with your vacuum cleaner, and do not let the cats catch you.',
    play: [
      'Steer with the stick on your phone: up, down, left or right. You keep going until you hit a wall, also after you let go.',
      'Steer early: the turn happens at the next corner.',
      'Clean up all crumbs to get to the next room. Every room is new, and the cats get faster.',
      'A battery makes you stronger than the cats for a few seconds. Then you can suck them up.',
    ],
    win: [
      'A crumb gives 10 points, a battery 50, and a clean room 500.',
      'With one battery, the first cat gives 200 points, then 400, 800 and 1600.',
      'Twice in each room, something lost appears below the basket for 10 seconds. It gives 100 points in the first room, and up to 3000 later.',
    ],
    know: [
      'You start with 3 vacuum cleaners, and get another one every 10,000 points, but never more than 5.',
      'Ginger follows you, Duchess waits ahead of you, the Professor tries to surround you, and Potato gives up when he is near.',
      'The openings at the sides lead to the other side. Cats are slow there.',
      'When a cat blinks, the battery is almost empty.',
      'The game is only for one player.',
    ],
  },
  bath: {
    goal: 'Sink the toys in all the other bathtubs before they sink yours.',
    play: [
      'Hide a crocodile (4 squares), a boat and a submarine (3 each) and a rubber duck (2) in your tub. Drag them, and tap one to turn it.',
      'Then everybody aims in secret, and all the shots land one after another.',
      'Your shot hits the same square in all the other tubs. The TV shows what was there.',
      'Once per game, use the big splash: your first shot also hits the four squares next to it.',
    ],
    win: [
      'Each hit: 10 points, in every tub that it hits. Whoever hits the last square of a toy gets 30 more.',
      'The war ends when only one tub, or none, has toys left. Each toy that still floats gives its owner 20.',
      'The most points win.',
    ],
    know: [
      'In every round, 2 players have 3 shots each, 3 players have 2, and more players have 1.',
      'If two of you hit the same square in a round, only the first one gets the points. Somebody else goes first every round.',
      'Without toys you keep shooting, and can still win.',
      'Too slow? Norbert aims for you.',
    ],
  },
  offer: {
    goal: 'Get the most out of three shows full of closed boxes.',
    play: [
      'There are 20 boxes, worth 0 to 1000. Everybody keeps one, without knowing what is inside.',
      'Then all of you choose other boxes to open. Their values are gone from the list, so you know what is left.',
      'Norbert makes an offer for every box that somebody still keeps. Decide in secret: take the money, or keep the box.',
      'If you take it, your box is opened at once, and everybody sees if that was clever.',
      'There are 5 offers in each show. After the last one, whoever still has a box opens it.',
    ],
    win: ['You get the money that you took, or the value of your own box.', 'The most points after 3 shows win.'],
    know: [
      'The offer depends on what is left in the closed boxes. The first offers are bad, and the later ones are better.',
      'After you sold your box, you still help to open the others.',
      'Juniors see what a closed box is worth on average.',
    ],
  },
  survey: {
    goal: 'About 100 people answered a question. Find what most of them said, before the other family does.',
    play: [
      'You are two families. With 3 or more players, one of you can also be the host.',
      'One player of each family stands at a red button. When the question shows, whoever presses first may answer.',
      'The most popular answer wins the button at once. If it was another one, or a wrong one, the other player answers too, and the better answer wins.',
      'Whoever wins the button chooses: the own family plays, or it passes the question to the others.',
      'The family that plays answers one after another. It wants to find the whole list.',
      'After 3 wrong answers the other family gets one try. Talk together. If the answer is on the list, it steals the points.',
    ],
    win: [
      'Each answer that you find adds as many points as people who said it. One family gets them all: the one that played, or the one that stole.',
      'Rounds 1 and 2 count once, round 3 counts double, and round 4 triple. The first family with 300 points wins.',
      'Nobody has 300 after that? Then comes sudden death: one question for triple points, and only the top answer counts.',
    ],
    know: [
      'With a host you can say the answer out loud. The host taps it on the list, and never sees how many people said it.',
      'Without a host you type, and the game compares. Small spelling mistakes and similar words are fine.',
      'No answer in time counts as a wrong one.',
      'The questions and answers come from real surveys. The numbers change a little each time.',
      'Juniors get more time, and see the first letter of a hidden answer.',
    ],
  },
  oneword: {
    goal: 'Find secret words with clues of only one word.',
    play: [
      'One of you sees a secret word on the phone, and writes a clue: one word, not a part of the secret.',
      'Everybody else guesses once. Wrong answers appear on the TV, and may help.',
      'Whoever knows it waits. For the others comes the next clue, up to 5.',
      'Then somebody else gets a new word.',
    ],
    win: [
      'The right word is worth 100 points after the first clue, then 80, 60, 40 and 20.',
      'Whoever gives the clues gets half the points of everybody who finds the word.',
    ],
    know: [
      'You do not like your word? You can swap it once, before the first clue.',
      'With 3 or 4 players everybody gives clues twice. With 6 or more, two of you know the word and give clues in turn.',
      'Small spelling mistakes are fine.',
      'With a junior in the game, all the words are easy ones.',
    ],
  },
  slice: {
    goal: 'Get the pieces of cake with the toppings that you like.',
    play: [
      'Your phone shows what you like: every whole topping is worth 10, 6, 3, 0 or −5 points to you. Keep it secret. It stays the same all game.',
      'One of you cuts the cake with a finger. A swipe cuts the piece under it in two, until there is one piece for everybody.',
      'The others choose a piece, one after another. Whoever cut the cake gets the last one.',
      'Then the next one cuts another cake. Everybody cuts equally often.',
    ],
    win: [
      'You get points for the toppings on your piece. Half a topping counts half. Plain cake is worth nothing.',
      'At the end, everybody guesses the favourite topping of one other player, for 20 points.',
      'The most points win.',
    ],
    know: [
      'Watch what the others take. Then you know how to cut so that they leave the best for you.',
      'If you do not choose in time, you get any piece.',
      'Juniors see what each piece is worth to them.',
    ],
  },
  tunnel: {
    goal: 'Dig one tunnel from the ladder to the gold, in 3 rounds. But some of you may be paid by the competition, and want you to fail.',
    play: [
      'Your phone tells you in secret who pays you. Hold the card to read it.',
      'On your turn, play a card or throw one away, and take a new one. After that comes the next player.',
      'Tunnel cards must continue a tunnel that is connected to the ladder, and fit with all their neighbours. You may turn them around.',
      'Break stops a player from digging until somebody plays Repair on them. Rockfall removes a piece of tunnel.',
      'Map lets you look into one of the three boxes. One has the gold, the other two a stone. You may say what you saw, or lie.',
      'When the gold is found or all cards are gone, everybody accuses somebody, or says that all are honest.',
    ],
    win: [
      'With the gold, each honest digger gets 3 nuggets. Whoever laid the last piece gets 1 more, even if the competition pays them.',
      'Without the gold, each player who is paid by the competition gets 4.',
      'Accusing somebody who is paid gives 1. If nobody is, saying so gives 1. Being paid without a single vote also gives 1.',
    ],
    know: [
      'With 3 or 4 players, at most one is paid. With 5 or 6 it is one or two, with 7 to 9 two or three, and with 10 three or four.',
      'Dead ends are blocked by rocks. A rockfall can open the way again.',
    ],
  },
};
