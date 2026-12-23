# Norbert's Game Night

Party games on the TV, with phones as controllers. Norbert, a robot who would rather be elsewhere, is the host.

| Game | Players | Idea |
|---|---|---|
| **Bluff Facts** | 3-10 | Invent a fake answer to a strange fact, then find the true one |
| **Ship Happens** | 2-4 | Co-op: shout orders to each other to keep a spaceship in one piece |

Ideas for more games: [docs/game-ideas.md](docs/game-ideas.md).

## Run it

Needs Node.js 20 or newer.

```bash
npm install
npm run build
npm start
```

1. Open `http://<server address>:3000` on the TV and press OK once, which allows sound.
2. Scan the QR code with each phone. The phones must be on the same network as the server.
3. The first player to join picks the game on their phone.

**With a Chromecast:** a Chromecast with Google TV can open the page in a TV browser app. Older ones have no browser,
so open the page in Chrome on a computer and use "Cast tab".

## Install on Debian

Copy the project to `/opt/party-game`, then:

```bash
sudo useradd --system party
cd /opt/party-game && npm ci && npm run build
sudo cp deploy/party-game.service /etc/systemd/system/
sudo systemctl enable --now party-game
```

| Setting | Default | Use |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `PUBLIC_URL` | taken from the TV's address | Address in the QR code, for example behind a reverse proxy |
| `DATA_DIR` | `data` | Where used Bluff Facts questions are remembered. Delete the file inside to start over |

## Develop

| Command | Use |
|---|---|
| `npm run dev` | Rebuilds and restarts on every change |
| `npm test` | Tests the rules of both games |
| `npm run bots -- CODE 3` | Adds 3 simulated players to room CODE. With `GAME=bluff` or `GAME=ship` in front, they start that game |
| `npm run sfx` | Regenerates the sound effects and music in `scripts/generate-sfx.ts` |
| `npm run voice` | Records new or changed lines. Run `npm install` in `tools/voice` once first |

The recordings are part of the project, so the server never needs the voice tools.

**Change Norbert's voice:** `VOICE=bm_george SPEED=0.9 npm run voice` records everything again (about 7 minutes).
Other voices to try: `bm_daniel`, `bm_fable`, `am_michael`, `am_onyx`, `am_santa`.

**Change what he says:** edit `src/narration/lines.ts`, then `npm run voice`. New questions go in
`src/games/bluff/facts.ts`.
