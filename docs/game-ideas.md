# Game ideas

Games to add later. Built so far: **Bluff Facts** (3-10), **Ship Happens** (2-4), **Same Brain** (3-10), **Doodle
Bluff** (3-8), **Secret Agents** (3-10), **Monster Trivia** (2-10), **Hot or Not Quite** (3-10), **Clue Machine** (3-8),
**One More Room** (3-10), **Liar's Dice** (2-8), **Silly Tasks** (3-10), **Sneaky Sheep** (3-8), **Quiet Countdown**
(2-6), **Defuse It** (3-6), **How Well Do You Know Us?** (3-10), **Five Seconds** (2-10), **Costume Party** (3-8),
**Closest Wins** (3-10), **Skulls** (3-6), **Terrible Hire** (3-10), **Get Your Story Straight** (3-8), **Friends in
High Places** (3-6), **Regifting** (3-6), **Full Lift** (2-10), **A Lovely Funeral** (3-5), **Next, Please** (2-5),
**After You** (2-4), **Quip Battle** (3-10), **What Happened Next** (3-10), **Percent Panic** (2-10), **Wrong Track**
(3-10), **Snail Derby** (3-8), **The Worst Train Robbery** (3-6), **Robot Waiters** (2-6), **Norbert's Board Game**
(2-8), **Monster Rent** (2-6), **Gremlin on the Night Shift** (3-10), **It Can Smell You** (3-7), **Where Is Grandma?**
(3-6), **Nobody Saw Anything** (3-8), **Nobody Gets Off This Island** (3-10), **Nothing to Declare** (3-6), **The Board
of Directors** (3-6), **Fake Masterpiece** (3-5), **The Heist** (4-10), **Doodle Telephone** (3-10), **One Line Each**
(4-10), **Shirt Factory** (3-8), **The Impostor** (4-10), **One Bad Night** (3-10), **The Village Committee** (5-10),
**Crime Scene** (3-10), **It Seemed Like a Good Idea** (1-10), **The Cellar** (1-6), **No Brakes** (1-8), **Terrible
Town Planning** (1-10), **Something Is Different** (1-6), **Crazy Golf** (1-6), **Three Peaks** (1-6), **Mind the
Geese** (1-6), **One More Roll** (1-6), **One Letter Off** (1-10), **Norbert's Terrible Adventure** (1-10), **Norbert's
Solitaire** (1-6), **Overthrow** (1-4), **The House Always Wins** (1-8), **Museum After Dark** (1-4), **The Nonsense
Epidemic** (1-4), **Norbert Is Thinking of Something** (1-10), **Locked In With Norbert** (1-6), **The Vending Machine**
(1-4), **Who Wants to Disappoint Norbert?** (1-10), **The Front Desk** (1), **Who Ate the Cake?** (1), **The Long
Stairs** (1), **Potion Shop** (1), **Wobbly Removals** (1-8), **Good Dog, Bad Sheep** (1-6), **The Wrong Tunnel** (3-10),
**The Last Slice** (2-8), **War in the Bathtub** (2-6), **Norbert's Best Offer** (1-8), **In One Word** (3-10),
**Ask Anybody** (2-10) and **Words Fail Me** (2-6).

We usually play with 3 people, sometimes 6, and rarely 10. Themes stay free of sexual content. What players type is up
to them. What is left are extras for those games, and the ideas in [Next games](#next-games).

## Words

### More for Same Brain
- *In the style of Dito!* A round that gives extra points when **exactly one** other player gave your answer.

## More for the new games

- **Five Seconds:** more challenges. They can arrive a few at a time, in `src/games/five/`.
- **Norbert's Terrible Adventure:** more chapters and settings, in `src/games/adventure/scenes.ts`. It has 80 chapters now,
  enough for about 10 games without a repeat.
- **Defuse It:** two teams with the same bomb, for 7 to 10 players.
- **Silly Tasks:** tasks for pairs, such as a photo of two people who look like one.

## Quick reactions

### More for Ship Happens
- New twists: slime to wipe off the screen, lights out, two players swapping panels.
- Endless mode with a saved record.
- 5 or 6 players, which needs two more windows and a new balance.

## More mini-games for It Seemed Like a Good Idea

All 116 mini-games are built, marked with ✅. All 17 gestures exist, so new ones only need a scene, a happy ending and an
accident.

To add one:
1. In `src/games/idea/minigames.ts`: its gesture, three shouts, its time, how it gets harder and the sound of its accident.
2. In `src/games/idea/endings.ts`: three happy endings and three accidents.
3. Where it happens, in `PLACES` in `src/client/lib/idea.ts`, and its drawing, in `src/client/lib/idea-art.ts`.
4. In `src/client/phone/idea/`: the mini-game itself, next to the ones with a similar gesture. Scenes are always 400 high,
   and their width depends on the phone. Many can share a helper, such as `jumps`, `leftRight`, `tempting`, `trace`,
   `flicks`, `carry`, `rubs`, `spins`, `tunnel`, `lift` and `balance`. Add its hint in `src/client/phone/idea.ts`.

A new gesture also needs its moving hand in `src/client/phone/idea.css`. Check that each one can be won at the last speed.

"From" is the number of the Dumb Ways to Die game that inspired it. We take the idea, never the names, characters or
drawings.

**Tap fast** (base: `mash` in Five Seconds)

| Mini-game | What to do | From |
|---|---|---|
| ✅ Outrun the bear | Tap as fast as possible | 1, 4 |
| ✅ Running with scissors | Tap left and right in turn | 2 |
| ✅ Hair on fire | Tap until it's out | 1 |
| ✅ Up the tower | Climb with left and right in turn | 1 |
| ✅ Too heavy | Get the weight off before the floor gives way | 1 |
| ✅ The whole turkey | Eat it all before the others arrive | 4 |

**Do nothing** (base: `dodge` in Five Seconds)

| Mini-game | What to do | From |
|---|---|---|
| ✅ The red button | Do not press it | 1, 4 |
| ✅ Do not lick the pole | It asks nicely. Still no | 2 |
| ✅ The free coin | It's in a mousetrap. Leave it | 1 |
| ✅ Wet paint | Do not check whether it's really wet | Own |
| ✅ Pop-ups | You have won a prize! You have not. Touch nothing | Own |

**Tap at the right moment** (base: `stop` in Five Seconds, and new for jumps)

| Mini-game | What to do | From |
|---|---|---|
| ✅ Duck! | Tap when the bear swings | 1, 4 |
| ✅ Jump the sharks | Tap just before each one | 2 |
| ✅ Electric hurdles | Jump each fence | 2, 4 |
| ✅ Mind the gap | Step onto the train, not under it | 1 |
| ✅ Human cannon | Fire when the ship is in the right place | 1 |
| ✅ Cross the road | Go when there is a gap in the traffic | 1, 4 |
| ✅ Brake! | Stop after the sign and before the cliff | 1 |
| ✅ Pole vault | Swipe up when the bar is on yellow | 2 |
| ✅ Moose photo | Take the picture when it looks out | 4 |
| ✅ Conveyor lunch | Grab the food, not the old shoe | 1 |
| ✅ Melon cricket | Hit each melon before it hits you | 4 |

**Tap calmly**

| Mini-game | What to do | From |
|---|---|---|
| ✅ Walk, do not run | Tap slowly by the pool, since hurrying makes you slip | 2 |
| ✅ Tiptoe | Pass the sleeping bear in a steady rhythm | 1 |
| ✅ Feed the engine | Shovel coal, but keep the needle in the middle | 1 |
| ✅ Goose, do not look | Move only while the goose looks away | Own |

**Tap the right ones** (base: `bees`, `chicks` and `pick` in Five Seconds)

| Mini-game | What to do | From |
|---|---|---|
| ✅ Angry wasps | Tap each one several times | 1, 4 |
| ✅ Avalanche | Shut every window and door | 2 |
| ✅ Burgers | Turn each one before it burns | 1, 4 |
| ✅ Meteors | Break them before they arrive | 1 |
| ✅ Fresh eggs | Take the good ones, not the rotten ones | 1 |
| ✅ Calm porcupines | Stroke only the calm ones | 1 |
| ✅ Kitchen chaos | Chop the vegetables, not the toaster | 3 |
| ✅ Ghosts | Tap them all away | 4 |
| ✅ Everything is on | Turn off the oven, the iron and the tap | 1 |
| ✅ The right key | Find the one in the colour of the door | 1 |
| ✅ Be patient | Tap the missing letters, in order | 1 |
| ✅ Volcano corks | Push back each cork that pops up | Own |
| ✅ Norbert says | Do it only if he says "Norbert says" | Own |

**Look and remember** (base: `memory` in Five Seconds, and new)

| Mini-game | What to do | From |
|---|---|---|
| ✅ Three doors | Open the one with the panda | 1 |
| ✅ Shuffled chests | Follow the good one | 1 |
| ✅ Potions | Pour them in the order that you saw | 1 |
| ✅ Torch | Find who is in the dark cellar | 1 |

**Rub** (base: `rub` in Five Seconds)

| Mini-game | What to do | From |
|---|---|---|
| ✅ Clean up the sick | Rub until it's gone | 1 |
| ✅ Space helmet | Clean it instead of taking it off | 4 |
| ✅ Sun cream | Cover everything before the sun does | 1 |
| ✅ Shake the bottle | Rub up and down until it flies | 4 |
| ✅ Whale dentist | Brush all the teeth | 2 |
| ✅ Campfire | Rub the stick until it burns | 2 |
| ✅ Mow the lawn | Leave no grass, and spare the flowers | 4 |
| ✅ Stroke the polar bear | Fast enough to keep it friendly | 4 |
| ✅ Paint the egg | Colour all of it | 1, 4 |

**Trace a line**

| Mini-game | What to do | From |
|---|---|---|
| ✅ Mustard, please | Trace the line on the sausage | 1, 4 |
| ✅ Shoelaces | Trace the bow before the race | 2 |
| ✅ Sew the badge | Follow the dots, not your finger | 4 |
| ✅ Paper heart | Cut along the line | 1 |
| ✅ Carrots | Cut on each mark | 4 |

**Drag without touching**

| Mini-game | What to do | From |
|---|---|---|
| ✅ Rescue the toast | Pull the fork out without touching the toaster | 1 |
| ✅ Laser museum | Reach the painting between the lasers | 1 |
| ✅ The long straw | Lead the milkshake up a bent straw | 4 |

**Drag to the right place**

| Mini-game | What to do | From |
|---|---|---|
| ✅ Get back from the edge | Pull everybody away before it's too late | 1, 4 |
| ✅ Pass the dynamite | Give it to the right hand, not to a friend | 2 |
| ✅ Hold the balloon | Lead each string to the hand | 1, 4 |
| ✅ Wires | Connect the same colours | 1, 4 |
| ✅ Bicycle day | Put on the helmet, the pads and the gloves | 4 |
| ✅ Loose bones | Put the skeleton back together | 4 |
| ✅ Snowman | Carrot, arms and hat, in the right place | 4 |
| ✅ Overloaded sleigh | Stack the presents so they don't fall | 1, 4 |
| ✅ Near the sink | Keep the toaster and the radio out of the water | 1 |
| ✅ Biscuits and milk | Dip each one, and put it on the plate | 1, 4 |
| ✅ Fix the ladder | Put in the missing steps before climbing | 4 |
| ✅ Headphones | Untangle the cable | Own |
| ✅ Nothing happened | Hide the broken vase under the rug | Own |

**Flick**

| Mini-game | What to do | From |
|---|---|---|
| ✅ Hungry fish | Flick them off your toes | 1, 4 |
| ✅ Toilet paper | Flick everybody away from the last roll | 1 |
| ✅ Feed the bear | Flick the steak into its mouth, not into its eye | 1, 4 |
| ✅ Flower petals | Pluck them all | 1 |
| ✅ Find the hare | Flick away the leaves | 1 |
| ✅ Snowball fight | Hit them before they hit you | 4 |
| ✅ Out of date | Throw away the food that has grown hair | 4 |

**Hold** (base: `hold` in Five Seconds, and `valve` in Gremlin)

| Mini-game | What to do | From |
|---|---|---|
| ✅ Plug the leaks | A finger on every hole at the same time | 1 |
| ✅ High dive | Hold, and let go at the right strength | 2 |
| ✅ Toast the marshmallow | Keep the heat in the good zone | 2, 4 |
| ✅ Candles | Hold the match on each one until it burns | 1 |
| ✅ Fence repair | Hold the drill on each screw, before the bear comes | 4 |
| ✅ Under the mines | Hold to dive, let go to rise | 4 |
| ✅ Do not sneeze | Hold your nose until the bear has gone | Own |

**Pump** (base: `pump` in Gremlin)

| Mini-game | What to do | From |
|---|---|---|
| ✅ Bigger balloon | Pump until it lifts you | 4 |

**Spin**

| Mini-game | What to do | From |
|---|---|---|
| ✅ Throw the hammer | Spin it in circles | 2 |
| ✅ Stop the dryer | Turn it the other way, since somebody is inside | 1 |
| ✅ Big fish | Reel it in before it reels you in | 4 |
| ✅ Glue cap | Screw it on tight | 1 |
| ✅ Bicycle race | Pedal in circles | 1 |
| ✅ Burst pipes | Turn the pieces until the water flows | 1 |
| ✅ Christmas lights | Screw in every bulb | 1 |

**Move to catch or avoid** (base: `catch` and `steer` in Five Seconds)

| Mini-game | What to do | From |
|---|---|---|
| ✅ Catch the salmon | Move the basket | 2 |
| ✅ Downhill | Steer between the trees | 2, 4 |
| ✅ Falling piano | Leave the growing shadow | 2 |
| ✅ Umbrella | Keep it above your head while the storm moves | 4 |
| ✅ Fire rescue | Move the trampoline under whoever jumps | 1 |
| ✅ Wrong way | Run between the cars in three lanes | 4 |
| ✅ Raging bulls | Move away from the red one | 1 |
| ✅ Sweets from strangers | Catch the sweets, not the poison | 1, 4 |
| ✅ Canoe | Steer around the rocks | 3, 4 |
| ✅ Falling plates | Catch the good china | 1 |

**Stay in the air**

| Mini-game | What to do | From |
|---|---|---|
| ✅ Paper plane | Tap to stay between the ground and the clouds | 1 |
| ✅ Penguins can fly | Tap it back up before it lands on you | 4 |
| ✅ Hang glider | Pass between the birds | 1, 4 |
| ✅ Hoops | Hold to rise, and fly through each one | 3 |

**Balance** (with a finger instead of tilting)

| Mini-game | What to do | From |
|---|---|---|
| ✅ Ride the dolphin | Stay on | 2 |
| ✅ Tightrope | Reach the other side | 4 |
| ✅ Egg and spoon | Do not drop it | 1 |
| ✅ Surfing | Stay up, since there is a shark | 1 |
| ✅ Clean and jerk | Keep the weights level | 2 |
| ✅ Leaning tower | Hold it up for the photo | 1 |
| ✅ Tired waiter | Keep the pile of plates straight | Own |

What makes them good:
- Faster rounds also get harder, such as 2 wasps at first and 4 later.
- Success is a joke too. Often the danger turns out to be friendly.
- Later: winter and Halloween scenes could come up more often in their season.

Left out: surgery, pills, weapons and dating, which don't fit a 9-year-old, and the long running games of the third one.

The phone can't use tilting, shaking or the microphone: browsers only allow them on HTTPS pages, and the game runs on
plain HTTP. Those mini-games use a finger instead.

## Next games

For 1 player, `Ending` in `src/server/ending.ts` keeps the best score of each player name and shows it instead of a
podium, and `collectCalmly` of `TimedGame` leaves out the clock. Norbert reacts to events and not to every move, because
these games have many small moves. Avoid anything that needs split-second timing between the phone and the TV, since
Wi-Fi and the Chromecast add delay.

### From Board Game Arena
These have the name of the original game, so that they're easy to look up. Each one still needs its own name, theme and
art. Check the original rules before building, and see the [list of games](https://boardgamearena.com/gamelist) for more.
The order is a suggestion, and the players are those of the original.

- **For Sale** (3-6): bid for houses, from a cardboard box to a castle, then sell them with secret bids that everybody
  makes at once. The least work of all.
- **Heat: Pedal to the Metal** (1-9): a car race. Everybody plays speed cards at once, but whoever is too fast in a corner
  overheats. There is no real racing game yet.
- **Survive the Island** (2-5): bring your people from a sinking island to safety, and send sharks to the others. Needs a
  setting that is unlike Nobody Gets Off This Island.
- **CATAN** (3-4): build roads and villages on an island. Two dice decide which places produce something, and you trade out
  loud for what you lack. Play to 7 or 8 points instead of 10, to keep it short.
  - **Needs:** a lot of work, and for 5 or 6 players a bigger island and something to do between turns.
- **Hanabi** (2-5): co-op. You see everybody's cards except your own, and give each other a few clues to play them in order.
- **The Gang** (3-6): co-op poker. Agree on who has the best hand without saying what you have.
  - **Needs:** help on the phone for those who don't know poker, such as the name of your hand.
- **Faraway** (2-7): everybody plays 8 cards in a row, one at a time, and then they score from the last to the first.
- **Flip 7** (3-12): keep turning over cards, but a repeated number loses everything. One More Room already borrows from
  it, so it needs a clear difference.

### TV shows
Also with the name of the original. We take the idea, never the names, music or look of the show.

- **The Weakest Link** (3-8): build a chain of right answers, bank the money in time, and vote somebody out. Norbert is
  the rude host. Whoever is out needs something to do.
- **Pointless** (2-8): find a right answer that almost nobody would think of.
  - **Needs:** complete lists of right answers, with how well known each one is.
- **Countdown** (1-10): the longest word from 9 letters, or sums that reach a number. **Reuses:** the 115,000 words
  and `commonWords` in `src/games/words/dictionary.ts`.
- **Wheel of Fortune** (2-6): spin, guess letters and solve the phrase.

### Classics
- **Pictionary** (3-10): one player draws live, and the others race to guess. There is no game like it yet.
  **Reuses:** the easel and `livePicture`.
- **Cluedo** (3-6): work out who did it, where and with what, with a private notebook on the phone.
- **Yahtzee** (1-8): roll, keep some dice and fill in a sheet, everybody at once. **Reuses:** the dice.
- **Boggle** (1-10): find words in a grid of letters. **Reuses:** the words and `findMoves` of Words Fail Me.

### Norbert as an opponent
He takes a seat in games that you already have, such as **Liar's Dice**. That allows solo play, and adds a rival with 3
players.
- **Needs:** better decisions than `autoplay`, which only exists for testing.

### Solo Five Seconds
Let one player play **Five Seconds**: endless challenges that get faster, with a saved record. It Seemed Like a Good Idea
already covers most of this.

## Replaying

Every game should be fun to play again and again with as few repeated questions as possible.

- **Content:** enough for about 60 games without a repeat. Bluff Facts uses 5 facts per game, so about 300.
  200 is a good start for most games.
- **Memory:** pick content with `pickUnused` and `markUsed` from `src/server/used.ts`. They remember
  what was played, even after a restart, and repeat nothing until everything has been used.
- **Or make it random:** Ship Happens combines words into new controls, so it needs no list of questions.

## Adding surveys to Ask Anybody

The game has 250 surveys in `src/games/survey/surveys.ts`. All 9,945 questions of ProtoQA are in
[docs/protoqa/surveys.txt](protoqa/README.md) in the same format, so there is nothing to download.

1. Run `npm run surveys -- --count 50` for random ones that have the right size and aren't in the game yet, or
   `npm run surveys -- animal` for questions with that word.
2. Pick by hand. Leave out what is only for Americans, not for children, about celebrities or old TV shows, unkind to
   somebody, almost the same as one that we have, or with answers that make no sense.
3. Copy both lines to the end of the text in `surveys.ts`. Write the question like a sentence, with a full stop or a
   question mark, and correct typos, but don't reword it: Norbert reads it out loud.
4. Keep the id, the answers and the **original numbers**. The game varies them by up to 12% when a question loads.
5. After an answer, add what else should count when nobody is the host, such as `sunscreen 36 = sun cream, lotion`.
   Small typos, plurals, `-ing`, extra words and both halves of `pot/pan` already count, so add only other words. Think
   of British and American ones.
6. Run `npx tsx --test test/survey.test.ts`. It finds variations that would match another answer.

## Adding a game

Shared parts: `src/server/timed.ts` (timed phases), `turns.ts` (one player at a time decides), `scoreboard.ts`,
`podium.ts` (an ending without points), `src/games/common/shortest.ts` (who finds the shortest way), `lies.ts` (write a
lie, then vote), `ballot.ts` and `src/client/phone/ballot.ts` (vote for the best texts), `text.ts`, the `common.ts`
files for TV and phone screens, `src/client/phone/easel.ts` for drawing, also one line each on a shared drawing that
`livePicture` shows on the TV, `src/client/lib/cards.ts` and `src/client/phone/hand.ts` for cards,
`src/client/tv/fly.ts` to move something across the TV, `src/client/tv/pieces.ts` for pieces that walk on a board,
`src/client/lib/tumble.ts` for rolling dice, `src/client/phone/plan.ts` to plan moves in order, `playChallenge` in
`src/client/phone/five.ts` for tiny challenges, `src/client/phone/idea/stage.ts` for small scenes with moving drawings,
`src/server/records.ts` for best scores, `src/server/ending.ts` with `recordScene` and `recordScreen` for an ending that
also works with 1 player, `src/server/accusation.ts` with the `accuse.ts` files for TV and phone to vote for a suspect,
`src/client/phone/secret.ts` for a secret card that only shows while held, `src/client/phone/map.ts` to pick a place on
a map, or to fit any drawing on a phone, `src/server/deals.ts` for money and private offers, `src/client/phone/cash.ts`
to choose an amount, `src/client/phone/stick.ts` to steer with the thumb, `ctx.stream` for real-time movement (see Sneaky Sheep), and `upload` and `photo` in a `Game` for
photos from the phones (see Silly Tasks).

1. Create `src/games/<id>/server.ts` that exports a `GameDefinition`, and add its id to `GameId` in
   `src/shared/protocol.ts`. The lobby shows the known game that it is `inspiredBy`, its `party` (who plays against
   whom), `tags` and `minutes`, how long it usually takes, and the lead player can filter by them. Its `start` says
   the introduction and then calls `this.step.hold` with the first round, which waits until the lead player is ready.
   Use `kids` or `dark` only if it's clearly one or the other.
2. Add it to `games` in `src/server/index.ts`. With `draft: true` in its definition, the lobby hides it until it's finished.
3. Add its TV screens in `src/client/tv/<id>.ts` and phone screens in `src/client/phone/<id>.ts`, using `<id>:<scene>` as
   the key, with their styles in a CSS file next to each. Styles reach every game, so start their names with
   the id. Its colour goes in `src/client/lib/shared.css`, and its poster for the lobby in `src/client/tv/posters.ts`. Its
   rules, which the lobby shows on request, go in `src/client/tv/rules.ts`. When you change points, times or rounds in a game, change them there too.
4. For [dev mode](../README.md#develop), let virtual players act in `autoplay` and add shortcuts to the results in
   `devActions` and `dev`.
5. Pick its questions in `prepare`, as described in [Replaying](#replaying), and list all of them in `lines`. The server
   records them before they're needed.
6. Add Norbert's lines in `src/narration/games/<id>.ts`, include them in `src/narration/lines.ts` with the introduction in
   `BUNDLED`, then run `npm run voice`.
7. Test it with `endsAtEverySize` from `test/helpers.ts`, which plays it at every number of players.
8. Run `npm run shots -- <id>` and look at the pictures. It draws every screen of the game on the TV and on three phones,
   and lists what is cut off.
