import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mock } from 'node:test';
import { PausableClock } from '../src/shared/pausable.ts';
import type { GameContext, GameDefinition, Player } from '../src/server/game.ts';

/** A TV or a phone that keeps what a `Room` sent to it. */
export class Screen extends EventEmitter {
  OPEN = 1;
  readyState = 1;
  got: any[] = [];
  send = (raw: string) => void this.got.push(JSON.parse(raw));
  close = () => void this.emit('close');
  act = (a: string, v?: unknown) => void this.emit('message', JSON.stringify({ t: 'act', a, v }));
  get state() {
    return this.got.filter((m) => m.t === 'state').pop();
  }
  get scrolled() {
    return this.got.filter((m) => m.t === 'stream').map((m) => m.data);
  }
}

export function crew(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i}`, token: `t${i}`, name: `P${i}`, nick: i, look: i, junior: false, connected: true,
  }));
}

/** With `speech`, each line takes that many ms. Otherwise Norbert is always quiet. */
export function fakeContext(players: Player[], speech = 0) {
  const rejected: string[] = [];
  let quietAt = 0;
  const talking = () => Math.max(0, quietAt - Date.now());
  const ctx: GameContext = {
    players,
    clock: new PausableClock(),
    push() {},
    leads: (player) => player === players[0],
    say: () => {
      if (!speech) return 1000;
      quietAt = Date.now() + talking() + speech;
      return talking();
    },
    talking,
    sfx() {},
    music() {},
    stream() {},
    reject: (_player, message) => void rejected.push(message),
    buzz() {},
    exit() {},
  };
  return { ctx, rejected };
}

/** Plays with virtual players only, and returns the scenes that the TV showed. */
function playThrough(definition: GameDefinition, count: number, idle: boolean, juniors: number) {
  const players = crew(count);
  players.slice(0, juniors).forEach((p) => (p.junior = true));
  const { ctx } = fakeContext(players, 6000);
  const game = definition.create(ctx, definition.prepare?.().content);
  const scenes = new Set<string>();
  game.start();
  game.skip();
  for (let second = 0; second < 7200; second++) {
    const { scene } = game.tvView();
    scenes.add(scene.split('-')[0]);
    if (scene === 'final') {
      game.dispose();
      return scenes;
    }
    JSON.stringify([game.tvView(), ...players.map((p) => game.playerView(p)), game.devActions(), game.shouts?.()]);
    if (!idle) for (const p of players) game.autoplay(p);
    mock.timers.tick(1000);
  }
  assert.fail(`${definition.id} never ended with ${count} players`);
}

/** Needs mocked timers: setTimeout, setInterval and Date. */
export function endsAtEverySize(definition: GameDefinition) {
  for (let count = definition.min; count <= definition.max; count++) {
    for (const juniors of [0, 1, count]) playThrough(definition, count, false, juniors);
  }
  playThrough(definition, definition.min, true, 0);
}
