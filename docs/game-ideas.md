# Game ideas

Games to add later. Built so far: **Bluff Facts** (3-10) and **Ship Happens** (2-4).

We usually play with 3 people, sometimes 6, and rarely 10, so each idea says how it feels at those sizes.
Themes stay free of sexual content. What players type is up to them.

| Game | Players | At 3 | At 6 | At 10 | Good with a 9-year-old | Effort |
|---|---|---|---|---|---|---|
| Doodle Bluff | 3-8 | Great | Great | Long | Yes | Medium |
| Clue Machine | 3-8 | Great | Good | OK | Yes | Medium |
| Monster Trivia | 2-10 | Great | Great | Good | Yes, with questions by age | High |
| Secret Agents | 3-10 | Co-op | Great | Great | Yes, with easy words | Medium |
| Same Brain | 3-10 | Great | Great | Great | Yes | Low |
| Hot or Not Quite | 3-10 | Great | Great | Great | Yes | Low |
| Quip Battle | 5-10 | No | Great | Great | Mostly | Low |
| The Impostor | 4-10 | No | Great | Great | Yes | Medium |
| How Well Do You Know Us? | 3-10 | Good | Great | Great | Yes | Low |
| Percent Panic | 2-10 | Good | Great | Great | OK | Low, but needs survey data |
| Shirt Factory | 4-8 | No | Great | Long | Yes | High |
| Doodle Telephone | 4-10 | Weak | Great | Great | Yes | Medium |
| Sneaky Sheep | 3-10 | Good | Great | Great | Yes | Medium |

## Suggested order

1. **Same Brain**: little code, no content problem, and works at every size.
2. **Doodle Bluff**: reuses the Bluff Facts flow and adds a drawing canvas that later games need.
3. **Secret Agents**: the first team game, with a co-op version for three.
4. **Monster Trivia**: the biggest one, built from small minigames that can arrive one at a time.

## Drawing

### Doodle Bluff
*In the style of Drawful.* Everyone gets an odd prompt ("a shark at the dentist") and draws it on their phone. The TV
shows one drawing, everyone else writes a fake title, then all look for the real one. With 3 players the game adds its
own fake titles. With 7 or more, only some drawings are shown each round to keep it short.
- **Needs:** phone drawing canvas, 200 prompts with fake titles.
- **Reuses:** writing, voting, reveal and scores from Bluff Facts.

### Doodle Telephone
*In the style of Telestrations.* You write a sentence, the next person draws it, the next describes the drawing, and
so on. The TV plays back how each sentence fell apart. There is no score, the playback is the fun. Chains are too short
with 3 players.
- **Needs:** drawing canvas, chain order, playback scene.

### Shirt Factory
*In the style of Tee K.O.* Draw pictures, write slogans, then combine other people's drawings and slogans into T-shirts
that fight for votes.
- **Needs:** drawing canvas, shirt builder, tournament bracket.

## Words

### Secret Agents
*In the style of Codenames.* The TV shows 25 words. One player per team sees which words belong to them and gives
one-word clues with a number. Teammates tap words, and one word loses the game immediately.
- **At 3:** co-op. One clue giver, two guessers, and a limited number of turns.
- **Needs:** 400 simple nouns and an easy list for children.

### Same Brain
*In the style of Herd Mentality and Just One.* A question like "Name something you find under a sofa". You score by
giving the **same** answer as others. A flip round rewards answers that nobody else gave.
- **Needs:** 150 open questions, and spelling-tolerant matching with a "these are the same" button.

### Clue Machine
*In the style of Blather Round.* One player knows a secret (a place, film, animal or food) and builds clues from word
tiles, such as "It is a very ... thing". Everyone else types guesses against the clock.
- **Needs:** 150 secrets and tile sets by category.

### Quip Battle
*In the style of Quiplash.* Two players answer the same silly prompt, and everyone else votes for the funnier one.
Needs at least 5, because the two authors can't vote.
- **Needs:** 200 prompts.
- **For 3 or 4:** everyone answers the same prompt and gives medals to the others' answers.

## Knowing each other

### How Well Do You Know Us?
One player secretly answers a question about themself ("Which chore would you pay to avoid?"). The others guess the
answer. Points go to good guessers and to predictable people.
- **Needs:** 150 questions that work for both adults and children.

### Hot or Not Quite
*In the style of Wavelength.* A dial goes between two opposites, such as "useless" and "useful". One player sees the
target and gives a clue, and the others move the dial on their phones.
- **Needs:** 120 pairs of opposites, dial control on the phone.

### Percent Panic
*In the style of Guesspionage.* What percentage of people sing in the shower? One player guesses, and the others bet
on higher or lower. The numbers must come from real surveys, or from the people in the room.

## Secrets

### The Impostor
*In the style of Fakin' It and Spyfall.* Everyone gets the same secret question except one person, who gets a slightly
different one. All answers appear on the TV, then everyone argues and votes. Works from 4, best from 5.
- **Needs:** 120 question pairs.

### Sneaky Sheep
The TV shows a field with 30 sheep. Some are players, controlled by phone, and the rest are controlled by the game.
Finish your secret tasks while acting like a normal sheep, and tag the ones you suspect.
- **Needs:** real-time movement, sheep behaviour that looks believable.

## Quick reactions

### Monster Trivia
*In the style of Trivia Murder Party.* Trivia in a silly monster castle. Wrong answers send you to a minigame: memorise
a pattern, pick the safe door, mash a button, or draw the best moustache. Questions match each player's level, and
players who are "eaten" come back as ghosts who can still win.
- **Needs:** 300 questions at three levels, and 5 or 6 minigames.

### More for Ship Happens
- New twists: slime to wipe off the screen, lights out, two players swapping panels.
- Endless mode with a saved record.
- 5 or 6 players, which needs two more windows and a new balance.

## Replaying

Every game should be fun to play again and again with as few repeated questions as possible.

- **Content:** enough for about 60 games without a repeat. Bluff Facts uses 5 facts per game, so about 300. The
  amounts under "Needs" above are the minimum for a first version. 200 is a good start for most games.
- **Memory:** pick content with `pickUnused` and `markUsed` from `src/server/used.ts`. They remember
  what was played, even after a restart, and repeat nothing until everything has been used.
- **Or make it random:** Ship Happens combines words into new controls, so it needs no list of questions.

## Adding a game

1. Create `src/games/<id>/server.ts` that exports a `GameDefinition`, and add its id to `GameId` in
   `src/shared/protocol.ts`.
2. Add it to `games` in `src/server/index.ts`.
3. Add its TV screens in `src/client/tv/` and phone screens in `src/client/phone/`, using `<id>:<scene>` as the key.
4. For [dev mode](../README.md#develop), let virtual players act in `autoplay` and add shortcuts to the results in
   `devActions` and `dev`.
5. Pick its questions in `prepare`, as described in [Replaying](#replaying), and list all of them in `lines`. The server
   records them before they're needed.
6. Add Norbert's lines to `src/narration/lines.ts` and its introduction to `BUNDLED`, then run `npm run voice`.
