import { CARD, cardArt } from './peaks.ts';

const INK = '#1d1a2f';
const svg = (box: string, inner: string) => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;

export const chipArt = (color = '#f2553d') => svg('0 0 40 40', `<circle cx="20" cy="20" r="18" fill="${color}" stroke="${INK}" stroke-width="3"/>
  <circle cx="20" cy="20" r="14.5" fill="none" stroke="#fff6e0" stroke-width="5" stroke-dasharray="7 8.2"/><circle cx="20" cy="20" r="8.5" fill="#fff6e0"/>
  <path d="M16 18.5h2.4M21.6 18.5H24M16.5 23.5h7" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`);
export const STAKE_COLORS: Record<number, string> = { 10: '#5cb8ff', 20: '#3fc7a0', 50: '#f2553d' };

/** Up to 5 cards on top of each other, with the corner of each one still visible. */
export function fanArt(cards: (number | null)[], step = 48) {
  const width = CARD.width + step * Math.max(1, cards.length - 1);
  return svg(`0 0 ${width} ${CARD.height}`, cards.map((c, i) => cardArt(c).replace('<svg ', `<svg x="${i * step}" y="0" width="${CARD.width}" height="${CARD.height}" `)).join(''));
}
