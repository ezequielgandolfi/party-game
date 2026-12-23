import { h } from './dom.ts';

const PIPS: Record<number, [x: number, y: number][]> = {
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};
/** Ones are wild, so they get a star. */
const STAR = '<path d="M50 14l11 24 26 3-19 18 5 27-23-13-23 13 5-27-19-18 26-3z" fill="#c93a4e"/>';

/** Without a face, it's a die that nobody can see. */
export function die(face?: number, className = '') {
  const marks = face === undefined ? '<path d="M38 40q0-14 13-14t13 12q0 8-8 12-5 3-5 10" fill="none" stroke="#fff6e0" stroke-width="8" stroke-linecap="round" opacity=".7"/><circle cx="51" cy="74" r="5" fill="#fff6e0" opacity=".7"/>'
    : face === 1 ? STAR : PIPS[face].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#1d1a2f"/>`).join('');
  const body = `<rect x="4" y="4" width="92" height="92" rx="20" fill="${face === undefined ? '#1d1a2f' : '#fff6e0'}"/>`;
  return h('i', { class: `die ${className}`, html: `<svg viewBox="0 0 100 100" aria-hidden="true">${body}${marks}</svg>` });
}
