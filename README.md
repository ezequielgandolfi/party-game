# Gandolfi's Game Night

Party games on the TV, with phones as controllers. Norbert, a robot who would rather be elsewhere, is the host.

| Game | Players | Idea |
|---|---|---|
| **Bluff Facts** | 3-10 | Invent a fake answer to a strange fact, then find the true one |
| **Ship Happens** | 2-4 | Co-op: shout orders to each other to keep a spaceship in one piece |
| **Same Brain** | 3-10 | Write what the others will write. In flip rounds, write what nobody else will |
| **Doodle Bluff** | 3-8 | Draw something odd, invent titles for the other drawings, then find the real ones |
| **Secret Agents** | 3-10 | Find your team's words from one-word clues. With 3 players, it's co-op |
| **Monster Trivia** | 2-10 | Answer trivia, survive minigames when you're wrong, then run from the monster. Easier questions for juniors |

Ideas for more games: [docs/game-ideas.md](docs/game-ideas.md).

## Run it

Needs Node.js 20 or newer.

```bash
npm install
npm run build
npm start
```

1. Open `http://<server address>:4700` on the TV and click **Wake Norbert** (or press OK), which allows sound.
2. Scan the QR code with each phone. The phones must be on the same network as the server.
3. The first player to join picks the game on their phone.

**With a Chromecast:** a Chromecast with Google TV can open the page in a TV browser app. Older ones have no browser,
so open the page in Chrome on a computer and use "Cast tab".

## Install on Linux

For 64-bit Debian 10 or newer, Ubuntu and Raspberry Pi OS, with systemd:

```bash
curl -fsSL https://raw.githubusercontent.com/ezequielgandolfi/party-game/main/install.sh | sudo bash
```

It brings its own Node.js and listens on port 4700. Options go after `bash -s --`:

| Option | Does |
|---|---|
| `--port <port>` | Port to listen on, only on the first install |
| `--host <address>` | Address to listen on (default `0.0.0.0`), only on the first install |
| `--version <x.y.z>` | Installs that release instead of the latest |
| `--file <tarball>` | Installs a release from disk |
| `--uninstall` | Removes the game and keeps its data. Add `--purge` to delete that too |

**Update:** the host screen looks for a new version when it opens, and shows an **Update now** button in the lobby.
From a terminal, use `sudo party-game update`. If the new version doesn't start, the previous one comes back.

**Manage:** `party-game status`, `party-game logs`, `sudo party-game restart`, `sudo party-game uninstall`.

| Path | Holds |
|---|---|
| `/etc/party-game/party-game.env` | Settings. `sudo party-game restart` applies them |
| `/var/lib/party-game` | Content already played in each game (delete a `used-*.json` file to start that game over), and Norbert's recordings in `voice` |
| `/opt/party-game` | The last releases, Node.js and the voice tools |

| Setting | Default | Use |
|---|---|---|
| `PORT` | `4700` | Port to listen on |
| `HOST` | every address | Address to listen on |
| `PUBLIC_URL` | taken from the TV's address | Address in the QR code, for example behind a reverse proxy |

There's no login: anyone who can reach the port can play and update, so keep it on your home network.

## Norbert's voice

Open `http://<server address>:4700/voice`, or tap **Change Norbert's voice** on the lead player's phone. There you can
pick a voice, change its speed, pitch and robot effect, and listen before using it.

The server records the lines by itself with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), a free
text-to-speech model that runs on the computer, without sending anything to the internet:

- **First start:** it downloads the model (about 90 MB) and starts recording in the background. You can play meanwhile.
  What the open rooms need comes first: player names, then the questions of the next game. Everything else follows.
- **Later:** recordings are kept, so only new lines are recorded. A line that isn't ready in time shows as a subtitle.
- **New voice:** Norbert keeps the old one until all his main lines are recorded and no game is running.
- **Resources:** about 0.5 GB of disk for the tools, 0.1 GB for the model and 0.15 GB for recordings. While recording
  it uses 0.5 to 1 GB of memory and up to two processor cores, at the lowest priority.

## Release

Installed copies update to the latest GitHub release. Publish one from `main` with **Actions > Release > Run workflow**, or:

```bash
gh workflow run release.yml -f bump=minor
```

## Develop

| Command | Use |
|---|---|
| `npm run dev` | Rebuilds and restarts on every change |
| `npm test` | Tests the rules of every game |
| `http://localhost:4700/?dev` | Host page in dev mode, see below |
| `npm run bots -- CODE 3` | Adds 3 simulated players to room CODE. With `GAME=bluff` or `GAME=ship` in front, they start that game. They don't play the other games, so use dev mode there |
| `npm run sfx` | Regenerates the sound effects and music in `scripts/generate-sfx.ts` |
| `npm run voice` | Records changes in the few lines that come with the game, see below |

**Test alone:** add `?dev` to the host page's address, also on an installed copy. A bar at the top then lets you:

- Add virtual players, who play by themselves, badly.
- Open a phone in another tab. You're the lead player, so start a game from there.
- Choose who wins a round or the game in Bluff Facts, Same Brain and Doodle Bluff.
- In Ship Happens, clear a sector, send meteors, win or lose. In Secret Agents, win, lose or hit the trap.
- In Monster Trivia, start any minigame or the final chase.

The bar also shows what virtual players can't say: what they need in Ship Happens, and what their clues mean in
Secret Agents.

**Voice:** run `npm install` in `tools/voice` once, or Norbert only has subtitles for most lines.

**Change what he says:** edit `src/narration/lines.ts`, or the questions in `src/games/<game>/`. The server records
the changes when it starts. Only the nicknames, and the first three of the lobby lines and of each game's introduction,
come with the project, so run `npm run voice` after changing one of those.
