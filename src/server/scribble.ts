import { BASIC, type Stroke } from '../shared/drawing.ts';

/** For virtual players: a few curly lines. */
export function scribble(): Stroke {
  const [cx, cy, size] = [150 + Math.random() * 300, 150 + Math.random() * 300, 40 + Math.random() * 110];
  const [turns, squash] = [1 + Math.random() * 3, 0.5 + Math.random()];
  const p = Array.from({ length: 40 }, (_, i) => {
    const angle = (i / 40) * turns * 2 * Math.PI;
    return [cx + Math.cos(angle) * size * (1 - i / 80), cy + Math.sin(angle * squash) * size].map(Math.round);
  });
  return { c: Math.floor(Math.random() * BASIC.length), w: Math.random() < 0.7 ? 0 : 1, p: p.flat() };
}
