import { PausableClock } from '../../shared/pausable.ts';

/**
 * While the game is paused, time stands still for the whole page: timers, frames, animations, Date.now and
 * performance.now. So no scene has to know about it. Import it before everything that may use them.
 */
const now = performance.now.bind(performance);
const today = Date.now.bind(Date);
const frame = window.requestAnimationFrame.bind(window);
const clear = window.clearTimeout.bind(window);
/** For what goes on during a pause. */
export const real = { setTimeout: window.setTimeout.bind(window) as (fn: () => void, ms: number) => number, clearTimeout: clear };

const clock = new PausableClock({ now, setTimeout: real.setTimeout, setInterval: window.setInterval.bind(window), clear });
const behind = () => now() - clock.now();
performance.now = clock.now;
Date.now = () => Math.round(today() - behind());
window.setTimeout = ((fn: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) => clock.setTimeout(() => fn(...args), ms)) as typeof window.setTimeout;
window.setInterval = ((fn: (...args: unknown[]) => void, ms?: number, ...args: unknown[]) => clock.setInterval(() => fn(...args), ms)) as typeof window.setInterval;
window.clearTimeout = window.clearInterval = clock.clear as typeof window.clearTimeout;

const frames = new Map<number, FrameRequestCallback>();
let lastFrame = 0;
const draw = (id: number) => frame((at) => {
  if (clock.paused) return;
  const fn = frames.get(id);
  frames.delete(id);
  fn?.(at - behind());
});
window.requestAnimationFrame = (fn) => {
  frames.set(++lastFrame, fn);
  draw(lastFrame);
  return lastFrame;
};
window.cancelAnimationFrame = (id) => void frames.delete(id);

const moves = new Set<Animation>();
const animate = Element.prototype.animate;
Element.prototype.animate = function (...args) {
  const move = animate.apply(this, args);
  moves.add(move);
  for (const end of ['finish', 'cancel']) move.addEventListener(end, () => moves.delete(move));
  if (clock.paused) move.pause();
  return move;
};

export function freeze(on: boolean) {
  if (on === clock.paused) return;
  document.documentElement.classList.toggle('frozen', on);
  if (on) {
    clock.pause();
    moves.forEach((move) => move.pause());
  } else {
    clock.resume();
    moves.forEach((move) => move.play());
    for (const id of frames.keys()) draw(id);
  }
}
