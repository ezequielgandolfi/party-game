import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { WebSocketServer, type WebSocket } from 'ws';
import { agents } from '../games/agents/server.ts';
import { bluff } from '../games/bluff/server.ts';
import { brain } from '../games/brain/server.ts';
import { clues } from '../games/clues/server.ts';
import { count } from '../games/count/server.ts';
import { defuse } from '../games/defuse/server.ts';
import { dial } from '../games/dial/server.ts';
import { dice } from '../games/dice/server.ts';
import { doodle } from '../games/doodle/server.ts';
import { monster } from '../games/monster/server.ts';
import { rooms as haunted } from '../games/rooms/server.ts';
import { sheep } from '../games/sheep/server.ts';
import { ship } from '../games/ship/server.ts';
import { tasks } from '../games/tasks/server.ts';
import { knows } from '../games/knows/server.ts';
import { five } from '../games/five/server.ts';
import { costume } from '../games/costume/server.ts';
import { closest } from '../games/closest/server.ts';
import { skulls } from '../games/skulls/server.ts';
import { hire } from '../games/hire/server.ts';
import { alibi } from '../games/alibi/server.ts';
import { friends } from '../games/friends/server.ts';
import { gifts } from '../games/gifts/server.ts';
import { funeral } from '../games/funeral/server.ts';
import { queue } from '../games/queue/server.ts';
import { dungeon } from '../games/dungeon/server.ts';
import { lift } from '../games/lift/server.ts';
import { quip } from '../games/quip/server.ts';
import { story } from '../games/story/server.ts';
import { percent } from '../games/percent/server.ts';
import { trolley } from '../games/trolley/server.ts';
import type { GameDefinition } from './game.ts';
import { snails } from '../games/snails/server.ts';
import { train } from '../games/train/server.ts';
import { waiters } from '../games/waiters/server.ts';
import { board } from '../games/board/server.ts';
import { rent } from '../games/rent/server.ts';
import { gremlin } from '../games/gremlin/server.ts';
import { smell } from '../games/smell/server.ts';
import { grandma } from '../games/grandma/server.ts';
import { manor } from '../games/manor/server.ts';
import { island } from '../games/island/server.ts';
import { customs } from '../games/customs/server.ts';
import { directors } from '../games/directors/server.ts';
import { fake } from '../games/fake/server.ts';
import { heist } from '../games/heist/server.ts';
import { telephone } from '../games/telephone/server.ts';
import { oneline } from '../games/oneline/server.ts';
import { shirts } from '../games/shirts/server.ts';
import { impostor } from '../games/impostor/server.ts';
import { badnight } from '../games/badnight/server.ts';
import { village } from '../games/village/server.ts';
import { crime } from '../games/crime/server.ts';
import { cellar } from '../games/cellar/server.ts';
import { brakes } from '../games/brakes/server.ts';
import { town } from '../games/town/server.ts';
import { golf } from '../games/golf/server.ts';
import { spot } from '../games/spot/server.ts';
import { peaks } from '../games/peaks/server.ts';
import { geese } from '../games/geese/server.ts';
import { roll } from '../games/roll/server.ts';
import { letters } from '../games/letters/server.ts';
import { adventure } from '../games/adventure/server.ts';
import { house } from '../games/house/server.ts';
import { vending } from '../games/vending/server.ts';
import { solitaire } from '../games/solitaire/server.ts';
import { cake } from '../games/cake/server.ts';
import { removals } from '../games/removals/server.ts';
import { overthrow } from '../games/overthrow/server.ts';
import { desk } from '../games/desk/server.ts';
import { afterdark } from '../games/afterdark/server.ts';
import { potions } from '../games/potions/server.ts';
import { crumbs } from '../games/crumbs/server.ts';
import { words } from '../games/words/server.ts';
import { stairs } from '../games/stairs/server.ts';
import { thinking } from '../games/thinking/server.ts';
import { nonsense } from '../games/nonsense/server.ts';
import { dogs } from '../games/dogs/server.ts';
import { disappoint } from '../games/disappoint/server.ts';
import { lockedin } from '../games/lockedin/server.ts';
import { bath } from '../games/bath/server.ts';
import { offer } from '../games/offer/server.ts';
import { oneword } from '../games/oneword/server.ts';
import { survey } from '../games/survey/server.ts';
import { slice } from '../games/slice/server.ts';
import { tunnel } from '../games/tunnel/server.ts';
import { idea } from '../games/idea/server.ts';
import type { FromClient } from '../shared/protocol.ts';
import { cleanSettings } from '../shared/voice.ts';
import { extraLines, mainLines, Narrator, spoken } from './narrator.ts';
import { pick } from './random.ts';
import { Room } from './room.ts';
import { Updater } from './updater.ts';
import { RecorderProcess, voiceWorkers } from './voice/process.ts';
import { VoiceStudio } from './voice/studio.ts';

declare const __VERSION__: string;

const PORT = Number(process.env.PORT ?? 4700);
const APP_ROOT = dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = join(APP_ROOT, 'web');
const VOICE_DATA = resolve(process.env.DATA_DIR ?? 'data', 'voice');
/** Where kokoro-js is installed. */
const VOICE_TOOLS = resolve(process.env.VOICE_TOOLS ?? 'tools/voice');
const IDLE_ROOM_MS = 60 * 60 * 1000;
// No vowels or look-alikes, so codes never spell a word and are easy to type.
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

const games = [words, crumbs, bath, offer, oneword, survey, bluff, knows, five, idea, tunnel, slice, lockedin, disappoint, dogs, nonsense, thinking, stairs, potions, afterdark, desk, overthrow, removals, cake, vending, solitaire, house, adventure, letters, roll, geese, peaks, spot, golf, town, brakes, cellar, doodle, brain, dial, costume, alibi, clues, closest, hire, agents, monster, haunted, dice, skulls, friends, tasks, sheep, count, defuse, ship, gifts, funeral, queue, dungeon, lift, quip, story, percent, trolley, snails, train, waiters, board, rent, gremlin, smell, grandma, manor, island, customs, directors, fake, heist, telephone, oneline, shirts, impostor, badnight, village, crime].filter((game: GameDefinition) => !game.draft);
const rooms = new Map<string, Room>();
const studio = new VoiceStudio({
  data: VOICE_DATA,
  bundled: join(WEB_ROOT, 'audio/voice'),
  recorders: Array.from({ length: existsSync(join(VOICE_TOOLS, 'node_modules/kokoro-js')) ? voiceWorkers() : 0 }, () =>
    new RecorderProcess(join(APP_ROOT, 'voice-worker.js'), [VOICE_TOOLS, VOICE_DATA])),
  general: mainLines(),
  background: [...extraLines(), ...games.flatMap((game) => game.lines ?? []).map(spoken)],
});
const narrator = new Narrator(studio, resolve(process.env.DATA_DIR ?? 'data', 'said.json'));
studio.pinned = () => [...rooms.values()].filter((r) => !r.empty).flatMap((r) => narrator.texts(r.parts()));
studio.playing = () => [...rooms.values()].some((r) => r.playing && !r.empty);
const updater = new Updater({
  version: __VERSION__,
  requestFile: process.env.UPDATE_REQUEST,
  statusFile: process.env.UPDATE_STATUS,
  onChange: () => rooms.forEach((room) => room.refresh()),
});

function lanAddress() {
  const all = Object.values(networkInterfaces()).flatMap((list) => list ?? []);
  return all.find((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))?.address;
}

/** Phones can't open "localhost", so swap it for this machine's network address. */
function publicBase(req: IncomingMessage) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const host = req.headers.host ?? `localhost:${PORT}`;
  const isLocal = /^(localhost|127\.|\[::1\])/.test(host);
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  return `${proto}://${isLocal ? `${lanAddress() ?? 'localhost'}:${PORT}` : host}`;
}

async function voiceApi(req: IncomingMessage, res: ServerResponse, action: string) {
  const answer = (status: number, body: unknown) =>
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body));
  if (req.method === 'GET' && !action) return answer(200, studio.view());
  // Other websites can't send JSON here without permission, so they can't change the voice.
  if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') return answer(405, {});
  let body = '';
  for await (const chunk of req) if ((body += chunk).length > 1000) return answer(413, {});
  let settings;
  try {
    settings = cleanSettings(JSON.parse(body));
  } catch {
    // Answered below.
  }
  if (!settings) return answer(400, {});
  if (action === '/preview') return answer(200, { url: await studio.preview(settings) });
  studio.change(settings);
  return answer(200, studio.view());
}

/** Phones send photos already shrunk, so anything larger isn't one of them. */
const MAX_PHOTO = 3 * 1024 * 1024;

async function receivePhoto(req: IncomingMessage, res: ServerResponse, room: Room | undefined) {
  const answer = (status: number) => res.writeHead(status).end();
  if (!room || req.headers['content-type'] !== 'image/jpeg') return answer(400);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_PHOTO) return answer(413);
    chunks.push(chunk);
  }
  const photo = Buffer.concat(chunks);
  if (photo.subarray(0, 3).toString('hex') !== 'ffd8ff') return answer(400);
  return answer(room.upload(String(req.headers['x-token'] ?? ''), photo) ? 204 : 409);
}

const server = createServer((req, res) => {
  let path: string;
  try {
    path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (path === '/version') {
    res.writeHead(200, { 'content-type': 'text/plain' }).end(__VERSION__);
    return;
  }
  const api = /^\/api\/voice(\/preview)?$/.exec(path);
  if (api) {
    voiceApi(req, res, api[1] ?? '').catch(() => res.destroy());
    return;
  }
  const photo = /^\/photo\/([A-Z]{4})(?:\/([0-9a-f]+))?$/.exec(path);
  if (photo) {
    const room = rooms.get(photo[1]);
    if (req.method === 'POST') {
      receivePhoto(req, res, room).catch(() => res.destroy());
      return;
    }
    const data = room?.photo(photo[2] ?? '');
    if (!data) res.writeHead(404).end();
    else {
      const headers = { 'content-type': 'image/jpeg', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
      res.writeHead(200, headers).end(data);
    }
    return;
  }
  if (path === '/') path = '/tv.html';
  else if (path === '/voice') path = '/voice.html';
  else if (path === '/join' || /^\/[a-z]{4}$/i.test(path)) path = '/phone.html';

  const recorded = path.startsWith('/voice/');
  const root = recorded ? join(VOICE_DATA, 'clips') : WEB_ROOT;
  const file = normalize(join(root, recorded ? path.slice('/voice'.length) : path));
  const size = file.startsWith(root + sep) ? statSync(file, { throwIfNoEntry: false }) : undefined;
  if (!size?.isFile()) {
    res.writeHead(404).end('Not found');
    return;
  }
  res.writeHead(200, {
    'content-type': MIME[extname(file)] ?? 'application/octet-stream',
    'content-length': size.size,
    'cache-control': recorded || path.startsWith('/audio/') || path.startsWith('/fonts/') ? 'public, max-age=3600' : 'no-cache',
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
});

/** Updating restarts the server, which would end any game in progress. */
function startUpdate(ws: WebSocket) {
  if ([...rooms.values()].some((room) => room.playing && !room.empty)) {
    ws.send(JSON.stringify({ t: 'notice', message: 'Someone is playing. Finish that game before updating.' }));
  } else updater.start();
}

/** Reusing the code a TV already shows lets everyone rejoin by themselves after a server restart. */
async function createRoom(req: IncomingMessage, wanted: string) {
  let code = wanted;
  while (!/^[A-Z]{4}$/.test(code) || rooms.has(code)) {
    code = Array.from({ length: 4 }, () => pick([...CODE_LETTERS])).join('');
  }
  const joinUrl = `${publicBase(req)}/${code}`;
  const qr = await QRCode.toString(joinUrl, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
  const room = new Room({ code, joinUrl, qr, games, narrator, version: __VERSION__, update: () => updater.view() });
  rooms.set(code, room);
  return room;
}

const alive = new WeakSet<WebSocket>();
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8 * 1024 });

wss.on('connection', (ws, req) => {
  alive.add(ws);
  ws.on('pong', () => alive.add(ws));
  ws.on('error', () => ws.terminate());

  const hello = async (raw: unknown) => {
    let msg: FromClient;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (msg?.t === 'tv') {
      ws.off('message', hello);
      const wanted = String(msg.room ?? '');
      const room = rooms.get(wanted) ?? (await createRoom(req, wanted));
      room.addTv(ws, msg.dev === true);
      studio.wake();
      ws.on('message', (data) => {
        let action: FromClient;
        try {
          action = JSON.parse(String(data));
        } catch {
          return;
        }
        if (action?.t === 'update') startUpdate(ws);
        else if (action?.t === 'dev') room.dev(ws, String(action.a), action.v);
      });
      void updater.check();
    } else if (msg?.t === 'join') {
      const room = rooms.get(String(msg.room ?? '').toUpperCase());
      if (!room) {
        ws.send(JSON.stringify({ t: 'error', code: 'no-room', message: 'No room with that code.' }));
        return;
      }
      const text = (v: unknown) => (typeof v === 'string' ? v : undefined);
      if (room.join(ws, text(msg.name), text(msg.token), msg.look)) ws.off('message', hello);
    }
  };
  ws.on('message', hello);
});

// Sleeping phones often drop without closing; pings let the game notice and stop waiting for them.
setInterval(() => {
  for (const ws of wss.clients) {
    if (!alive.has(ws)) {
      ws.terminate();
      continue;
    }
    alive.delete(ws);
    ws.ping();
  }
  for (const [code, room] of rooms) {
    if (room.empty && Date.now() - room.lastActive > IDLE_ROOM_MS) {
      room.dispose();
      rooms.delete(code);
    }
  }
}, 8000);

server.listen(PORT, process.env.HOST || undefined, () => {
  console.log(`TV:     http://${lanAddress() ?? 'localhost'}:${PORT}`);
  console.log(`Phones: scan the QR code on the TV`);
  studio.wake();
});
