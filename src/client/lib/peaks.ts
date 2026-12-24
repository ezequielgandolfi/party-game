import { rankOf, spotsOf } from '../../games/peaks/deal.ts';
import type { Shown } from '../../games/peaks/view.ts';

const INK = '#1d1a2f';
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
/** For a 20x20 box. */
export const SUITS = [
  '<path d="M10 1q8 7 8 11a4 4 0 0 1-7 2l2 5H7l2-5a4 4 0 0 1-7-2q0-4 8-11z"/>',
  '<path d="M10 18L2 9q-2-7 4-7 3 0 4 3 1-3 4-3 6 0 4 7z"/>',
  '<circle cx="10" cy="6" r="4.4"/><circle cx="5.4" cy="12" r="4.4"/><circle cx="14.6" cy="12" r="4.4"/><path d="M10 9l3 10H7z"/>',
  '<path d="M10 1l7 9-7 9-7-9z"/>',
];
export const COLORS = [INK, '#d43a26', INK, '#d43a26'];

export const CARD = { width: 60, height: 104 };
const STEP = { x: 63, y: 76 };
export const sizeOf = (high: boolean) => ({ width: (high ? 8 : 7) * STEP.x - 3, height: (high ? 3 : 2) * STEP.y + CARD.height });
export const placeOf = (high: boolean, spot: number) => {
  const { x, row } = spotsOf({ high })[spot];
  return { x: x * STEP.x, y: row * STEP.y };
};

const BACK = `<rect x="2" y="2" width="56" height="100" rx="8" fill="#2f6fa8" stroke="${INK}" stroke-width="3"/><path d="M8 84l14-30 10 16 8-12 12 26z" fill="#fff6e0" opacity=".55"/><circle cx="42" cy="26" r="7" fill="#ffc63a" opacity=".7"/>`;
const faceArt = (card: number) => {
  const suit = Math.floor(card / 13);
  return `<rect x="2" y="2" width="56" height="100" rx="8" fill="#fff6e0" stroke="${INK}" stroke-width="3"/><g fill="${COLORS[suit]}"><text x="30" y="46" text-anchor="middle" font-family="Chango" font-size="${rankOf(card) === 9 ? 30 : 38}">${RANKS[rankOf(card)]}</text><g transform="translate(15 60) scale(1.5)">${SUITS[suit]}</g></g>`;
};
const svg = (width: number, height: number, inner: string) => `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${inner}</svg>`;

export const cardArt = (card: number | null) => svg(CARD.width, CARD.height, card === null ? BACK : faceArt(card));
export const cardName = (card: number) => `${RANKS[rankOf(card)]} of ${['spades', 'hearts', 'clubs', 'diamonds'][Math.floor(card / 13)]}`;

/** What is left of the mountains, in one drawing. */
export function peaksArt(high: boolean, cards: Shown, gone: number[]) {
  const { width, height } = sizeOf(high);
  return svg(width, height, cards.map((card, i) => {
    if (gone.includes(i)) return '';
    const { x, y } = placeOf(high, i);
    return `<g transform="translate(${x} ${y})">${card === null ? BACK : faceArt(card)}</g>`;
  }).join(''));
}
