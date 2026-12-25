import { squaresOf } from '../../games/bath/tub.ts';
import { SIZE, TOYS, type Place, type TubView } from '../../games/bath/view.ts';

const INK = '#1d1a2f';
/** The side of a square, and the space for the letters and numbers. */
export const CELL = 40;
export const EDGE = 26;
export const FULL = EDGE + SIZE * CELL + 6;

/** Each one lies from left to right, on squares of 40. */
const ART: Record<(typeof TOYS)[number]['id'], string> = {
  croc: `<path d="M5 22Q14 9 34 11L42 5 50 11 60 5 68 11 78 5 86 11Q104 9 112 14 152 14 155 21 152 29 112 29 104 33 86 32H34Q14 33 5 22z" fill="#5fae4b" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M114 22h38" stroke="${INK}" stroke-width="2.5"/><path d="M120 22l4 5 4-5 4 5 4-5 4 5 4-5" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="104" cy="13" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="106" cy="13" r="2.5" fill="${INK}"/>`,
  boat: `<path d="M6 20H114Q108 35 96 35H26Q12 35 6 20z" fill="#f2553d" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M10 26h100" stroke="#fff6e0" stroke-width="3"/><path d="M34 20V9h42v11z" fill="#fff6e0" stroke="${INK}" stroke-width="3.5"/><circle cx="46" cy="14.5" r="2.5" fill="${INK}"/><circle cx="58" cy="14.5" r="2.5" fill="${INK}"/><path d="M82 20V4h11v16z" fill="#ffc63a" stroke="${INK}" stroke-width="3.5"/>`,
  sub: `<path d="M46 14V5h22v9M57 5V2h8" fill="#ffc63a" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><rect x="16" y="11" width="98" height="24" rx="12" fill="#ffc63a" stroke="${INK}" stroke-width="3.5"/><path d="M16 23L5 13v20z" fill="#5cb8ff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><g fill="#5cb8ff" stroke="${INK}" stroke-width="2.5"><circle cx="44" cy="23" r="5"/><circle cx="66" cy="23" r="5"/><circle cx="88" cy="23" r="5"/></g>`,
  duck: `<path d="M5 17Q16 23 32 18 38 14 40 9 44 2 54 3 65 5 64 16L74 18 64 23Q62 36 40 36H26Q8 36 5 17z" fill="#ffd84a" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M62 14l14 4-13 5z" fill="#f2853d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="55" cy="12" r="3" fill="${INK}"/><path d="M20 25q9 7 19 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
};

export const toyArt = (toy: number) => ART[TOYS[toy].id];
export const toySvg = (toy: number) => `<svg viewBox="0 0 ${TOYS[toy].length * CELL} ${CELL}" aria-hidden="true">${toyArt(toy)}</svg>`;

export const toyAt = (toy: number, { x, y, across }: Place, cls = '') =>
  `<g class="${cls}" transform="translate(${EDGE + (across ? x : x + 1) * CELL} ${EDGE + y * CELL})${across ? '' : ' rotate(90)'}">${toyArt(toy)}</g>`;

export const cornerOf = (square: number) => [EDGE + (square % SIZE) * CELL, EDGE + Math.floor(square / SIZE) * CELL];

export const MARKS: Record<string, string> = {
  o: '<circle cx="20" cy="20" r="6" fill="#fff" opacity=".75"/><circle cx="20" cy="20" r="12" fill="none" stroke="#fff" stroke-width="2.5" opacity=".5"/>',
  x: `<path d="M20 4l5 9 10-3-4 10 7 7-10 1-1 10-8-6-9 4 1-10-8-5 9-5-2-9 8 3z" fill="#f2553d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
};

const letters = Array.from({ length: SIZE }, (_, i) =>
  `<text x="${EDGE + i * CELL + CELL / 2}" y="19">${'ABCDEFGH'[i]}</text><text x="13" y="${EDGE + i * CELL + CELL / 2 + 7}">${i + 1}</text>`).join('');
const lines = Array.from({ length: SIZE - 1 }, (_, i) => `M${EDGE + (i + 1) * CELL} ${EDGE}v${SIZE * CELL}M${EDGE} ${EDGE + (i + 1) * CELL}h${SIZE * CELL}`).join('');

/** Sunk toys lie on red squares, without the marks that would hide them. */
export const sunkArt = (sunk: TubView['sunk']) => sunk.map(({ toy, place }) =>
  squaresOf(toy, place).map((s) => `<rect x="${cornerOf(s)[0] + 2}" y="${cornerOf(s)[1] + 2}" width="${CELL - 4}" height="${CELL - 4}" rx="6" fill="#c23a2b"/>`).join('') + toyAt(toy, place)).join('');
export function marksOf({ squares, sunk }: TubView) {
  const hidden = sunk.flatMap(({ toy, place }) => squaresOf(toy, place));
  return [...squares].map((m, i) => (hidden.includes(i) ? 's' : m)).join('');
}

/** The bathtub from above, with whatever is in it. `marks` has one letter per square. */
export const tubArt = (inside: string, marks: string, over = '') =>
  `<svg viewBox="0 0 ${FULL} ${FULL}"><g font-family="Grandstander, sans-serif" font-weight="800" font-size="18" fill="#fff6e0" text-anchor="middle">${letters}</g>
  <rect x="${EDGE}" y="${EDGE}" width="${SIZE * CELL}" height="${SIZE * CELL}" rx="14" fill="#3f9fd0" stroke="#fff6e0" stroke-width="7"/><path d="${lines}" stroke="#fff" stroke-width="1.5" opacity=".4"/>${inside}
  ${[...marks].map((m, i) => (MARKS[m] ? `<g class="bath-mark" data-square="${i}" transform="translate(${cornerOf(i).join(' ')})">${MARKS[m]}</g>` : '')).join('')}${over}</svg>`;
