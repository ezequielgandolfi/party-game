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
(4-10) and **Shirt Factory** (3-8).

We usually play with 3 people, sometimes 6, and rarely 10, so each idea says how it feels at those sizes.
Themes stay free of sexual content. What players type is up to them.

| Game | Players | At 3 | At 6 | At 10 | Good with a 9-year-old | Effort |
|---|---|---|---|---|---|---|
| The Impostor | 4-10 | No | Great | Great | Yes | Medium |
| Crime Scene | 3-10 | Co-op | Great | Great | No, murder theme | Medium |
| One Bad Night | 3-10 | OK | Great | Good | No, fast lying | Medium |
| The Village Committee | 5-10 | No | Great | Great | No, long arguments | Medium |

## Groups to build

The last 4 games share parts, so they come together.

| Group | Games | Shared parts to build | Reuses | New sounds |
|---|---|---|---|---|
| 7. Secret roles | The Impostor, One Bad Night, The Village Committee, Crime Scene | A role that shows only while you hold the screen, secret actions at night, a long argument with a clock | Accusation vote from group 4, cards from group 1 | Wolf, church bell, gavel, heartbeat |

The extras for games that already exist, listed further down, come after these.

## Words

### More for Same Brain
- *In the style of Dito!* A round that gives extra points when **exactly one** other player gave your answer.

## Secrets

### The Impostor
*In the style of Fakin' It and Spyfall.* Everyone gets the same secret question except one person, who gets a slightly
different one. All answers appear on the TV, then everyone argues and votes. Works from 4, best from 5.
- **Needs:** 120 question pairs.

## Board games

A board on the TV, and secret choices on the phones. None of them needs a list of questions.

## More for the new games

- **Five Seconds:** more challenges. They can arrive a few at a time, in `src/games/five/`.
- **Defuse It:** two teams with the same bomb, for 7 to 10 players.
- **Silly Tasks:** tasks for pairs, such as a photo of two people who look like one.

## Quick reactions

### More for Ship Happens
- New twists: slime to wipe off the screen, lights out, two players swapping panels.
- Endless mode with a saved record.
- 5 or 6 players, which needs two more windows and a new balance.

## Darker themes

Crime, betrayal and dark humour, for when no children are playing. Still no sexual content.

### Crime Scene
*In the style of Deception: Murder in Hong Kong.* The TV shows weapons and evidence in front of each player. The
murderer secretly picks one of each. A forensic expert knows the answer, but can only give limited clues, such as
"Cause of death: suffocation". The rest argue and accuse.
- **At 3:** co-op. The game picks the solution, and two detectives work with one expert.
- **Needs:** 100 weapons, 200 pieces of evidence and 30 clue tiles.

### One Bad Night
*In the style of One Night Ultimate Werewolf.* Each phone gives a secret role, and some roles swap during the night, so
players may have changed sides without knowing. One argument of five minutes, then one vote.
- **Needs:** about 12 roles, and a good set of them for each number of players.

### The Village Committee
*In the style of Secret Hitler, without its theme.* A secret cult tries to pass its laws in a village council. The
mayor and the clerk pick each law in secret, then blame the cards.
- **Needs:** silly laws for both sides, and powers that unlock as the cult gets closer.

## Next games

Solo entertainment, to build after the groups above. The TV shows the world and the phone holds the player's tools. Others
on the sofa can shout advice. Puzzles are generated, so they don't run out, and each game saves a best score per player
name.

| Game | Players | Effort |
|---|---|---|
| The Front Desk | 1 | Medium |
| Who Ate the Cake? | 1 | Medium to high |
| The Long Stairs | 1 | High |
| Potion Shop | 1 | Low to medium |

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

### Solo Five Seconds
Let one player play **Five Seconds**: endless challenges that get faster, with a saved record.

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
`src/client/phone/five.ts` for tiny challenges, `src/server/accusation.ts` with the `accuse.ts` files for TV and phone to
vote for a suspect, `src/client/phone/map.ts` to pick a place on a map, `src/server/deals.ts` for money and private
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
