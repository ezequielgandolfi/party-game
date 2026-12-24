import { fences, FIELD, gateOf, type Segment } from '../../games/dogs/levels.ts';
import type { Ground } from '../../games/dogs/view.ts';
import { DOG, SHEEP } from './sheep.ts';

const INK = '#1d1a2f';
export const DOG_COLORS = ['#f2553d', '#5cb8ff', '#ffc63a', '#ff8fb8', '#3fc7a0', '#a77bd6'];

/** A dog with a scarf, so everybody finds their own. */
export const dogArt = (color: string) => DOG.replace('</svg>', `<path d="M91 40q12 10 28 10l-4 9-12 17-15-20z" fill="${color}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/></svg>`);
export const BAD_SHEEP = SHEEP.replace(/#fff6e0/g, '#4b4560').replace('</svg>', '<path d="M88 38l18 7" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>');
export const BONE = `<svg viewBox="0 0 70 40" aria-hidden="true"><path d="M20 14h30c-4-14 16-14 12 0 10 4 6 18-6 14-2-1-4-2-6-2H20c-2 0-4 1-6 2-12 4-16-10-6-14-4-14 16-14 12 0z" fill="#fff6e0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></svg>`;
export const STAR = `<svg viewBox="0 0 60 58" aria-hidden="true"><path d="M30 3l8 18 19 2-14 13 4 19-17-10-17 10 4-19L3 23l19-2z" fill="#ffc63a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></svg>`;

/** The same tufts for the same meadow, wherever it's drawn. */
function tufts(seed: number) {
  let at = seed;
  const random = () => (at = (at * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 46 }, (_, i) => {
    const [x, y] = [random() * FIELD.width, random() * FIELD.height].map(Math.round);
    return i % 6 ? `<path d="M${x} ${y}l-6-16M${x + 4} ${y}v-20M${x + 8} ${y}l6-16" stroke="#4d9440" stroke-width="4"/>` : `<circle cx="${x}" cy="${y}" r="8" fill="${i % 12 ? '#fff6e0' : '#ffd96b'}"/><circle cx="${x}" cy="${y}" r="3" fill="#c98a1c"/>`;
  }).join('');
}

const line = ([x1, y1, x2, y2]: Segment, color: string, width: number) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

function hedge(s: Segment) {
  const [x1, y1, x2, y2] = s;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const leaves = Array.from({ length: Math.floor(length / 42) }, (_, i) => {
    const t = (i + 0.5) / Math.floor(length / 42);
    return `<circle cx="${Math.round(x1 + (x2 - x1) * t + (i % 2 ? 7 : -7))}" cy="${Math.round(y1 + (y2 - y1) * t)}" r="9" fill="#4fae5b"/>`;
  }).join('');
  return `${line(s, INK, 52)}${line(s, '#2f7d3c', 44)}${leaves}`;
}

function fence(s: Segment) {
  const [x1, y1, x2, y2] = s;
  const posts = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 70));
  const dots = Array.from({ length: posts + 1 }, (_, i) => `<circle cx="${x1 + ((x2 - x1) * i) / posts}" cy="${y1 + ((y2 - y1) * i) / posts}" r="13" fill="#a0622d" stroke="${INK}" stroke-width="4"/>`).join('');
  return `${line(s, INK, 20)}${line(s, '#c98a4b', 12)}${dots}`;
}

/** Everything in the meadow that doesn't move. */
export function meadowArt({ id, pen, hedges, ponds }: Ground) {
  const { x, y, out } = gateOf(pen);
  const arrow = `<g transform="translate(${x + out.x * 75} ${y + out.y * 75}) rotate(${(Math.atan2(-out.y, -out.x) * 180) / Math.PI})"><path d="M-34 0h52M0-26l28 26-28 26" stroke="#fff6e0" stroke-width="13" opacity=".75"/></g>`;
  return `<svg viewBox="0 0 ${FIELD.width} ${FIELD.height}" aria-hidden="true"><path d="M0 0h${FIELD.width}v${FIELD.height}H0z" fill="#6cb85a"/><g fill="#64ae52">${[1, 3, 5, 7].map((i) => `<path d="M${(i * FIELD.width) / 8} 0h${FIELD.width / 8}v${FIELD.height}h-${FIELD.width / 8}z"/>`).join('')}</g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">${tufts([...id].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) % 99991)}
    ${ponds.map(([px, py, r]) => `<circle cx="${px}" cy="${py}" r="${r}" fill="#3f9bdc" stroke="#d8c98a" stroke-width="14"/><path d="M${px - r * 0.5} ${py - r * 0.2}q${r * 0.17}-14 ${r * 0.33} 0t${r * 0.33} 0M${px - r * 0.2} ${py + r * 0.35}q${r * 0.17}-14 ${r * 0.33} 0t${r * 0.33} 0" stroke="#bfe6ff" stroke-width="7"/>`).join('')}
    <path d="M${pen.x} ${pen.y}h${pen.w}v${pen.h}h-${pen.w}z" fill="#e3c26a"/><path d="M${pen.x + 50} ${pen.y + 60}l30 12M${pen.x + pen.w - 90} ${pen.y + 90}l34-10M${pen.x + 80} ${pen.y + pen.h - 60}l36 4M${pen.x + pen.w - 70} ${pen.y + pen.h - 50}l-26-14" stroke="#b9913a" stroke-width="7"/>
    ${arrow}${hedges.map(hedge).join('')}${fences(pen).map(fence).join('')}</g></svg>`;
}
