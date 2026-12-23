import type { GameContext, Player } from '../src/server/game.ts';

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
    push() {},
    say: () => {
      if (!speech) return 1000;
      quietAt = Date.now() + talking() + speech;
      return talking();
    },
    talking,
    sfx() {},
    music() {},
    reject: (_player, message) => void rejected.push(message),
    buzz() {},
    exit() {},
  };
  return { ctx, rejected };
}
