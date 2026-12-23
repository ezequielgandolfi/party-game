/** A place on the 1920x1080 stage, or inside whatever holds the piece. */
export interface Spot {
  x: number;
  y: number;
}

const at = ({ x, y }: Spot) => `translate(${x}px, ${y}px)`;

/** Puts a piece on its place at once. Its CSS needs `position: absolute; left: 0; top: 0`. */
export function put(piece: HTMLElement, spot: Spot) {
  piece.getAnimations?.().filter((a) => a.id === 'walk').forEach((a) => a.cancel());
  piece.style.transform = at(spot);
}

/**
 * Moves a piece from place to place, the current one first. `hop` is the height of each jump in pixels, or 0 to slide.
 * `onStep` runs on every arrival, such as for a sound.
 */
export function walk(piece: HTMLElement, path: Spot[], { ms = 280, hop = 34, onStep }: { ms?: number; hop?: number; onStep?(step: number): void } = {}) {
  const last = path[path.length - 1];
  if (path.length < 2) {
    if (last) put(piece, last);
    return Promise.resolve();
  }
  put(piece, last);
  const legs = path.length - 1;
  const frames = path.flatMap((spot, i) => {
    const here = { transform: at(spot), offset: i / legs, easing: 'ease-out' };
    if (i === legs || !hop) return [here];
    const next = path[i + 1];
    return [here, { transform: at({ x: (spot.x + next.x) / 2, y: Math.min(spot.y, next.y) - hop }), offset: (i + 0.5) / legs, easing: 'ease-in' }];
  });
  const move = piece.animate(frames, { duration: legs * ms, easing: 'linear' });
  move.id = 'walk';
  const steps = onStep ? path.slice(1).map((_, i) => setTimeout(() => piece.isConnected && onStep(i + 1), (i + 1) * ms)) : [];
  return new Promise<void>((done) => {
    move.onfinish = () => done();
    move.oncancel = () => {
      steps.forEach(clearTimeout);
      done();
    };
  });
}
