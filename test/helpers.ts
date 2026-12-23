import type { GameContext, Player } from '../src/server/game.ts';

export function crew(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i}`, token: `t${i}`, name: `P${i}`, nick: i, look: i, junior: false, connected: true,
  }));
}

export function fakeContext(players: Player[]) {
  const rejected: string[] = [];
  const ctx: GameContext = {
    players,
    push() {},
    say: () => 1000,
    sfx() {},
    music() {},
    reject: (_player, message) => void rejected.push(message),
    buzz() {},
    exit() {},
  };
  return { ctx, rejected };
}
