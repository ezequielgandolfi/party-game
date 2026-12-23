import { createServer, type IncomingMessage } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { WebSocketServer, type WebSocket } from 'ws';
import { bluff } from '../games/bluff/server.ts';
import { ship } from '../games/ship/server.ts';
import type { FromClient } from '../shared/protocol.ts';
import { Narrator } from './narrator.ts';
import { pick } from './random.ts';
import { Room } from './room.ts';
import { Updater } from './updater.ts';

declare const __VERSION__: string;

const PORT = Number(process.env.PORT ?? 4700);
const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), 'web');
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

const narrator = new Narrator(join(WEB_ROOT, 'audio/voice/manifest.json'));
const rooms = new Map<string, Room>();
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
  if (path === '/') path = '/tv.html';
  else if (path === '/join' || /^\/[a-z]{4}$/i.test(path)) path = '/phone.html';

  const file = normalize(join(WEB_ROOT, path));
  const size = file.startsWith(WEB_ROOT + sep) ? statSync(file, { throwIfNoEntry: false }) : undefined;
  if (!size?.isFile()) {
    res.writeHead(404).end('Not found');
    return;
  }
  res.writeHead(200, {
    'content-type': MIME[extname(file)] ?? 'application/octet-stream',
    'content-length': size.size,
    'cache-control': path.startsWith('/audio/') || path.startsWith('/fonts/') ? 'public, max-age=3600' : 'no-cache',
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
  const room = new Room({ code, joinUrl, qr, games: [bluff, ship], narrator, version: __VERSION__, update: () => updater.view() });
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
      if (room.join(ws, text(msg.name), text(msg.token))) ws.off('message', hello);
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
});
