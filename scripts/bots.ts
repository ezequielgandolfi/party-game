/**
 * Simulated players for testing without extra phones: npm run bots -- CODE 3 [server]
 * GAME=bluff or GAME=ship makes the bots start that game and skip the introductions.
 */
import WebSocket from 'ws';
import type { BluffPhone } from '../src/games/bluff/view.ts';
import type { ShipPhone } from '../src/games/ship/view.ts';
import type { PhoneState, ToPhone } from '../src/shared/protocol.ts';

const [room, count = '3', server = 'ws://localhost:3000'] = process.argv.slice(2);
if (!room) throw new Error('Usage: npm run bots -- ROOMCODE [players] [ws://server]');
/** Chance that a bot carries out an order in time. */
const SKILL = Number(process.env.SKILL ?? 0.9);
/** Multiplies thinking time, so 0.2 plays five times faster. */
const PACE = Number(process.env.PACE ?? 1);
const GAME = process.env.GAME;
const NAMES = ['Ana', 'Ben', 'Cleo', 'Dan', 'Eva', 'Finn', 'Gus', 'Hana', 'Ivo', 'Jo'];

type Use = (order: string) => boolean;
const crew: Use[] = [];

NAMES.slice(0, Number(count)).forEach((name, index) => {
  const ws = new WebSocket(`${server}/ws`);
  const act = (a: string, v?: unknown) => ws.send(JSON.stringify({ t: 'act', a, v }));
  const seen = new Set<string>();
  const once = (key: string, fn: () => void) => {
    if (seen.has(key)) return;
    seen.add(key);
    setTimeout(fn, (1500 + Math.random() * 3500) * PACE);
  };
  let ship: ShipPhone | undefined;

  crew.push((order) => {
    const control = ship?.controls.find((c) => order.includes(` the ${c.name}`));
    if (!control) return false;
    const last = order.split(' ').pop()!;
    const to =
      control.kind === 'button' ? true
      : control.kind === 'switch' ? order.includes(' ON ')
      : control.kind === 'dial' ? Number(last)
      : control.choices.find((c) => c.toUpperCase() === last);
    act('use', { id: control.id, to });
    return true;
  });

  const bluff = (scene: string, d: BluffPhone) => {
    if (scene.includes('lie') && !d.submitted) {
      once(scene, () => (index % 2 ? act('suggest') : act('lie', `${name} says so ${Math.floor(Math.random() * 99)}`)));
    }
    if (scene.includes('vote') && d.voted === undefined) {
      const options = d.options.filter((o) => !o.mine);
      once(scene, () => act('vote', options[Math.floor(Math.random() * options.length)].id));
    }
  };
  const fly = (d: ShipPhone) => {
    ship = d;
    const { order } = d;
    if (d.meteor && d.taps < d.tapsNeeded) setTimeout(() => act('tap'), 150);
    if (order && Math.random() < SKILL) once(`order${order.id}`, () => crew.some((use) => use(order.text)));
    else if (order) seen.add(`order${order.id}`);
  };

  ws.on('open', () => ws.send(JSON.stringify({ t: 'join', room, name })));
  ws.on('message', (raw) => {
    const msg: ToPhone = JSON.parse(String(raw));
    if (msg.t === 'error') console.log(`${name}: ${msg.message}`);
    if (msg.t !== 'state') return;
    const { game, view } = msg as PhoneState;
    if (GAME && msg.me.vip) {
      if (game === 'lobby' && msg.players.filter((p) => p.connected).length >= Number(count)) once('start', () => act('room:start', GAME));
      if (msg.canSkip) once(view.scene, () => act('room:skip'));
    }
    if (game === 'bluff') bluff(view.scene, view.data);
    if (game === 'ship' && view.scene.includes('fly')) fly(view.data);
  });
  ws.on('close', () => console.log(`${name} disconnected`));
});
