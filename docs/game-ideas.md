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
Town Planning** (1-10), **Something Is Different** (1-6) and **Crazy Golf** (1-6).

We usually play with 3 people, sometimes 6, and rarely 10. Themes stay free of sexual content. What players type is up to
them. Everything planned as a new game for a group is built. What is left are extras for those games, and games
that also work with 1 player.

## Words

### More for Same Brain
- *In the style of Dito!* A round that gives extra points when **exactly one** other player gave your answer.

## More for the new games

- **Five Seconds:** more challenges. They can arrive a few at a time, in `src/games/five/`.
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

Most of them work with 1 player, and with more, who compete or play together. Names are provisional. Most puzzles are generated, so they don't run out.

For 1 player, `Ending` in `src/server/ending.ts` keeps the best score of each player name and shows it instead of a podium,
and `collectCalmly` of `TimedGame` leaves out the clock. Norbert reacts to events and not to every move, because these games have many small moves. Avoid anything that needs
split-second timing between the phone and the TV, since Wi-Fi and the Chromecast add delay.

⭐ marks what to build first.

| Game | Players | In the style of | Effort |
|---|---|---|---|
| Three Peaks | 1-6 | TriPeaks | Low |
| Norbert's Solitaire | 1-6 | Klondike | Medium |
| Overthrow | 1-4 | Regicide | Medium |
| The House Always Wins | 1-8 | Blackjack | Low |
| One More Roll | 1-6 | Can't Stop | Low |
| Museum After Dark | 1-4 | Burgle Bros. | High |
| The Nonsense Epidemic | 1-4 | Pandemic | Medium to high |
| Mind the Geese | 1-6 | Minesweeper | Low |
| Norbert Is Thinking of Something | 1-10 | 20 Questions | Medium |
| Locked In With Norbert | 1-6 | Escape rooms | High |
| The Vending Machine | 1-4 | Luck Be a Landlord | Medium |
| ⭐ Norbert's Terrible Adventure | 1-10 | Choose your own path | Medium to high |
| Who Wants to Disappoint Norbert? | 1-10 | Who Wants to Be a Millionaire? | Low |
| The Front Desk | 1 | Papers, Please | Medium |
| Who Ate the Cake? | 1 | Logic grid puzzles | Medium to high |
| The Long Stairs | 1 | Slay the Spire | High |
| Potion Shop | 1 | Potion Craft, Mastermind | Low to medium |
| Wobbly Removals | 1-8 | Tricky Towers | Medium to high |
| Good Dog, Bad Sheep | 1-6 | Sheepdog trials | Medium |
| One Letter Off | 1-10 | Word ladders | Low |
| The Wrong Tunnel | 3-10 | Saboteur | Medium |
| The Last Slice | 2-8 | I cut, you choose | Low |

### Three Peaks
Clear three mountains of cards by tapping one that is one higher or lower than the last. With more players, everybody
races on the same deal.
- **Needs:** deals that can be won, and one tap per move on the phone.

### Norbert's Solitaire
The classic. Tap a card on the phone and it moves to the best legal place, without dragging. The TV shows the whole table.
- **Needs:** deals that can be won, undo, and a phone layout that avoids looking back and forth at the TV.
- **Reuses:** the deck and the race of Three Peaks.

### Overthrow
Co-op. Use number cards to defeat the jacks, queens and kings. Each suit has its own power.

### The House Always Wins
Norbert deals and sometimes cheats. Beat the bank, or catch him at it. Only worthless chips.
- **Needs:** ways to cheat that can be noticed on the TV, but not easily.

### One More Roll
Climb with dice, and stop before you lose the whole turn. Alone, you race against Norbert.
- **Reuses:** `src/client/lib/tumble.ts`.

### Museum After Dark
Co-op. Sneak past guards who follow rules that you can learn, and leave with the painting.
- **Reuses:** `src/client/phone/map.ts`.

### The Nonsense Epidemic
Co-op. Stop four kinds of silliness from spreading across the map before everybody has caught it.
- **Needs:** a role for each player, and balance for 1 to 4.

### Mind the Geese
Clear a field full of angry geese, together or taking turns.
- **Needs:** fields that never need a guess.

### Norbert Is Thinking of Something
Ask yes-or-no questions from a list on the phone, and guess what it is. He sighs at every question.
- **Needs:** 200+ things, each with the answers to all questions.

### Locked In With Norbert
Search rooms, find codes and combine objects. With more players, everybody searches a different place.
- **Needs:** puzzles with generated codes, or it's only fun once.

### The Vending Machine
Add one odd object per turn to a machine that must earn more each week. Objects help or ruin their neighbours.
- **Needs:** 60+ objects, and balance over a whole game.

### Norbert's Terrible Adventure
Norbert tells a story, and you choose or vote what happens next. There are many bad endings.
- **Needs:** a lot of writing: 10+ stories with many branches, or scenes that combine.

### Who Wants to Disappoint Norbert?
Climb a ladder of questions with unhelpful lifelines, and stop before you lose it all.
- **Needs:** 300+ questions in several levels, different from Monster Trivia.

### The Front Desk
*In the style of Papers, Please.* Guests arrive at Norbert's monster hotel. Check their papers against the rules on your
phone, then stamp them in or out. The rules pile up each night, and Norbert complains about your mistakes.
- **Needs:** guests and papers generated from random parts, and rules that get harder without contradicting each other.

### Who Ate the Cake?
*In the style of logic grid puzzles.* Question the suspects, note the clues on your phone and name the culprit.
- **Needs:** a case generator where every case has exactly one solution.

### The Long Stairs
*In the style of Slay the Spire, much simpler.* Climb a tower, fight with a small hand of cards, and pick a new card
after each floor.
- **Needs:** cards, enemies, and balance over a whole climb.
- **Reuses:** cards from `src/client/lib/cards.ts`.

### Potion Shop
*In the style of Potion Craft and Mastermind.* Customers want cures. Mix ingredients and work out what each one does,
which changes every game.
- **Needs:** ingredients, cures, and clues from a failed mix.

### Wobbly Removals
Everybody stacks the same absurd furniture in their own lift, one piece at a time. The highest pile that still stands wins.
- **Needs:** simple physics on the server, calculated for each piece at once, like the shots of Crazy Golf.

### Good Dog, Bad Sheep
Each phone is a dog. Together, drive the flock into the pen before the time is up. Alone, you have two dogs.
- **Needs:** sheep that flee in a believable way. **Reuses:** the flock and the streaming of Sneaky Sheep.

### One Letter Off
Change one letter at a time to get from one word to another, such as from COLD to WARM. The shortest way wins.
- **Needs:** an offline list of common words, and a solver, like the one of No Brakes.

### The Wrong Tunnel
Everybody digs one tunnel to the gold with path cards, but some of you are paid by the competition.
- **Reuses:** the pieces of Terrible Town Planning, `src/client/phone/hand.ts` and `src/server/accusation.ts`.

### The Last Slice
One of you cuts an awful cake into pieces, and the others choose first. Everybody secretly likes different toppings.
- **Needs:** cakes with toppings in odd places, and cutting with a finger.

### Norbert as an opponent
He takes a seat in games that you already have, such as **Liar's Dice**. That allows solo play, and adds a rival with 3
players.
- **Needs:** better decisions than `autoplay`, which only exists for testing.

### Solo Five Seconds
Let one player play **Five Seconds**: endless challenges that get faster, with a saved record. It Seemed Like a Good Idea
already covers most of this.

## Replaying

Every game should be fun to play again and again with as few repeated questions as possible.

- **Content:** enough for about 60 games without a repeat. Bluff Facts uses 5 facts per game, so about 300. The
  amounts under "Needs" above are the minimum for a first version. 200 is a good start for most games.
- **Memory:** pick content with `pickUnused` and `markUsed` from `src/server/used.ts`. They remember
  what was played, even after a restart, and repeat nothing until everything has been used.
- **Or make it random:** Ship Happens combines words into new controls, so it needs no list of questions.

## Adding a game

Shared parts: `src/server/timed.ts` (timed phases), `turns.ts` (one player at a time decides), `scoreboard.ts`,
`podium.ts` (an ending without points), `lies.ts` (write a lie, then vote), `ballot.ts` and
`src/client/phone/ballot.ts` (vote for the best texts), `text.ts`, the `common.ts` files for TV and phone screens,
`src/client/phone/easel.ts` for drawing, also one line each on a shared drawing that `livePicture` shows on the TV, `src/client/lib/cards.ts` and `src/client/phone/hand.ts` for cards,
`src/client/tv/fly.ts` to move something across the TV, `src/client/tv/pieces.ts` for pieces that walk on a board,
`src/client/lib/tumble.ts` for rolling dice, `src/client/phone/plan.ts` to plan moves in order, `playChallenge` in
`src/client/phone/five.ts` for tiny challenges, `src/client/phone/idea/stage.ts` for small scenes with moving drawings, `src/server/records.ts` for best scores, `src/server/ending.ts` with `recordScene`
and `recordScreen` for an ending that also works with 1 player, `src/server/accusation.ts` with the `accuse.ts` files for TV and phone to
vote for a suspect, `src/client/phone/secret.ts` for a secret card that only shows while held, `src/client/phone/map.ts` to pick a place on a map, or to fit any drawing on a phone, `src/server/deals.ts` for money and private
offers, `src/client/phone/cash.ts` to choose an amount, `ctx.stream` for real-time movement (see Sneaky Sheep), and `upload`
and `photo` in a `Game` for photos from the phones (see Silly Tasks).

1. Create `src/games/<id>/server.ts` that exports a `GameDefinition`, and add its id to `GameId` in
   `src/shared/protocol.ts`. The lobby shows its `tags` and `minutes`, how long it
   usually takes, and the lead player can filter by them. Use `kids` or `dark` only if it's clearly one or the other.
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
