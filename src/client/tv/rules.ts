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
};
