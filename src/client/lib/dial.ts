import { BANDS } from '../../games/dial/view.ts';

/** The half circle of the dial: its centre and radius, in SVG units. */
export const CENTRE = { x: 500, y: 500 };
export const RADIUS = 480;

/** Where a value from 0 (left) to 100 (right) is on the dial, at some distance from the centre. */
export function pointAt(value: number, radius: number) {
  const angle = Math.PI * (1 - value / 100);
  return { x: CENTRE.x + Math.cos(angle) * radius, y: CENTRE.y - Math.sin(angle) * radius };
}

function slice(from: number, to: number, color: string) {
  const [a, b] = [Math.max(0, from), Math.min(100, to)].map((v) => pointAt(v, RADIUS));
  return `<path d="M${CENTRE.x} ${CENTRE.y}L${a.x} ${a.y}A${RADIUS} ${RADIUS} 0 0 1 ${b.x} ${b.y}z" fill="${color}"/>`;
}

const COLORS = ['#f2553d', '#ffc63a', '#ffe7a6'];
const bands = (target: number) =>
  BANDS.map((b, i) => slice(target - b.within, target + b.within, COLORS[i])).reverse().join('');

const ticks = Array.from({ length: 9 }, (_, i) => {
  const [a, b] = [pointAt((i + 1) * 10, RADIUS - 12), pointAt((i + 1) * 10, RADIUS - (i === 4 ? 60 : 36))];
  return `<path d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`;
}).join('');

export const dialSvg = (target?: number) => `<svg viewBox="0 0 1000 540" aria-hidden="true">
  <path d="M4 500a496 496 0 0 1 992 0v24H4z" fill="#1d1a2f"/>
  <path d="M20 500a480 480 0 0 1 960 0z" fill="#fff6e0"/>
  ${target === undefined ? '' : `<g class="dial-bands">${bands(target)}</g>`}
  <g stroke="#1d1a2f" stroke-width="6" stroke-linecap="round" opacity=".45">${ticks}</g>
</svg>`;

/** Degrees to turn a needle that points straight up. */
export const degrees = (value: number) => (value - 50) * 1.8;
