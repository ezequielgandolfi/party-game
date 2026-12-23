import { h } from './dom.ts';
import './tumble.css';

const PIPS: [x: number, y: number][][] = [
  [[50, 50]],
  [[28, 28], [72, 72]],
  [[26, 26], [50, 50], [74, 74]],
  [[28, 28], [72, 28], [28, 72], [72, 72]],
  [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
];
/** The usual faces, from 1 to 6, as SVG for a 100x100 box. */
export const DOTS = PIPS.map((pips) => pips.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#1d1a2f"/>`).join(''));

const drawing = (face: string, color: string) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="20" fill="${color}"/>${face}</svg>`;

/** A die of 1em that tumbles through `faces` and lands on one. Each face is SVG for a 100x100 box. */
export function tumblingDie(faces: string[] = DOTS, color = '#fff6e0') {
  const el = h('i.tumble');
  let turning: ReturnType<typeof setInterval> | undefined;
  const show = (face: number) => (el.innerHTML = drawing(faces[face], color));
  return {
    el,
    /** Shows a face at once. The first face is 0. */
    set(face: number) {
      clearInterval(turning);
      el.classList.remove('rolling');
      show(face);
    },
    roll(face: number, ms = 900) {
      clearInterval(turning);
      const ends = Date.now() + ms;
      el.classList.add('rolling');
      return new Promise<void>((done) => {
        turning = setInterval(() => {
          if (Date.now() < ends && el.isConnected) {
            show(Math.floor(Math.random() * faces.length));
            return;
          }
          this.set(face);
          done();
        }, 90);
      });
    },
  };
}
